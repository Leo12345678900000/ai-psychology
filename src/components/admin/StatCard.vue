<template>
  <el-card shadow="never" class="stat-card">
    <div class="stat-card__body">
      <div class="stat-card__icon" :style="{ background: color + '18', color }">
        <el-icon :size="14"><component :is="icon" /></el-icon>
      </div>
      <div class="stat-card__content">
        <div class="stat-card__value">{{ value }}</div>
        <div class="stat-card__label">{{ label }}</div>
      </div>
    </div>
  </el-card>
</template>

<script setup lang="ts">
import type { Component } from 'vue'

withDefaults(
  defineProps<{
    label: string
    value: string | number
    icon: Component
    color?: string
  }>(),
  { color: '#409eff' }
)
</script>

<style scoped lang="less">
.stat-card {
  height: 100%;

  :deep(.el-card__body) {
    padding: 0.55rem 0.7rem;
  }

  &__body {
    display: flex;
    align-items: center;
    gap: 0.6rem;
  }

  &__icon {
    width: 2rem;
    height: 2rem;
    border-radius: 0.32rem;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  &__value {
    font-size: 0.98rem;
    font-weight: 700;
    color: #1f2937;
    line-height: 1.2;
  }

  &__label {
    font-size: 0.72rem;
    color: #909399;
    margin-top: 0.1rem;
  }
}
</style>
