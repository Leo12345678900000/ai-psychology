import type { ApiResponse, RagSearchResult } from '@/types'
import { baseURL } from '@/utils/request'

export interface StreamChatOptions {
  message: string
  userId: string
  sessionId?: string
  deepThink?: boolean
  useAgent?: boolean
  context?: Record<string, unknown>
  onChunk: (text: string) => void
  signal?: AbortSignal
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : null
}

export function extractText(data: Record<string, unknown>, depth = 0): string {
  if (depth > 4) return ''
  const keys = ['response', 'reply', 'answer', 'content', 'message', 'text']
  for (const key of keys) {
    const val = data[key]
    if (typeof val === 'string' && val.trim()) return val
  }
  const nestedKeys = ['data', 'result', 'results', 'payload']
  for (const key of nestedKeys) {
    const nested = asRecord(data[key])
    if (!nested) continue
    const text = extractText(nested, depth + 1)
    if (text) return text
  }
  return ''
}

function extractBoolean(data: Record<string, unknown>, keys: string[], depth = 0): boolean | undefined {
  if (depth > 4) return undefined
  for (const key of keys) {
    if (typeof data[key] === 'boolean') return data[key] as boolean
  }
  for (const key of ['data', 'result', 'results', 'payload', 'context', 'metadata', 'input_metadata', 'intent']) {
    const nested = asRecord(data[key])
    if (!nested) continue
    const value = extractBoolean(nested, keys, depth + 1)
    if (value !== undefined) return value
  }
  return undefined
}

function extractString(data: Record<string, unknown>, keys: string[], depth = 0): string | undefined {
  if (depth > 4) return undefined
  for (const key of keys) {
    if (typeof data[key] === 'string' && data[key].trim()) return data[key] as string
  }
  for (const key of ['data', 'result', 'results', 'payload', 'context', 'metadata', 'input_metadata', 'intent']) {
    const nested = asRecord(data[key])
    if (!nested) continue
    const value = extractString(nested, keys, depth + 1)
    if (value) return value
  }
  return undefined
}

function normalizeRagSource(value: unknown): RagSearchResult | null {
  const record = asRecord(value)
  if (!record) return null
  const content =
    typeof record.content === 'string'
      ? record.content
      : typeof record.text === 'string'
        ? record.text
        : typeof record.chunk === 'string'
          ? record.chunk
          : ''
  if (!content && !record.metadata) return null
  return {
    ...record,
    content,
    text: typeof record.text === 'string' ? record.text : content,
    score:
      typeof record.score === 'number'
        ? record.score
        : typeof record.similarity === 'number'
          ? record.similarity
          : typeof record.relevance_score === 'number'
            ? record.relevance_score
            : undefined,
    metadata: asRecord(record.metadata) || undefined
  }
}

export function extractRagSources(data: Record<string, unknown>, depth = 0): RagSearchResult[] {
  if (depth > 4) return []
  for (const key of ['rag_sources', 'sources', 'references', 'retrieved_docs', 'documents']) {
    const value = data[key]
    if (Array.isArray(value)) {
      return value.map(normalizeRagSource).filter((item): item is RagSearchResult => !!item)
    }
  }
  for (const key of ['data', 'result', 'results', 'payload', 'context', 'metadata']) {
    const nested = asRecord(data[key])
    if (!nested) continue
    const sources = extractRagSources(nested, depth + 1)
    if (sources.length) return sources
  }
  return []
}

export function hasAgentFailure(data: Record<string, unknown>, depth = 0): boolean {
  if (depth > 4) return false
  if (data.success === false) return true
  if (typeof data.error === 'string' && data.error.trim()) return true
  for (const key of ['data', 'result', 'results', 'payload']) {
    const nested = asRecord(data[key])
    if (nested && hasAgentFailure(nested, depth + 1)) return true
  }
  return false
}

function buildResponse(
  data: ApiResponse & Record<string, unknown>,
  text: string,
  options: { mode: 'chat' | 'agent'; fallbackToChat?: boolean }
): ApiResponse {
  const ragSources = extractRagSources(data)
  return {
    ...data,
    response: text || data.response,
    emotion: extractString(data, ['emotion']) || data.emotion,
    crisis:
      extractBoolean(data, [
        'crisis',
        'is_crisis',
        'requires_crisis_intervention',
        'action_required'
      ]) || data.crisis,
    crisis_level: extractString(data, ['crisis_level', 'risk_level', 'level']) || data.crisis_level,
    session_id: extractString(data, ['session_id', 'conversation_id']) || data.session_id,
    rag_sources: ragSources.length ? ragSources : data.rag_sources,
    sources: ragSources.length ? ragSources : data.sources,
    mode: options.fallbackToChat ? 'chat' : options.mode,
    fallback_to_chat: options.fallbackToChat
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => window.setTimeout(resolve, ms))
}

export async function streamChat(options: StreamChatOptions): Promise<ApiResponse> {
  const { message, userId, sessionId, deepThink, useAgent = true, context, onChunk, signal } = options
  const endpoint = useAgent ? '/agent/chat' : '/streaming/chat'
  const body: Record<string, unknown> = {
    message,
    user_id: userId
  }
  if (sessionId) {
    body.session_id = sessionId
    body.conversation_id = sessionId
  }
  if (deepThink) {
    body.deep_think = true
    body.deep_thinking = true
  }
  if (context) {
    body.context = context
  }

  let res: Response
  try {
    res = await fetch(`${baseURL}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream, application/json' },
      body: JSON.stringify(body),
      signal
    })
  } catch (error) {
    if (useAgent) {
      return streamChat({ ...options, useAgent: false }).then(result => ({
        ...result,
        mode: 'chat',
        fallback_to_chat: true
      }))
    }
    throw error
  }

  if (!res.ok) {
    if (useAgent) {
      return streamChat({ ...options, useAgent: false }).then(result => ({
        ...result,
        mode: 'chat',
        fallback_to_chat: true
      }))
    }
    if (!useAgent && endpoint === '/streaming/chat') {
      const fallbackRes = await fetch(`${baseURL}/chat/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body),
        signal
      })
      if (!fallbackRes.ok) throw new Error(`请求失败: ${fallbackRes.status}`)
      const data = (await fallbackRes.json()) as ApiResponse & Record<string, unknown>
      const text = extractText(data) || data.response || ''
      if (text) {
        let displayed = ''
        for (const char of text) {
          displayed += char
          onChunk(displayed)
          await sleep(18)
        }
      }
      return {
        ...buildResponse(data, text, { mode: 'chat' })
      }
    }
    throw new Error(`请求失败: ${res.status}`)
  }

  const contentType = res.headers.get('content-type') || ''

  if (contentType.includes('text/event-stream') && res.body) {
    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    let fullText = ''
    let meta: ApiResponse = {}

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed || trimmed.startsWith(':')) continue
        let payload = trimmed
        if (payload.startsWith('data:')) payload = payload.slice(5).trim()
        if (payload === '[DONE]') continue

        try {
          const parsed = JSON.parse(payload) as Record<string, unknown>
          const eventType = parsed.type
          meta = { ...meta, ...(parsed as ApiResponse) }

          if (eventType === 'complete') {
            const finalText = extractText(parsed) || (parsed.full_response as string)
            if (finalText && !fullText) {
              for (const char of finalText) {
                fullText += char
                onChunk(fullText)
                await sleep(18)
              }
            }
            continue
          }

          if (eventType === 'start' || eventType === 'processing' || eventType === 'analysis' || eventType === 'generating') {
            continue
          }

          const chunk =
            (parsed.delta as string) ||
            (parsed.content as string) ||
            (parsed.token as string) ||
            (eventType ? '' : extractText(parsed))
          if (chunk) {
            for (const char of chunk) {
              fullText += char
              onChunk(fullText)
              await sleep(18)
            }
          }
        } catch {
          if (payload) {
            for (const char of payload) {
              fullText += char
              onChunk(fullText)
              await sleep(18)
            }
          }
        }
      }
    }

    return {
      ...buildResponse(meta as ApiResponse & Record<string, unknown>, fullText || meta.response || '', {
        mode: useAgent ? 'agent' : 'chat'
      })
    }
  }

  const data = (await res.json()) as ApiResponse & Record<string, unknown>
  const text = extractText(data) || data.response || ''
  if (useAgent && ((data.code !== undefined && data.code !== 200) || hasAgentFailure(data))) {
    return streamChat({ ...options, useAgent: false }).then(result => ({
      ...result,
      mode: 'chat',
      fallback_to_chat: true
    }))
  }
  if (text) {
    let displayed = ''
    for (const char of text) {
      displayed += char
      onChunk(displayed)
      await sleep(18)
    }
  }
  return buildResponse(data, text, { mode: useAgent ? 'agent' : 'chat' })
}

export async function chatOnce(options: Omit<StreamChatOptions, 'onChunk'>): Promise<ApiResponse> {
  let result: ApiResponse = {}
  result = await streamChat({ ...options, onChunk: () => {} })
  return result
}
