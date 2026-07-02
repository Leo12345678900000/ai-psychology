<template>
  <div class="exercise-page">
    <van-nav-bar title="心理练习" left-arrow @click-left="$router.back()" />

    <div class="exercise-page__hero page-card">
      <h3>选择一个适合当下的练习</h3>
      <p>当你焦虑、压力大或睡不着时，可以先从一个 3 分钟练习开始。</p>
    </div>

    <div class="exercise-page__list">
      <div v-for="item in exercises" :key="item.title" class="exercise-page__card page-card">
        <div class="exercise-page__icon">{{ item.icon }}</div>
        <div class="exercise-page__content">
          <div class="exercise-page__title">{{ item.title }}</div>
          <div class="exercise-page__meta">{{ item.duration }} · {{ item.scene }}</div>
          <ol>
            <li v-for="step in item.steps" :key="step">{{ step }}</li>
          </ol>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const exercises = [
  {
    icon: '🌬️',
    title: '4-7-8 呼吸法',
    duration: '3 分钟',
    scene: '焦虑、紧张',
    steps: ['吸气 4 秒', '屏住呼吸 7 秒', '缓慢呼气 8 秒', '重复 4 轮']
  },
  {
    icon: '🧘',
    title: '正念身体扫描',
    duration: '5 分钟',
    scene: '压力、疲惫',
    steps: ['坐稳或躺下', '从脚趾开始感受身体', '逐步移动到头部', '只观察，不评价']
  },
  {
    icon: '📝',
    title: 'CBT 思维记录',
    duration: '8 分钟',
    scene: '反复担心',
    steps: ['写下让我困扰的想法', '找出支持和反对证据', '写一个更平衡的想法', '观察情绪是否变化']
  },
  {
    icon: '🌙',
    title: '睡前放松',
    duration: '6 分钟',
    scene: '失眠、入睡困难',
    steps: ['放下手机', '放慢呼吸', '依次放松肩颈、手臂、腿部', '把注意力放回呼吸']
  }
]
</script>

<style scoped lang="less">
.exercise-page {
  padding-bottom: 16px;

  &__hero {
    margin: 12px;

    h3 {
      margin: 0 0 6px;
      color: #1e293b;
      font-size: 18px;
    }

    p {
      margin: 0;
      color: #64748b;
      font-size: 13px;
      line-height: 1.6;
    }
  }

  &__list {
    display: grid;
    gap: 12px;
    margin: 12px;
  }

  &__card {
    display: flex;
    gap: 12px;
    align-items: flex-start;
  }

  &__icon {
    width: 42px;
    height: 42px;
    border-radius: 14px;
    background: #eef6ff;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    font-size: 22px;
  }

  &__content {
    min-width: 0;
    flex: 1;

    ol {
      margin: 8px 0 0;
      padding-left: 18px;
      color: #475569;
      font-size: 13px;
      line-height: 1.7;
    }
  }

  &__title {
    color: #1e293b;
    font-size: 15px;
    font-weight: 600;
  }

  &__meta {
    margin-top: 4px;
    color: #94a3b8;
    font-size: 12px;
  }
}
</style>
