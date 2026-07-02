<template>
  <div class="chat-bubble" :class="[`chat-bubble--${message.role}`]">
    <div v-if="message.role === 'assistant'" class="chat-bubble__avatar">🤖</div>
    <div class="chat-bubble__body">
      <div
        v-if="message.role === 'assistant'"
        class="chat-bubble__content markdown-body"
        v-html="html"
      />
      <div v-else class="chat-bubble__content">{{ message.content }}</div>
      <div v-if="message.role === 'assistant' && message.mode === 'agent'" class="chat-bubble__mode">
        Agent 智能模式
      </div>
      <details v-if="message.ragSources?.length" class="chat-bubble__sources">
        <summary>参考知识 {{ message.ragSources.length }} 条</summary>
        <div class="chat-bubble__source-list">
          <div v-for="(source, index) in message.ragSources" :key="index" class="chat-bubble__source-item">
            <div class="chat-bubble__source-title">
              {{ index + 1 }}. {{ getSourceTitle(source) }}
              <span v-if="formatScore(source)">相关度 {{ formatScore(source) }}</span>
            </div>
            <p>{{ getSourceContent(source) }}</p>
          </div>
        </div>
      </details>
      <div v-if="message.aiAnalysis && message.role === 'assistant'" class="chat-bubble__analysis">
        <span>风险：{{ riskLabel }}</span>
        <span v-if="message.aiAnalysis.emotionIntensity">强度：{{ message.aiAnalysis.emotionIntensity }}</span>
        <span v-if="message.aiAnalysis.ragHit">RAG已命中</span>
      </div>
      <div v-if="contextBadges.length" class="chat-bubble__analysis">
        <span v-for="badge in contextBadges" :key="badge">{{ badge }}</span>
      </div>
      <div v-if="message.aiAnalysis?.suggestedAction && message.role === 'assistant'" class="chat-bubble__suggestion">
        {{ message.aiAnalysis.suggestedAction }}
      </div>
      <EmotionTag v-if="message.emotion" :emotion="message.emotion" />
      <div v-if="message.role === 'assistant' && message.content" class="chat-bubble__actions">
        <button type="button" @click="copyContent">复制</button>
        <button
          type="button"
          :class="{ active: message.feedback === 'up' }"
          @click="$emit('feedback', message.id, 'up')"
        >
          有帮助
        </button>
        <button
          type="button"
          :class="{ active: message.feedback === 'down' }"
          @click="$emit('feedback', message.id, 'down')"
        >
          需改进
        </button>
        <button type="button" @click="$emit('regenerate', message.id)">重新生成</button>
      </div>
      <div class="chat-bubble__time">{{ message.time }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { showToast } from 'vant'
import type { ChatMessage, RagSearchResult } from '@/types'
import { renderMarkdown } from '@/utils/markdown'
import EmotionTag from './EmotionTag.vue'

const props = defineProps<{ message: ChatMessage }>()
defineEmits<{
  feedback: [messageId: string, feedback: 'up' | 'down']
  regenerate: [messageId: string]
}>()
const html = computed(() => renderMarkdown(props.message.content))
const riskLabel = computed(() => {
  const level = props.message.aiAnalysis?.riskLevel
  if (level === 'high') return '高'
  if (level === 'medium') return '中'
  return '低'
})
const contextBadges = computed(() => {
  const context = props.message.contextUsed
  if (!context || props.message.role !== 'assistant') return []
  const badges: string[] = []
  if (typeof context.historyCount === 'number') badges.push(`历史 ${context.historyCount} 条`)
  if (context.usedMemory) badges.push('已参考长期记忆')
  if (context.usedDiary) badges.push('已参考近期日记')
  if (context.usedRag) badges.push('已参考知识库')
  if (context.sessionSource === 'local_legacy') badges.push('本地历史上下文')
  return badges
})

function getSourceTitle(source: RagSearchResult): string {
  const metadata = source.metadata || {}
  const title = metadata.title || metadata.topic || metadata.source || source.title || source.topic
  return typeof title === 'string' && title ? title : '知识片段'
}

function getSourceContent(source: RagSearchResult): string {
  const text = source.content || source.text || ''
  return text.length > 120 ? `${text.slice(0, 120)}...` : text
}

function formatScore(source: RagSearchResult): string {
  const raw = source.score ?? source.similarity ?? source.relevance_score
  if (typeof raw !== 'number') return ''
  const percent = raw <= 1 ? Math.round(raw * 100) : Math.round(raw)
  return `${percent}%`
}

async function copyContent(): Promise<void> {
  try {
    await navigator.clipboard.writeText(props.message.content)
    showToast('已复制')
  } catch {
    showToast('复制失败')
  }
}
</script>

<style scoped lang="less">
.chat-bubble {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;

  &--user {
    flex-direction: row-reverse;

    .chat-bubble__content {
      background: #6b9dfc;
      color: #fff;
      border-radius: 16px 4px 16px 16px;
    }

    .chat-bubble__time {
      text-align: right;
    }
  }

  &--assistant {
    .chat-bubble__content {
      background: #fff;
      color: #334155;
      border-radius: 4px 16px 16px 16px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
    }
  }

  &__avatar {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: #e8f0fe;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  &__body {
    max-width: 78%;
  }

  &__content {
    padding: 10px 14px;
    font-size: 14px;
    line-height: 1.6;
  }

  &__sources {
    margin-top: 6px;
    border-radius: 10px;
    background: #eef6ff;
    color: #409eff;
    font-size: 11px;
    overflow: hidden;

    summary {
      cursor: pointer;
      padding: 5px 8px;
      user-select: none;
    }
  }

  &__mode {
    display: inline-flex;
    align-items: center;
    margin-top: 6px;
    border-radius: 999px;
    background: #f0fdfa;
    padding: 2px 8px;
    color: #0f766e;
    font-size: 11px;
  }

  &__source-list {
    display: grid;
    gap: 6px;
    padding: 0 8px 8px;
  }

  &__source-item {
    border-radius: 8px;
    background: #fff;
    padding: 7px 8px;
    color: #475569;

    p {
      margin: 4px 0 0;
      line-height: 1.5;
    }
  }

  &__source-title {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    color: #1d4ed8;
    font-weight: 600;

    span {
      flex-shrink: 0;
      color: #64748b;
      font-weight: 400;
    }
  }

  &__analysis {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 6px;

    span {
      border-radius: 999px;
      background: #f8fafc;
      padding: 2px 8px;
      color: #64748b;
      font-size: 11px;
    }
  }

  &__suggestion {
    margin-top: 6px;
    border-left: 3px solid #7ec8b8;
    border-radius: 8px;
    background: #f0fdfa;
    padding: 7px 9px;
    color: #0f766e;
    font-size: 12px;
    line-height: 1.5;
  }

  &__actions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 6px;

    button {
      border: 0;
      border-radius: 999px;
      padding: 2px 8px;
      background: #f1f5f9;
      color: #64748b;
      font-size: 11px;
      cursor: pointer;

      &.active {
        background: #e0edff;
        color: #409eff;
      }
    }
  }

  &__time {
    font-size: 11px;
    color: #94a3b8;
    margin-top: 4px;
  }
}
</style>
