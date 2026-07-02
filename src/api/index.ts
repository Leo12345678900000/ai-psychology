import request from '@/utils/request'
import type {
  AgentTool,
  ApiResponse,
  ChatMessage,
  ChatSession,
  EmotionStat,
  HealthStatus,
  MemoryItem,
  RagSearchResult,
  RagStatus,
  UserMemoryProfile
} from '@/types'

export function checkHealth(): Promise<HealthStatus> {
  return request.get<HealthStatus>('/health')
}

export function getSystemInfo(): Promise<Record<string, unknown>> {
  return request.get<Record<string, unknown>>('/')
}

function unwrapData<T>(value: unknown): T {
  if (value && typeof value === 'object' && 'data' in value) {
    return (value as { data: T }).data
  }
  return value as T
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
}

function normalizeTime(value: unknown): string {
  if (typeof value !== 'string' || !value) return new Date().toISOString().slice(0, 16).replace('T', ' ')
  return value.replace('T', ' ').slice(0, 16)
}

export async function getUserSessions(userId: string): Promise<ChatSession[]> {
  const res = await request.get<unknown>(`/chat/users/${encodeURIComponent(userId)}/sessions`)
  const data = asRecord(unwrapData<unknown>(res))
  const sessions = Array.isArray(data.sessions) ? data.sessions : []
  return sessions.map(item => {
    const row = asRecord(item)
    const id = String(row.session_id || row.id || '')
    return {
      id,
      userId,
      title: String(row.title || '新对话'),
      lastMessage: String(row.preview || row.lastMessage || ''),
      messageCount: Number(row.message_count || row.messageCount || 0),
      lastActive: normalizeTime(row.updated_at || row.created_at || row.lastActive),
      mainEmotion: typeof row.mainEmotion === 'string' ? row.mainEmotion : undefined,
      hasCrisis: Boolean(row.hasCrisis),
      source: 'remote' as const
    }
  }).filter(session => session.id)
}

export async function getSessionSummary(sessionId: string): Promise<string> {
  const res = await request.get<unknown>(`/chat/sessions/${encodeURIComponent(sessionId)}/summary`)
  const data = asRecord(unwrapData<unknown>(res))
  const candidates = [
    data.summary,
    data.session_summary,
    data.content,
    data.text,
    asRecord(data.data).summary,
    asRecord(data.result).summary
  ]
  const summary = candidates.find(value => typeof value === 'string' && value.trim())
  if (typeof summary === 'string') return summary
  const messageCount = Number(data.message_count || data.total || 0)
  const emotionDistribution = asRecord(data.emotion_distribution)
  const emotions = Object.entries(emotionDistribution)
    .map(([emotion, count]) => `${emotion} ${count}`)
    .join('、')
  if (messageCount || emotions) {
    return `该会话共有 ${messageCount} 条消息${emotions ? `，主要情绪分布：${emotions}` : ''}。`
  }
  return ''
}

export async function getSessionHistory(sessionId: string): Promise<ChatMessage[]> {
  const res = await request.get<unknown>(`/chat/sessions/${encodeURIComponent(sessionId)}/history?limit=100`)
  const data = asRecord(unwrapData<unknown>(res))
  const messages = Array.isArray(data.messages) ? data.messages : Array.isArray(data.data) ? data.data : []
  return messages
    .map(item => {
      const row = asRecord(item)
      return {
        id: String(row.id || `${row.role || 'msg'}_${row.timestamp || row.time || Date.now()}`),
        role: row.role === 'assistant' ? 'assistant' : 'user',
        content: String(row.content || ''),
        time: normalizeTime(row.timestamp || row.created_at || row.time),
        emotion: typeof row.emotion === 'string' ? row.emotion : undefined,
        crisis: Boolean(row.crisis),
        feedback: row.feedback === 'up' || row.feedback === 'down' ? row.feedback : undefined
      } satisfies ChatMessage
    })
    .reverse()
}

export async function deleteRemoteSession(sessionId: string): Promise<void> {
  await request.delete(`/chat/sessions/${encodeURIComponent(sessionId)}`)
}

function normalizeMemoryList(value: unknown): MemoryItem[] {
  const data = asRecord(unwrapData<unknown>(value))
  const list = Array.isArray(value)
    ? value
    : Array.isArray(data.memories)
      ? data.memories
      : Array.isArray(data.important_memories)
        ? data.important_memories
        : Array.isArray(data.data)
          ? data.data
          : Array.isArray(asRecord(data.data).memories)
            ? asRecord(data.data).memories as unknown[]
            : Array.isArray(asRecord(data.data).important_memories)
              ? asRecord(data.data).important_memories as unknown[]
              : []
  return list.map(item => asRecord(item) as MemoryItem)
}

export async function getImportantMemories(userId: string, limit = 5): Promise<MemoryItem[]> {
  const res = await request.get<unknown>(`/memory/users/${encodeURIComponent(userId)}/memories/important?limit=${limit}`)
  return normalizeMemoryList(res)
}

export async function getMemoryProfile(userId: string): Promise<Record<string, unknown>> {
  const res = await request.get<unknown>(`/memory/users/${encodeURIComponent(userId)}/profile`)
  return asRecord(unwrapData<unknown>(res))
}

export async function getMemoryEmotionTrend(userId: string, days = 7): Promise<Record<string, unknown>> {
  const res = await request.get<unknown>(`/memory/users/${encodeURIComponent(userId)}/emotion-trend?days=${days}`)
  return asRecord(unwrapData<unknown>(res))
}

export async function getUserMemoryContext(userId: string): Promise<UserMemoryProfile> {
  const [profile, memories, emotionTrend] = await Promise.all([
    getMemoryProfile(userId).catch(() => ({})),
    getImportantMemories(userId, 5).catch(() => []),
    getMemoryEmotionTrend(userId, 7).catch(() => ({}))
  ])
  return { userId, profile, memories, emotionTrend }
}

export async function submitFeedback(payload: {
  sessionId: string
  userId?: string
  messageId?: string
  feedback: 'up' | 'down'
  userMessage?: string
  botResponse?: string
}): Promise<void> {
  await request.post('/feedback/', {
    session_id: payload.sessionId,
    user_id: payload.userId,
    message_id: payload.messageId ? Number(payload.messageId) || undefined : undefined,
    feedback_type: payload.feedback === 'up' ? 'helpful' : 'lack_empathy',
    rating: payload.feedback === 'up' ? 5 : 2,
    comment: payload.feedback === 'up' ? '有帮助' : '需改进',
    user_message: payload.userMessage,
    bot_response: payload.botResponse
  })
}

export async function getEmotionReport(userId: string, days = 7): Promise<{
  trend: { date: string; value: number }[]
  distribution: EmotionStat[]
  keywords: string[]
} | null> {
  const res = await request.get<unknown>(`/api/emotion/report/${encodeURIComponent(userId)}?days=${days}`)
  const data = asRecord(unwrapData<unknown>(res))
  const visualization = asRecord(data.visualization_data)
  const timeline = Array.isArray(visualization.timeline) ? visualization.timeline : []
  const pie = Array.isArray(visualization.pie_chart) ? visualization.pie_chart : []
  const trendAnalysis = asRecord(data.trend_analysis)
  const keywords = Array.isArray(trendAnalysis.keywords)
    ? trendAnalysis.keywords.map(String)
    : []

  return {
    trend: timeline.map(item => {
      const row = asRecord(item)
      return {
        date: String(row.date || row.time || ''),
        value: Number(row.value || row.intensity || row.score || 0)
      }
    }),
    distribution: pie.map(item => {
      const row = asRecord(item)
      return {
        name: String(row.name || row.emotion || '未知'),
        value: Number(row.value || row.count || 0)
      }
    }),
    keywords
  }
}

export async function getRagStatus(): Promise<RagStatus> {
  try {
    const res = await request.get<unknown>('/api/rag/status')
    return unwrapData<RagStatus>(res)
  } catch {
    return request.get<RagStatus>('/rag/status')
  }
}

export async function searchRag(query: string): Promise<RagSearchResult[] | ApiResponse> {
  try {
    const res = await request.post<unknown>('/api/rag/search', { query, k: 3 })
    const data = unwrapData<unknown>(res)
    if (data && typeof data === 'object' && 'results' in data) {
      return (data as { results?: RagSearchResult[] }).results || []
    }
    return data as RagSearchResult[] | ApiResponse
  } catch {
    const res = await request.post<unknown>('/rag/search', { query, text: query })
    const data = unwrapData<unknown>(res)
    if (data && typeof data === 'object' && 'results' in data) {
      return (data as { results?: RagSearchResult[] }).results || []
    }
    return data as RagSearchResult[] | ApiResponse
  }
}

export async function getAgentTools(): Promise<AgentTool[] | ApiResponse> {
  const res = await request.get<unknown>('/agent/tools')
  if (res && typeof res === 'object' && 'data' in res) {
    const data = (res as { data?: { tools?: AgentTool[] } }).data
    if (data?.tools) return data.tools
  }
  return res as AgentTool[] | ApiResponse
}
