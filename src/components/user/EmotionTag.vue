<template>
  <span class="emotion-tag" :style="{ background: color + '20', color }">{{ emotion }}</span>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ emotion: string }>()

const colorMap: Record<string, string> = {
  开心: '#22c55e',
  快乐: '#22c55e',
  平静: '#06b6d4',
  中性: '#64748b',
  焦虑: '#f59e0b',
  悲伤: '#6366f1',
  愤怒: '#ef4444',
  压力: '#f97316',
  疲惫: '#8b5cf6'
}

const color = computed(() => colorMap[props.emotion] || '#6b9dfc')
</script>

<style scoped lang="less">
.emotion-tag {
  display: inline-block;
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 999px;
  margin-top: 6px;
}
</style>
