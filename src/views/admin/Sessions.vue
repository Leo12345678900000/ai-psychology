<template>
  <div class="admin-page">
    <AdminPageHeader title="会话管理" description="查看与管理用户对话会话，支持按用户与危机状态筛选" />

    <el-card shadow="never" class="admin-filter-bar">
      <el-form inline size="small">
        <el-form-item label="用户 ID">
          <el-input
            v-model="filters.userId"
            placeholder="输入用户 ID 筛选"
            clearable
            style="width: 160px"
          />
        </el-form-item>
        <el-form-item label="危机状态">
          <el-select v-model="filters.crisis" placeholder="全部" clearable style="width: 100px">
            <el-option label="有危机" value="yes" />
            <el-option label="无危机" value="no" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="refresh">查询</el-button>
          <el-button @click="resetFilters">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never" class="admin-table-panel">
      <el-table :data="filteredSessions" stripe style="width: 100%">
        <el-table-column prop="id" label="会话 ID" min-width="120" show-overflow-tooltip />
        <el-table-column prop="userId" label="用户 ID" min-width="100" show-overflow-tooltip />
        <el-table-column prop="title" label="标题" min-width="130" show-overflow-tooltip />
        <el-table-column prop="messageCount" label="消息数" width="68" align="center" />
        <el-table-column prop="mainEmotion" label="情绪" width="72" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.mainEmotion" size="small">{{ row.mainEmotion }}</el-tag>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column prop="hasCrisis" label="危机" width="58" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.hasCrisis" type="danger" size="small">是</el-tag>
            <span v-else>否</span>
          </template>
        </el-table-column>
        <el-table-column prop="lastActive" label="最后活跃" width="132" />
        <el-table-column label="操作" width="64" fixed="right" align="center">
          <template #default="{ row }">
            <el-button link type="primary" size="small" class="admin-action-btn" @click="openDetail(row.id)">
              详情
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-drawer v-model="drawerVisible" title="会话详情" size="460px" destroy-on-close>
      <ChatTimeline :messages="detailMessages" />
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import ChatTimeline from '@/components/admin/ChatTimeline.vue'
import { useChatStore } from '@/stores/chat'
import type { ChatMessage } from '@/types'

const route = useRoute()
const chatStore = useChatStore()
const drawerVisible = ref(false)
const detailMessages = ref<ChatMessage[]>([])

const filters = reactive({ userId: '', crisis: '' })

const filteredSessions = computed(() => {
  let list = [...chatStore.sessions]
  if (filters.userId) {
    list = list.filter(s => s.userId.includes(filters.userId))
  }
  if (filters.crisis === 'yes') list = list.filter(s => s.hasCrisis)
  if (filters.crisis === 'no') list = list.filter(s => !s.hasCrisis)
  return list
})

function refresh(): void {
  void chatStore.refreshSessions(filters.userId || undefined)
}

function resetFilters(): void {
  filters.userId = ''
  filters.crisis = ''
}

async function openDetail(sessionId: string): Promise<void> {
  await chatStore.openSession(sessionId)
  detailMessages.value = chatStore.getSessionMessages(sessionId)
  drawerVisible.value = true
}

onMounted(() => {
  const userId = route.query.userId
  if (typeof userId === 'string' && userId) {
    filters.userId = userId
  }
  refresh()
})
</script>
