<template>
  <div class="chat-page">
    <van-nav-bar title="心语助手" left-arrow @click-left="$router.back()">
      <template #right>
        <van-icon name="plus" @click="newSession" />
        <van-icon name="records" style="margin-left: 12px" @click="$router.push('/user/sessions')" />
      </template>
    </van-nav-bar>

    <div ref="listRef" class="chat-page__messages">
      <div v-if="chatStore.currentSessionId" class="chat-page__context">
        <div>
          上下文：{{ contextSourceLabel }} · 已加载 {{ chatStore.currentContextInfo.historyCount }} 条历史
        </div>
        <p v-if="chatStore.currentContextInfo.isLocalLegacy">
          这是本地历史，会优先用于前端展示；后端可能无法读取这些旧上下文。
        </p>
        <details v-if="chatStore.currentContextInfo.summary">
          <summary>会话摘要</summary>
          <p>{{ chatStore.currentContextInfo.summary }}</p>
        </details>
      </div>
      <div v-if="!chatStore.messages.length" class="chat-page__empty">
        <p>🤖 你好，我是心语助手。</p>
        <p>有什么想聊的，都可以告诉我。</p>
      </div>
      <ChatBubble
        v-for="msg in chatStore.messages"
        :key="msg.id"
        :message="msg"
        @feedback="handleFeedback"
        @regenerate="handleRegenerate"
      />
      <div v-if="chatStore.isStreaming" class="chat-page__typing">
        {{ typingText }}
      </div>
    </div>

    <div class="chat-page__footer">
      <div class="chat-page__toolbar">
        <div class="chat-page__mode">
          <button
            type="button"
            :class="{ active: chatMode === 'chat' }"
            @click="chatMode = 'chat'"
          >
            普通聊天
          </button>
          <button
            type="button"
            :class="{ active: chatMode === 'agent' }"
            @click="chatMode = 'agent'"
          >
            Agent 智能
          </button>
        </div>
        <van-switch v-model="deepThink" size="18px" />
        <span class="chat-page__tool-label">深度思考</span>
        <span class="chat-page__tool-tip">
          {{ chatMode === 'agent' ? '知识库/工具辅助 · 回复可能更慢' : deepThink ? '更长回复 · 分析原因 · 给出行动建议' : '快速陪伴' }}
        </span>
      </div>

      <div class="chat-page__input">
        <van-field
          ref="inputRef"
          v-model="inputText"
          class="ignore-vw chat-page__field"
          rows="1"
          autosize
          type="textarea"
          placeholder="说说你的感受..."
          :disabled="chatStore.isStreaming"
          @keydown.enter.exact.prevent="send"
        />
        <van-button type="primary" size="small" :loading="chatStore.isStreaming" @click="send">
          发送
        </van-button>
      </div>
    </div>

    <CrisisModal v-model:show="showCrisis" />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { showToast, type FieldInstance } from 'vant'
import { getUserMemoryContext } from '@/api'
import type { AiAnalysis, ChatMessage, ChatMode, RagSearchResult, UserMemoryProfile } from '@/types'
import ChatBubble from '@/components/user/ChatBubble.vue'
import CrisisModal from '@/components/user/CrisisModal.vue'
import { useChatStore } from '@/stores/chat'
import { useUserStore } from '@/stores/user'
import { useWellnessStore } from '@/stores/wellness'
import { streamChat } from '@/utils/stream'

const route = useRoute()
const userStore = useUserStore()
const chatStore = useChatStore()
const wellnessStore = useWellnessStore()

const inputText = ref('')
const chatMode = ref<ChatMode>('chat')
const deepThink = ref(false)
const showCrisis = ref(false)
const listRef = ref<HTMLDivElement>()
const inputRef = ref<FieldInstance>()
const typingText = computed(() => {
  if (chatMode.value === 'agent') return 'Agent 智能分析中，正在尝试结合知识库与工具...'
  return deepThink.value ? '深度分析中，会更细致地梳理原因和建议...' : '正在输入...'
})
const contextSourceLabel = computed(() => {
  if (chatStore.currentContextInfo.isRemote) return '服务端会话'
  if (chatStore.currentContextInfo.isLocalLegacy) return '本地历史'
  return '草稿会话'
})

function buildAiAnalysis(
  res: { emotion?: string; crisis?: boolean; crisis_level?: string; ai_analysis?: AiAnalysis; analysis?: AiAnalysis },
  ragSources?: RagSearchResult[]
): AiAnalysis {
  if (res.ai_analysis || res.analysis) return res.ai_analysis || res.analysis || {}
  const riskLevel = res.crisis
    ? ((res.crisis_level as AiAnalysis['riskLevel']) || 'high')
    : res.emotion === '焦虑' || res.emotion === '悲伤'
      ? 'medium'
      : 'low'
  return {
    riskLevel,
    emotionIntensity: riskLevel === 'high' ? 95 : riskLevel === 'medium' ? 68 : 40,
    ragHit: !!ragSources?.length,
    suggestedAction:
      riskLevel === 'high'
        ? '建议立即展示危机干预资源，并提醒用户联系现实支持。'
        : riskLevel === 'medium'
          ? '建议引导用户做一次呼吸练习或情绪日记。'
          : '建议继续共情倾听，并鼓励用户记录情绪变化。'
  }
}

function scrollBottom(): void {
  nextTick(() => {
    if (listRef.value) {
      listRef.value.scrollTop = listRef.value.scrollHeight
    }
  })
}

function focusInput(): void {
  nextTick(() => {
    inputRef.value?.focus?.()
  })
}

function buildDiarySummary(userId: string): string {
  const diaries = wellnessStore.getUserDiaries(userId).slice(0, 3)
  if (!diaries.length) return ''
  return diaries
    .map(diary => {
      const sleep = diary.sleepHours ? `，睡眠 ${diary.sleepHours}h` : ''
      const triggers = diary.triggers.length ? `，触发因素：${diary.triggers.join('、')}` : ''
      return `${diary.date}：${diary.mood}，心情 ${diary.moodScore}/10，压力 ${diary.stressScore}/10${sleep}${triggers}`
    })
    .join('\n')
}

async function buildRequestContext(userId: string, sessionId: string, mode: ChatMode): Promise<Record<string, unknown>> {
  const context = chatStore.currentContextInfo
  const base: Record<string, unknown> = {
    client_context_version: 1,
    chat_mode: mode,
    history_count: context.historyCount,
    session_source: context.source,
    session_summary: context.summary || undefined
  }
  if (mode !== 'agent') return base

  const diarySummary = buildDiarySummary(userId)
  let memoryContext: UserMemoryProfile | null = null
  try {
    memoryContext = await getUserMemoryContext(userId)
  } catch {
    memoryContext = null
  }

  return {
    ...base,
    session_id: sessionId,
    local_diary_summary: diarySummary || undefined,
    memory_profile: memoryContext?.profile,
    important_memories: memoryContext?.memories?.slice(0, 5),
    emotion_trend: memoryContext?.emotionTrend
  }
}

function newSession(): void {
  const uid = userStore.currentUser?.id
  if (!uid) return
  const id = chatStore.createSession(uid)
  void chatStore.openSession(id)
  showToast('已创建新对话')
  focusInput()
}

async function send(): Promise<void> {
  const text = inputText.value.trim()
  const uid = userStore.currentUser?.id
  if (!text || !uid || chatStore.isStreaming) return

  const sessionId = await chatStore.ensureSession(uid)
  await chatStore.ensureSessionHistoryLoaded(sessionId)
  const mode = chatMode.value
  chatStore.addMessage(sessionId, { role: 'user', content: text, mode })
  chatStore.addMessage(sessionId, { role: 'assistant', content: '', mode })
  inputText.value = ''
  chatStore.isStreaming = true
  scrollBottom()

  const controller = new AbortController()
  const timeoutId = window.setTimeout(() => controller.abort(), 90000)

  try {
    let emotion: string | undefined
    let crisis = false

    const requestContext = await buildRequestContext(uid, sessionId, mode)
    const res = await streamChat({
      message: text,
      userId: uid,
      sessionId,
      deepThink: deepThink.value,
      useAgent: mode === 'agent',
      context: requestContext,
      signal: controller.signal,
      onChunk: content => {
        chatStore.updateLastAssistant(sessionId, content, { emotion, crisis, mode })
        scrollBottom()
      }
    })

    emotion = res.emotion
    crisis = !!res.crisis

    const reply =
      res.response ||
      res.reply ||
      res.answer ||
      '抱歉，我暂时无法回复，请稍后再试。'

    const ragSources = res.rag_sources || res.sources
    const aiAnalysis = buildAiAnalysis(res, ragSources)
    chatStore.updateLastAssistant(sessionId, reply, {
      emotion,
      crisis,
      ragSources,
      aiAnalysis,
      mode: res.mode || mode,
      contextUsed: {
        historyCount: chatStore.currentContextInfo.historyCount,
        sessionSource: chatStore.currentContextInfo.source,
        summary: chatStore.currentContextInfo.summary,
        usedDiary: mode === 'agent' && Boolean(requestContext.local_diary_summary),
        usedMemory:
          mode === 'agent' &&
          Array.isArray(requestContext.important_memories) &&
          requestContext.important_memories.length > 0,
        usedRag: Boolean(ragSources?.length)
      }
    })
    if (mode === 'agent' && res.fallback_to_chat) {
      showToast('Agent 暂不可用，已切换普通聊天完成回复')
    }

    if (crisis) {
      showCrisis.value = true
      await chatStore.addCrisisRecord({
        userId: uid,
        sessionId,
        content: text,
        level: (res.crisis_level as 'high' | 'medium' | 'low') || 'high',
        time: new Date().toISOString(),
        handled: false
      })
    }
    await chatStore.refreshSessions(uid)
  } catch (error) {
    const aborted = error instanceof DOMException && error.name === 'AbortError'
    chatStore.updateLastAssistant(
      sessionId,
      aborted
        ? '请求超时，请检查后端是否正常运行，或稍后重试。'
        : '网络或服务异常，请确认后端服务已启动（默认 http://localhost:8000）。'
    )
    showToast(aborted ? '请求超时' : '发送失败')
  } finally {
    window.clearTimeout(timeoutId)
    chatStore.isStreaming = false
    scrollBottom()
    focusInput()
  }
}

async function handleFeedback(messageId: string, feedback: ChatMessage['feedback']): Promise<void> {
  const sessionId = chatStore.currentSessionId
  if (!sessionId) return
  await chatStore.updateMessageFeedback(sessionId, messageId, feedback, userStore.currentUser?.id)
  showToast(feedback === 'up' ? '感谢反馈' : '已记录改进意见')
}

function handleRegenerate(messageId: string): void {
  const idx = chatStore.messages.findIndex(msg => msg.id === messageId)
  if (idx <= 0 || chatStore.isStreaming) return
  const previousUser = [...chatStore.messages]
    .slice(0, idx)
    .reverse()
    .find(msg => msg.role === 'user')
  if (!previousUser) return
  inputText.value = previousUser.content
  send()
}

watch(
  () => chatStore.messages.length,
  () => scrollBottom()
)

onMounted(() => {
  chatStore.isStreaming = false
  void chatStore.refreshSessions(userStore.currentUser?.id)
  const sessionId = route.query.sessionId as string | undefined
  if (sessionId) {
    void chatStore.openSession(sessionId)
  }
  focusInput()
})

onUnmounted(() => {
  chatStore.isStreaming = false
})
</script>

<style scoped lang="less">
.chat-page {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  height: 100%;
  background:
    radial-gradient(circle at 100% 0%, rgba(107, 157, 252, 0.08), transparent 45%),
    #f7f9fc;

  &__messages {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: 12px;
    -webkit-overflow-scrolling: touch;
  }

  &__empty {
    text-align: center;
    color: #94a3b8;
    padding: 40px 20px;
    font-size: 14px;
    line-height: 1.8;
  }

  &__context {
    margin-bottom: 10px;
    border: 1px solid #e0edff;
    border-radius: 12px;
    background: rgba(255, 255, 255, 0.88);
    padding: 8px 10px;
    color: #64748b;
    font-size: 12px;
    line-height: 1.5;

    div {
      color: #334155;
      font-weight: 600;
    }

    p {
      margin: 4px 0 0;
    }

    details {
      margin-top: 4px;
    }

    summary {
      cursor: pointer;
      color: #3b82f6;
    }
  }

  &__typing {
    font-size: 12px;
    color: #94a3b8;
    padding: 0 12px 8px;
  }

  &__footer {
    flex-shrink: 0;
    background: rgba(255, 255, 255, 0.96);
    border-top: 1px solid #eef2f7;
    backdrop-filter: blur(8px);
    padding-bottom: env(safe-area-inset-bottom);
  }

  &__toolbar {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    padding: 8px 12px 0;
  }

  &__mode {
    display: inline-flex;
    border-radius: 999px;
    background: #f1f5f9;
    padding: 2px;

    button {
      border: 0;
      border-radius: 999px;
      background: transparent;
      padding: 4px 10px;
      color: #64748b;
      font-size: 12px;
      cursor: pointer;

      &.active {
        background: #6b9dfc;
        color: #fff;
        box-shadow: 0 2px 6px rgba(107, 157, 252, 0.24);
      }
    }
  }

  &__tool-label {
    font-size: 12px;
    color: #64748b;
  }

  &__tool-tip {
    border-radius: 999px;
    background: #eef6ff;
    padding: 2px 8px;
    color: #409eff;
    font-size: 11px;
  }

  &__input {
    display: flex;
    align-items: flex-end;
    gap: 8px;
    padding: 8px 12px;
  }

  &__field {
    flex: 1;
    min-width: 0;
    background: #f8fafc;
    border-radius: 12px;
  }

  :deep(.van-field__control) {
    min-height: 36px;
    max-height: 120px;
  }
}
</style>
