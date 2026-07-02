<template>
  <div class="admin-shell ignore-vw">
    <aside class="admin-shell__sidebar">
      <div class="admin-shell__logo">
        <span class="admin-shell__logo-mark">心语</span>
        <span class="admin-shell__logo-sub">管理后台</span>
      </div>

      <nav class="admin-shell__nav">
        <router-link
          v-for="item in menuItems"
          :key="item.path"
          :to="item.path"
          class="admin-shell__nav-item"
          :class="{ 'is-active': activeMenu === item.path }"
          :title="item.title"
        >
          <el-icon class="admin-shell__nav-icon"><component :is="item.icon" /></el-icon>
          <span class="admin-shell__nav-text">{{ item.title }}</span>
        </router-link>
      </nav>

      <div class="admin-shell__sidebar-footer">
        <button type="button" class="admin-shell__footer-btn" @click="$router.push('/user/welcome')">
          <el-icon><HomeFilled /></el-icon>
          <span>返回用户端</span>
        </button>
      </div>
    </aside>

    <div class="admin-shell__content">
      <header class="admin-shell__header">
        <div class="admin-shell__header-left">
          <span class="admin-shell__header-title">{{ pageTitle }}</span>
          <el-breadcrumb separator="/">
            <el-breadcrumb-item :to="{ path: '/admin/dashboard' }">首页</el-breadcrumb-item>
            <el-breadcrumb-item>{{ pageTitle }}</el-breadcrumb-item>
          </el-breadcrumb>
        </div>
        <div class="admin-shell__header-right">
          <el-badge :value="crisisCount" :hidden="!crisisCount" :max="99">
            <button type="button" class="admin-shell__icon-btn" @click="$router.push('/admin/crisis')">
              <el-icon :size="14"><Bell /></el-icon>
            </button>
          </el-badge>
          <el-dropdown trigger="click">
            <span class="admin-shell__user">
              <el-avatar :size="22" class="admin-shell__avatar">{{ adminInitial }}</el-avatar>
              <span class="admin-shell__username">{{ adminStore.adminInfo?.nickname }}</span>
              <el-icon><ArrowDown /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item @click="handleLogout">退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </header>

      <main class="admin-shell__main">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, type Component } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ArrowDown,
  Bell,
  ChatDotSquare,
  CircleCheck,
  DataAnalysis,
  HomeFilled,
  Monitor,
  Reading,
  User,
  Warning
} from '@element-plus/icons-vue'
import { useAdminStore } from '@/stores/admin'
import { useChatStore } from '@/stores/chat'

const route = useRoute()
const router = useRouter()
const adminStore = useAdminStore()
const chatStore = useChatStore()

const menuItems: { path: string; title: string; icon: Component }[] = [
  { path: '/admin/dashboard', title: '数据概览', icon: DataAnalysis },
  { path: '/admin/sessions', title: '会话管理', icon: ChatDotSquare },
  { path: '/admin/rag', title: '知识库', icon: Reading },
  { path: '/admin/crisis', title: '危机预警', icon: Warning },
  { path: '/admin/users', title: '用户管理', icon: User },
  { path: '/admin/quality', title: 'AI 质检', icon: CircleCheck },
  { path: '/admin/system', title: '系统监控', icon: Monitor }
]

const activeMenu = computed(() => route.path)
const pageTitle = computed(() => (route.meta.title as string) || '')
const crisisCount = computed(
  () => chatStore.crisisRecords.filter(r => !r.handled).length
)
const adminInitial = computed(
  () => adminStore.adminInfo?.nickname?.slice(0, 1) || '管'
)

function handleLogout(): void {
  adminStore.logout()
  router.push('/admin/login')
}
</script>
