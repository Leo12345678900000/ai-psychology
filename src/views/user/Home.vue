<template>
  <div class="home-page">
    <DisclaimerBanner />
    <div class="home-page__greet page-card">
      <h2>你好，{{ userStore.currentUser?.nickname }} 👋</h2>
      <p>今天感觉怎么样？</p>
    </div>

    <div class="home-page__grid">
      <div v-for="item in shortcuts" :key="item.path" class="home-page__item page-card" @click="$router.push(item.path)">
        <span class="home-page__icon">{{ item.icon }}</span>
        <span>{{ item.label }}</span>
      </div>
    </div>

    <div v-if="recentSessions.length" class="home-page__recent page-card">
      <div class="home-page__recent-title">最近对话</div>
      <div
        v-for="s in recentSessions"
        :key="s.id"
        class="home-page__recent-item"
        @click="openSession(s.id)"
      >
        <div class="title">{{ s.title }}</div>
        <div class="meta">{{ s.lastActive }} · {{ s.messageCount }} 条</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import DisclaimerBanner from '@/components/user/DisclaimerBanner.vue'
import { useChatStore } from '@/stores/chat'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const userStore = useUserStore()
const chatStore = useChatStore()

const shortcuts = [
  { icon: '💬', label: '开始对话', path: '/user/chat' },
  { icon: '📋', label: '历史记录', path: '/user/sessions' },
  { icon: '📊', label: '情绪报告', path: '/user/emotion' },
  { icon: '📝', label: '情绪日记', path: '/user/diary' },
  { icon: '🧘', label: '心理练习', path: '/user/exercises' },
  { icon: '👤', label: '个人中心', path: '/user/profile' }
]

const recentSessions = computed(() => {
  const uid = userStore.currentUser?.id || ''
  return chatStore.getUserSessions(uid).slice(0, 3)
})

async function openSession(id: string): Promise<void> {
  await chatStore.openSession(id)
  router.push('/user/chat')
}

onMounted(() => {
  void chatStore.refreshSessions(userStore.currentUser?.id)
})
</script>

<style scoped lang="less">
.home-page {
  padding: 12px;

  &__greet {
    margin-bottom: 12px;

    h2 {
      margin: 0 0 4px;
      font-size: 20px;
      color: #1e293b;
    }

    p {
      margin: 0;
      color: #64748b;
      font-size: 14px;
    }
  }

  &__grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    margin-bottom: 12px;
  }

  &__item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    padding: 20px 12px;
    font-size: 14px;
    color: #334155;
    cursor: pointer;
    transition: transform 0.2s ease, box-shadow 0.2s ease;

    &:active {
      transform: translateY(1px);
    }
  }

  &__icon {
    font-size: 28px;
  }

  &__recent-title {
    font-size: 15px;
    font-weight: 600;
    margin-bottom: 12px;
    color: #1e293b;
  }

  &__recent-item {
    padding: 10px 0;
    border-bottom: 1px solid #f1f5f9;
    cursor: pointer;

    &:last-child {
      border-bottom: none;
    }

    .title {
      font-size: 14px;
      color: #334155;
    }

    .meta {
      font-size: 12px;
      color: #94a3b8;
      margin-top: 4px;
    }
  }
}
</style>
