<template>
  <div class="sessions-page">
    <van-nav-bar title="会话记录" left-arrow @click-left="$router.back()">
      <template #right>
        <van-icon name="plus" @click="createAndGo" />
      </template>
    </van-nav-bar>

    <van-swipe-cell v-for="s in sessions" :key="s.id">
      <van-cell
        :title="s.title"
        :label="`${s.lastActive} · ${s.messageCount} 条消息`"
        is-link
        @click="openSession(s.id)"
      >
        <template #value>
          <van-tag v-if="s.hasCrisis" type="danger">危机</van-tag>
          <van-tag v-else-if="s.mainEmotion" plain type="primary">{{ s.mainEmotion }}</van-tag>
        </template>
      </van-cell>
      <template #right>
        <van-button square type="danger" text="删除" @click="remove(s.id)" />
      </template>
    </van-swipe-cell>

    <van-empty v-if="!sessions.length" description="暂无会话，去开始对话吧" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showConfirmDialog, showToast } from 'vant'
import { useChatStore } from '@/stores/chat'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const userStore = useUserStore()
const chatStore = useChatStore()

const sessions = computed(() => {
  const uid = userStore.currentUser?.id || ''
  return chatStore.getUserSessions(uid)
})

async function openSession(id: string): Promise<void> {
  await chatStore.openSession(id)
  router.push({ path: '/user/chat', query: { sessionId: id } })
}

function createAndGo(): void {
  const uid = userStore.currentUser?.id
  if (!uid) return
  const id = chatStore.createSession(uid)
  openSession(id)
}

async function remove(id: string): Promise<void> {
  await showConfirmDialog({ title: '确认删除该会话？' })
  await chatStore.deleteSession(id)
  showToast('已删除')
}

onMounted(() => {
  void chatStore.refreshSessions(userStore.currentUser?.id)
})
</script>

<style scoped lang="less">
.sessions-page {
  min-height: 100vh;
  background: #f7f9fc;
}
</style>
