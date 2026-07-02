<template>
  <div class="admin-page">
    <AdminPageHeader title="用户管理" description="查看注册用户信息与风险等级" />

    <el-card shadow="never" class="admin-table-panel">
      <el-table :data="userRows" stripe style="width: 100%">
        <el-table-column prop="id" label="用户 ID" min-width="120" show-overflow-tooltip />
        <el-table-column prop="nickname" label="昵称" width="96" show-overflow-tooltip />
        <el-table-column prop="username" label="用户名" width="104" show-overflow-tooltip />
        <el-table-column prop="sessionCount" label="会话数" width="68" align="center" />
        <el-table-column prop="lastActive" label="最近活跃" width="132" />
        <el-table-column prop="riskLevel" label="风险" width="64" align="center">
          <template #default="{ row }">
            <el-tag :type="riskType(row.riskLevel)">{{ row.riskLevel }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="70" fixed="right" align="center">
          <template #default="{ row }">
            <el-button link type="primary" size="small" class="admin-action-btn" @click="viewSessions(row.id)">
              会话
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import { useChatStore } from '@/stores/chat'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const userStore = useUserStore()
const chatStore = useChatStore()

const userRows = computed(() => {
  return userStore.getAllUsers().map(u => {
    const sessions = chatStore.getUserSessions(u.id)
    const crisis = chatStore.crisisRecords.filter(c => c.userId === u.id)
    const lastActive = sessions[0]?.lastActive || '-'
    let riskLevel = '低'
    if (crisis.some(c => c.level === 'high')) riskLevel = '高'
    else if (crisis.length) riskLevel = '中'

    return {
      id: u.id,
      nickname: u.nickname,
      username: u.username,
      sessionCount: sessions.length,
      lastActive,
      riskLevel
    }
  })
})

function riskType(level: string): 'danger' | 'warning' | 'success' {
  if (level === '高') return 'danger'
  if (level === '中') return 'warning'
  return 'success'
}

function viewSessions(userId: string): void {
  router.push({ path: '/admin/sessions', query: { userId } })
}

onMounted(() => {
  void userStore.refreshUsers()
  void chatStore.refreshCrisisRecords()
})
</script>
