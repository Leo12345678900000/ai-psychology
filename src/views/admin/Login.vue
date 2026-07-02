<template>
  <div class="admin-login-page ignore-vw">
    <section class="admin-login-page__brand">
      <h1 class="admin-login-page__brand-title">心语 AI 心理助手</h1>
      <p class="admin-login-page__brand-subtitle">
        面向心理咨询场景的管理后台，支持会话监控、危机预警、知识库检索与系统运维。
      </p>
      <div class="admin-login-page__features">
        <div class="admin-login-page__feature">✓ 实时会话与危机事件监控</div>
        <div class="admin-login-page__feature">✓ RAG 知识库状态与检索测试</div>
        <div class="admin-login-page__feature">✓ 用户风险等级与数据可视化</div>
      </div>
    </section>

    <section class="admin-login-page__form-wrap">
      <div class="admin-login-page__card">
        <h2 class="admin-login-page__title">管理员登录</h2>
        <p class="admin-login-page__tip">默认账号 admin / admin123</p>

        <el-form :model="form" label-position="top" size="default" @submit.prevent="onSubmit">
          <el-form-item label="账号">
            <el-input v-model="form.username" placeholder="请输入管理员账号" />
          </el-form-item>
          <el-form-item label="密码">
            <el-input
              v-model="form.password"
              type="password"
              placeholder="请输入密码"
              show-password
            />
          </el-form-item>
          <el-button type="primary" native-type="submit" style="width: 100%">登录</el-button>
        </el-form>

        <div class="admin-login-page__footer">
          <el-button text @click="$router.push('/user/welcome')">返回用户端</el-button>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { reactive } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useAdminStore } from '@/stores/admin'

const router = useRouter()
const route = useRoute()
const adminStore = useAdminStore()

const form = reactive({ username: 'admin', password: 'admin123' })

function onSubmit(): void {
  const result = adminStore.login(form.username, form.password)
  if (!result.ok) {
    ElMessage.error(result.message)
    return
  }
  ElMessage.success('登录成功')
  const redirect = (route.query.redirect as string) || '/admin/dashboard'
  router.replace(redirect)
}
</script>
