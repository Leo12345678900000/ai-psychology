import { describe, expect, it } from 'vitest'
import { extractText, extractRagSources, hasAgentFailure } from '@/utils/stream'

describe('stream helpers', () => {
  it('extractText reads nested response fields', () => {
    const data = { data: { result: { content: '你好' } } }
    expect(extractText(data)).toBe('你好')
  })

  it('extractText prefers direct response key', () => {
    expect(extractText({ response: 'reply text' })).toBe('reply text')
  })

  it('extractRagSources normalizes rag_sources array', () => {
    const data = {
      rag_sources: [{ content: '知识 A', score: 0.9 }]
    }
    const sources = extractRagSources(data)
    expect(sources).toHaveLength(1)
    expect(sources[0].content).toBe('知识 A')
    expect(sources[0].score).toBe(0.9)
  })

  it('hasAgentFailure detects success false and error string', () => {
    expect(hasAgentFailure({ success: false })).toBe(true)
    expect(hasAgentFailure({ error: 'internal error' })).toBe(true)
    expect(hasAgentFailure({ response: 'ok' })).toBe(false)
  })
})
