<template>
  <div class="profile-page">
    <div class="profile-page__header page-card">
      <div class="profile-page__avatar">{{ avatarText }}</div>
      <div>
        <h3>{{ userStore.currentUser?.nickname }}</h3>
        <p>@{{ userStore.currentUser?.username }}</p>
      </div>
    </div>

    <van-cell-group inset class="profile-page__stats">
      <van-cell title="对话次数" :value="`${sessionCount} 次`" />
      <van-cell title="注册时间" :value="registerTime" />
    </van-cell-group>

    <van-cell-group inset>
      <van-cell title="会话记录" is-link to="/user/sessions" />
      <van-cell title="情绪日记" is-link to="/user/diary" />
      <van-cell title="心理练习中心" is-link to="/user/exercises" />
      <van-cell title="求助资源" is-link @click="showHelp = true" />
      <van-cell title="免责声明" is-link @click="showDisclaimer = true" />
    </van-cell-group>

    <div class="profile-page__logout">
      <van-button block round plain type="danger" @click="logout">退出登录</van-button>
    </div>

    <van-dialog v-model:show="showHelp" title="求助资源" confirm-button-text="知道了">
      <div class="profile-page__dialog">
        <p>全国心理援助热线：12356</p>
        <p>急救电话：120</p>
        <p>如遇紧急情况，请立即寻求专业帮助。</p>
      </div>
    </van-dialog>

    <van-dialog v-model:show="showDisclaimer" title="免责声明" confirm-button-text="知道了">
      <div class="profile-page__dialog">
        <p>本服务由 AI 提供情感支持与陪伴，不能替代专业心理咨询或医疗诊断。</p>
        <p>若您有自伤、自杀念头或严重心理困扰，请立即联系专业人士。</p>
      </div>
    </van-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { showConfirmDialog } from 'vant'
import { useChatStore } from '@/stores/chat'
import { useUserStore } from '@/stores/user'
import { formatTime } from '@/utils/storage'

const router = useRouter()
const userStore = useUserStore()
const chatStore = useChatStore()

const showHelp = ref(false)
const showDisclaimer = ref(false)

const avatarText = computed(() => userStore.currentUser?.nickname?.slice(0, 1) || '我')
const sessionCount = computed(() => {
  const uid = userStore.currentUser?.id || ''
  return chatStore.getUserSessions(uid).length
})
const registerTime = computed(() => {
  const t = userStore.currentUser?.createdAt
  return t ? formatTime(new Date(t)) : '-'
})

async function logout(): Promise<void> {
  await showConfirmDialog({ title: '确认退出登录？' })
  userStore.logout()
  router.replace('/user/welcome')
}
</script>

<style scoped lang="less">
.profile-page {
  padding: 12px;

  &__header {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-bottom: 12px;

    h3 {
      margin: 0 0 4px;
      font-size: 18px;
    }

    p {
      margin: 0;
      font-size: 13px;
      color: #94a3b8;
    }
  }

  &__avatar {
    width: 56px;
    height: 56px;
    border-radius: 50%;
    background: linear-gradient(135deg, #6b9dfc, #7ec8b8);
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 22px;
    font-weight: 600;
  }

  &__stats {
    margin-bottom: 12px;
  }

  &__logout {
    margin: 24px 16px;
  }

  &__dialog {
    padding: 8px 16px 16px;
    font-size: 14px;
    line-height: 1.8;
    color: #64748b;
  }
}
</style>
