<template>
  <div class="chat-timeline">
    <div v-for="msg in messages" :key="msg.id" class="chat-timeline__item">
      <div class="chat-timeline__role">{{ msg.role === 'user' ? '用户' : 'AI' }}</div>
      <div class="chat-timeline__content">{{ msg.content }}</div>
      <div class="chat-timeline__meta">
        {{ msg.time }}
        <el-tag v-if="msg.emotion" size="small" type="info">{{ msg.emotion }}</el-tag>
        <el-tag v-if="msg.crisis" size="small" type="danger">危机</el-tag>
      </div>
    </div>
    <el-empty v-if="!messages.length" description="暂无对话记录" />
  </div>
</template>

<script setup lang="ts">
import type { ChatMessage } from '@/types'

defineProps<{ messages: ChatMessage[] }>()
</script>

<style scoped lang="less">
.chat-timeline {
  &__item {
    padding: 12px 0;
    border-bottom: 1px solid #f0f0f0;
  }

  &__role {
    font-size: 12px;
    color: #409eff;
    font-weight: 600;
    margin-bottom: 4px;
  }

  &__content {
    font-size: 14px;
    color: #334155;
    line-height: 1.6;
    white-space: pre-wrap;
  }

  &__meta {
    margin-top: 6px;
    font-size: 12px;
    color: #94a3b8;
    display: flex;
    align-items: center;
    gap: 8px;
  }
}
</style>
