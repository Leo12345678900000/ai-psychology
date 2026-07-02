import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { ChatMessage, ChatSession, CrisisRecord, EmotionStat } from '@/types'
import {
  deleteRemoteSession,
  getSessionHistory,
  getSessionSummary,
  getUserSessions as getRemoteUserSessions,
  submitFeedback
} from '@/api'
import { crisisRepository } from '@/db/repositories/localRepository'
import { formatDateKey, formatTime, genId, getItem, truncate } from '@/utils/storage'

const SESSIONS_KEY = 'chat_sessions'
const MESSAGES_PREFIX = 'chat_messages_'

export const useChatStore = defineStore('chat', () => {
  const sessions = ref<ChatSession[]>([])
  const currentSessionId = ref<string | null>(null)
  const messages = ref<ChatMessage[]>([])
  const messageCache = ref<Record<string, ChatMessage[]>>({})
  const loadedSessionIds = ref<Set<string>>(new Set())
  const isStreaming = ref(false)
  const crisisRecords = ref<CrisisRecord[]>([])

  const currentSession = computed(() =>
    sessions.value.find(s => s.id === currentSessionId.value) || null
  )
  const currentContextInfo = computed(() => {
    const session = currentSession.value
    return {
      source: session?.source || 'draft',
      historyCount: messages.value.length,
      summary: session?.summary || '',
      isRemote: session?.source === 'remote',
      isLocalLegacy: session?.source === 'local_legacy',
      isDraft: session?.source === 'draft'
    }
  })

  function loadLegacySessions(): ChatSession[] {
    return getItem<ChatSession[]>(SESSIONS_KEY, []).map(session => ({
      ...session,
      source: session.source || 'local_legacy'
    }))
  }

  function loadLegacyMessages(sessionId: string): ChatMessage[] {
    return getItem<ChatMessage[]>(MESSAGES_PREFIX + sessionId, [])
  }

  function applyCrisisFlags(list: ChatSession[], crisisSessionIds: Set<string>): ChatSession[] {
    return list.map(session => ({
      ...session,
      hasCrisis: session.hasCrisis || crisisSessionIds.has(session.id)
    }))
  }

  function mergeLegacySessions(
    remoteSessions: ChatSession[],
    userId: string | undefined,
    crisisSessionIds: Set<string>
  ): ChatSession[] {
    const remoteIds = new Set(remoteSessions.map(session => session.id))
    const legacy = loadLegacySessions()
      .filter(session => !userId || session.userId === userId)
      .filter(session => !remoteIds.has(session.id))
    return applyCrisisFlags([...remoteSessions, ...legacy], crisisSessionIds)
  }

  function updateSessionFromMessage(sessionId: string, full: ChatMessage, list: ChatMessage[]): void {
    const idx = sessions.value.findIndex(s => s.id === sessionId)
    if (idx < 0) return
    const next = [...sessions.value]
    next[idx] = {
      ...next[idx],
      lastMessage: truncate(full.content, 40),
      messageCount: list.length,
      lastActive: full.time,
      mainEmotion: full.emotion || next[idx].mainEmotion,
      hasCrisis: full.crisis || next[idx].hasCrisis
    }
    if (full.role === 'user' && next[idx].title === '新对话') {
      next[idx].title = truncate(full.content, 16)
    }
    sessions.value = next
  }

  async function refreshCrisisRecords(): Promise<void> {
    crisisRecords.value = await crisisRepository.list()
  }

  async function refreshSessions(userId?: string): Promise<void> {
    await refreshCrisisRecords()
    const crisisSessionIds = new Set(crisisRecords.value.map(r => r.sessionId))
    if (userId) {
      try {
        sessions.value = mergeLegacySessions(await getRemoteUserSessions(userId), userId, crisisSessionIds)
        return
      } catch {
        // 后端不可用时使用旧本地数据兜底，保证开发环境仍可打开页面。
      }
    }
    sessions.value = applyCrisisFlags(loadLegacySessions(), crisisSessionIds)
  }

  function createSession(userId: string, title = '新对话'): string {
    const session: ChatSession = {
      id: genId(),
      userId,
      title,
      lastMessage: '',
      messageCount: 0,
      lastActive: formatTime(),
      source: 'draft'
    }
    sessions.value = [session, ...sessions.value.filter(s => s.id !== session.id)]
    messageCache.value = { ...messageCache.value, [session.id]: [] }
    return session.id
  }

  async function openSession(sessionId: string): Promise<void> {
    currentSessionId.value = sessionId
    try {
      const remoteMessages = await getSessionHistory(sessionId)
      const legacyMessages = loadLegacyMessages(sessionId)
      const resolved = remoteMessages.length || !legacyMessages.length ? remoteMessages : legacyMessages
      messageCache.value = { ...messageCache.value, [sessionId]: resolved }
      messages.value = resolved
      loadedSessionIds.value = new Set([...loadedSessionIds.value, sessionId])
      await loadSessionSummary(sessionId)
    } catch {
      const cached = messageCache.value[sessionId] || loadLegacyMessages(sessionId)
      messageCache.value = { ...messageCache.value, [sessionId]: cached }
      messages.value = cached
      loadedSessionIds.value = new Set([...loadedSessionIds.value, sessionId])
    }
  }

  async function loadSessionSummary(sessionId: string): Promise<void> {
    const session = sessions.value.find(s => s.id === sessionId)
    if (session?.source && session.source !== 'remote') return
    try {
      const summary = await getSessionSummary(sessionId)
      if (!summary) return
      sessions.value = sessions.value.map(item =>
        item.id === sessionId ? { ...item, summary } : item
      )
    } catch {
      // 摘要只用于上下文透明展示，失败不影响聊天。
    }
  }

  async function ensureSessionHistoryLoaded(sessionId: string): Promise<void> {
    if (loadedSessionIds.value.has(sessionId) && messageCache.value[sessionId]) return
    await openSession(sessionId)
  }

  async function ensureSession(userId: string): Promise<string> {
    if (currentSessionId.value) return currentSessionId.value
    const id = createSession(userId)
    await openSession(id)
    return id
  }

  function addMessage(sessionId: string, msg: Omit<ChatMessage, 'id' | 'time'>): ChatMessage {
    const full: ChatMessage = {
      ...msg,
      id: genId(),
      time: formatTime()
    }
    const list = [...(messageCache.value[sessionId] || []), full]
    messageCache.value = { ...messageCache.value, [sessionId]: list }
    if (currentSessionId.value === sessionId) {
      messages.value = list
    }
    updateSessionFromMessage(sessionId, full, list)
    return full
  }

  function updateLastAssistant(sessionId: string, content: string, extra?: Partial<ChatMessage>): void {
    const list = [...(messageCache.value[sessionId] || [])]
    let updated: ChatMessage | null = null
    for (let i = list.length - 1; i >= 0; i--) {
      if (list[i].role === 'assistant') {
        list[i] = { ...list[i], content, ...extra }
        updated = list[i]
        break
      }
    }
    messageCache.value = { ...messageCache.value, [sessionId]: list }
    if (currentSessionId.value === sessionId) {
      messages.value = [...list]
    }
    if (updated) {
      updateSessionFromMessage(sessionId, updated, list)
    }
  }

  async function updateMessageFeedback(
    sessionId: string,
    messageId: string,
    feedback: ChatMessage['feedback'],
    userId?: string
  ): Promise<void> {
    const list = (messageCache.value[sessionId] || []).map(msg =>
      msg.id === messageId ? { ...msg, feedback } : msg
    )
    messageCache.value = { ...messageCache.value, [sessionId]: list }
    if (currentSessionId.value === sessionId) {
      messages.value = [...list]
    }

    const target = list.find(msg => msg.id === messageId)
    if (target?.role === 'assistant' && feedback) {
      const previousUser = [...list]
        .slice(0, list.findIndex(msg => msg.id === messageId))
        .reverse()
        .find(msg => msg.role === 'user')
      try {
        await submitFeedback({
          sessionId,
          userId,
          messageId,
          feedback,
          userMessage: previousUser?.content,
          botResponse: target.content
        })
      } catch {
        // 反馈 API 不可用时保留本地 UI 状态，不阻塞用户继续对话。
      }
    }
  }

  async function deleteSession(sessionId: string): Promise<void> {
    try {
      await deleteRemoteSession(sessionId)
    } catch {
      // 本地临时会话或后端不可用时仅清理前端状态。
    }
    sessions.value = sessions.value.filter(s => s.id !== sessionId)
    const nextCache = { ...messageCache.value }
    delete nextCache[sessionId]
    messageCache.value = nextCache
    if (currentSessionId.value === sessionId) {
      currentSessionId.value = null
      messages.value = []
    }
  }

  async function addCrisisRecord(record: Omit<CrisisRecord, 'id'>): Promise<void> {
    const item: CrisisRecord = { ...record, id: genId() }
    await crisisRepository.add(item)
    await refreshCrisisRecords()
  }

  async function updateCrisisRecord(
    id: string,
    patch: Partial<Pick<CrisisRecord, 'status' | 'handler' | 'note' | 'handled' | 'handledAt'>>
  ): Promise<void> {
    await crisisRepository.update(id, patch)
    await refreshCrisisRecords()
  }

  async function markCrisisHandled(id: string): Promise<void> {
    await updateCrisisRecord(id, {
      handled: true,
      status: 'closed',
      handledAt: formatTime()
    })
  }

  function getUserSessions(userId: string): ChatSession[] {
    return sessions.value.filter(s => s.userId === userId)
  }

  function getSessionMessages(sessionId: string): ChatMessage[] {
    return messageCache.value[sessionId] || loadLegacyMessages(sessionId)
  }

  function getEmotionStats(userId: string, days = 7): {
    trend: { date: string; value: number }[]
    distribution: EmotionStat[]
    keywords: string[]
  } {
    const userSessions = getUserSessions(userId)
    const emotionMap: Record<string, number> = {}
    const dateMap: Record<string, number> = {}
    const keywords: string[] = []

    const emotionScore: Record<string, number> = {
      开心: 80,
      快乐: 85,
      平静: 70,
      中性: 60,
      焦虑: 35,
      悲伤: 30,
      愤怒: 25,
      压力: 40,
      疲惫: 45
    }

    for (let i = days - 1; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      dateMap[formatDateKey(d)] = 60
    }

    for (const session of userSessions) {
      const msgs = getSessionMessages(session.id)
      for (const msg of msgs) {
        if (msg.emotion) {
          emotionMap[msg.emotion] = (emotionMap[msg.emotion] || 0) + 1
          const day = msg.time.slice(0, 10)
          if (day in dateMap) {
            dateMap[day] = emotionScore[msg.emotion] ?? 50
          }
          if (!keywords.includes(msg.emotion)) keywords.push(msg.emotion)
        }
      }
    }

    return {
      trend: Object.entries(dateMap).map(([date, value]) => ({ date, value })),
      distribution: Object.entries(emotionMap).map(([name, value]) => ({ name, value })),
      keywords: keywords.slice(0, 6)
    }
  }

  function getSessionStats(): {
    todaySessions: number
    activeUsers: number
    crisisCount: number
    dailyTrend: { date: string; count: number }[]
  } {
    const all = sessions.value
    const today = formatDateKey()
    const todaySessions = all.filter(s => s.lastActive.startsWith(today)).length
    const activeUsers = new Set(all.map(s => s.userId)).size
    const crisisCount = crisisRecords.value.length

    const dailyTrend: { date: string; count: number }[] = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const key = formatDateKey(d)
      dailyTrend.push({
        date: key.slice(5),
        count: all.filter(s => s.lastActive.startsWith(key)).length
      })
    }

    return { todaySessions, activeUsers, crisisCount, dailyTrend }
  }

  return {
    sessions,
    currentSessionId,
    messages,
    isStreaming,
    crisisRecords,
    currentSession,
    currentContextInfo,
    refreshCrisisRecords,
    refreshSessions,
    loadSessionSummary,
    ensureSessionHistoryLoaded,
    createSession,
    openSession,
    ensureSession,
    addMessage,
    updateLastAssistant,
    updateMessageFeedback,
    deleteSession,
    addCrisisRecord,
    updateCrisisRecord,
    markCrisisHandled,
    getUserSessions,
    getSessionMessages,
    getEmotionStats,
    getSessionStats
  }
})
