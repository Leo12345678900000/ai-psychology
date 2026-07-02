<template>
  <div class="welcome-page">
    <div class="welcome-page__hero">
      <div class="welcome-page__logo">🌿</div>
      <h1>心语</h1>
      <p>AI 心理助手，随时陪伴</p>
    </div>

    <div class="welcome-page__illus">💬</div>

    <div class="welcome-page__actions">
      <van-button type="primary" block round size="large" @click="goStart">开始使用</van-button>
      <van-button plain block round @click="$router.push('/admin/login')">管理后台入口</van-button>
    </div>

    <van-checkbox v-model="agreed" shape="square" class="welcome-page__check">
      我已阅读并同意免责声明：本服务不能替代专业医疗诊断
    </van-checkbox>

    <p class="welcome-page__tip">⚠ 如遇危机请拨打 12356 / 120</p>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { showToast } from 'vant'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const userStore = useUserStore()
const agreed = ref(userStore.disclaimerAccepted)

function goStart(): void {
  if (!agreed.value) {
    showToast('请先同意免责声明')
    return
  }
  userStore.acceptDisclaimer()
  if (userStore.isLoggedIn) {
    router.push('/user/home')
  } else {
    router.push('/user/login')
  }
}
</script>

<style scoped lang="less">
.welcome-page {
  min-height: 100vh;
  padding: 48px 24px 24px;
  background:
    radial-gradient(circle at 20% 10%, rgba(126, 200, 184, 0.25), transparent 40%),
    radial-gradient(circle at 80% 0%, rgba(107, 157, 252, 0.2), transparent 35%),
    linear-gradient(180deg, #eef4ff 0%, #f7f9fc 60%);
  text-align: center;

  &__hero {
    h1 {
      margin: 12px 0 8px;
      font-size: 34px;
      color: var(--user-text);
      letter-spacing: 2px;
    }

    p {
      margin: 0;
      color: #64748b;
      font-size: 15px;
    }
  }

  &__logo {
    font-size: 56px;
  }

  &__illus {
    font-size: 80px;
    margin: 40px 0;
    opacity: 0.9;
  }

  &__actions {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-bottom: 24px;
  }

  &__check {
    text-align: left;
    font-size: 12px;
    color: #64748b;
    justify-content: flex-start;
    margin-bottom: 16px;
  }

  &__tip {
    font-size: 12px;
    color: #94a3b8;
  }
}
</style>
