<template>
  <div class="login-page">
    <DisclaimerBanner />
    <div class="login-page__header">
      <h2>{{ isRegister ? '注册账号' : '欢迎回来' }}</h2>
      <p>登录后即可开始 AI 心理对话</p>
    </div>

    <van-form @submit="onSubmit">
      <van-cell-group inset>
        <van-field
          v-model="username"
          name="username"
          label="用户名"
          placeholder="请输入用户名"
          :rules="[{ required: true, message: '请输入用户名' }]"
        />
        <van-field
          v-if="isRegister"
          v-model="nickname"
          name="nickname"
          label="昵称"
          placeholder="请输入昵称"
          :rules="[{ required: true, message: '请输入昵称' }]"
        />
        <van-field
          v-model="password"
          type="password"
          name="password"
          label="密码"
          placeholder="请输入密码"
          :rules="[{ required: true, message: '请输入密码' }]"
        />
      </van-cell-group>

      <div class="login-page__btn">
        <van-button round block type="primary" native-type="submit">
          {{ isRegister ? '注册' : '登录' }}
        </van-button>
      </div>
    </van-form>

    <div class="login-page__switch">
      <span @click="isRegister = !isRegister">
        {{ isRegister ? '已有账号？去登录' : '没有账号？去注册' }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { showToast } from 'vant'
import DisclaimerBanner from '@/components/user/DisclaimerBanner.vue'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const isRegister = ref(false)
const username = ref('')
const password = ref('')
const nickname = ref('')

async function onSubmit(): Promise<void> {
  const result = await (isRegister.value
    ? userStore.register(username.value, password.value, nickname.value)
    : userStore.login(username.value, password.value))

  if (!result.ok) {
    showToast(result.message || '操作失败')
    return
  }

  showToast(isRegister.value ? '注册成功' : '登录成功')
  const redirect = (route.query.redirect as string) || '/user/home'
  router.replace(redirect)
}
</script>

<style scoped lang="less">
.login-page {
  min-height: 100vh;
  padding-bottom: 24px;

  &__header {
    padding: 32px 24px 16px;

    h2 {
      margin: 0 0 8px;
      font-size: 24px;
      color: #1e293b;
    }

    p {
      margin: 0;
      color: #64748b;
      font-size: 14px;
    }
  }

  &__btn {
    margin: 24px 16px;
  }

  &__switch {
    text-align: center;
    color: #6b9dfc;
    font-size: 14px;

    span {
      cursor: pointer;
    }
  }
}
</style>
