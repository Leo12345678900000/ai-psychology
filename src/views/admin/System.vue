<template>
  <div class="admin-page">
    <AdminPageHeader title="系统监控" description="检测后端服务状态与 Agent 工具可用性">
      <template #extra>
        <el-button type="primary" :loading="checking" @click="check">立即检测</el-button>
      </template>
    </AdminPageHeader>

    <el-row :gutter="12" class="admin-grid system-monitor-grid">
      <el-col :span="24">
        <el-card shadow="never" class="monitor-card">
          <template #header>服务状态</template>
          <el-descriptions :column="1" border>
            <el-descriptions-item label="后端状态">
              <el-tag :type="healthOk ? 'success' : 'danger'">{{ healthText }}</el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="响应耗时">{{ latency }} ms</el-descriptions-item>
            <el-descriptions-item label="API 地址">{{ apiBase }}</el-descriptions-item>
          </el-descriptions>
        </el-card>
      </el-col>
      <el-col :span="24">
        <el-card shadow="never" class="monitor-card">
          <template #header>系统健康度</template>
          <GaugeChart :value="healthScore" height="140px" />
        </el-card>
      </el-col>
      <el-col :span="24">
        <el-card shadow="never" class="monitor-card">
          <template #header>快捷链接</template>
          <div class="monitor-links">
            <el-link :href="docsUrl" target="_blank" type="primary">打开 Swagger API 文档</el-link>
            <el-link href="https://github.com/congde/emotional_chat" target="_blank" type="primary">
              emotional_chat 后端仓库
            </el-link>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="never" class="admin-table-panel">
      <template #header>Agent 可用工具</template>
      <el-table :data="tools" stripe v-loading="loadingTools" style="width: 100%">
        <el-table-column prop="name" label="工具名称" width="140" />
        <el-table-column prop="description" label="描述" min-width="220" show-overflow-tooltip />
      </el-table>
    </el-card>

    <el-card v-if="systemInfo" shadow="never" class="admin-table-panel">
      <template #header>系统信息</template>
      <pre class="system-info">{{ JSON.stringify(systemInfo, null, 2) }}</pre>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { checkHealth, getAgentTools, getSystemInfo } from '@/api'
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import GaugeChart from '@/components/charts/GaugeChart.vue'
import type { AgentTool } from '@/types'
import { baseURL } from '@/utils/request'

const healthOk = ref(false)
const healthText = ref('未知')
const healthScore = ref(0)
const latency = ref(0)
const checking = ref(false)
const loadingTools = ref(false)
const tools = ref<AgentTool[]>([])
const systemInfo = ref<Record<string, unknown> | null>(null)

const apiBase = baseURL
const docsUrl = import.meta.env.DEV
  ? 'http://localhost:8000/docs'
  : `${window.location.origin.replace(/:\d+$/, ':8000')}/docs`

async function check(): Promise<void> {
  checking.value = true
  const start = Date.now()
  try {
    const health = await checkHealth()
    latency.value = Date.now() - start
    healthOk.value = health.status === 'ok' || health.status === 'healthy' || !!health.status
    healthText.value = healthOk.value ? '在线' : '异常'
    healthScore.value = healthOk.value ? Math.max(60, 100 - latency.value / 10) : 20
  } catch {
    latency.value = Date.now() - start
    healthOk.value = false
    healthText.value = '离线'
    healthScore.value = 10
  } finally {
    checking.value = false
  }
}

async function loadTools(): Promise<void> {
  loadingTools.value = true
  try {
    const res = await getAgentTools()
    if (Array.isArray(res)) {
      tools.value = res
    } else if (res && typeof res === 'object') {
      tools.value = (res as { tools?: AgentTool[] }).tools || []
    }
  } catch {
    tools.value = [{ name: '-', description: '无法获取工具列表，请确认后端已启动' }]
  } finally {
    loadingTools.value = false
  }
}

onMounted(async () => {
  await check()
  await loadTools()
  try {
    systemInfo.value = await getSystemInfo()
  } catch {
    systemInfo.value = null
  }
})
</script>

<style scoped lang="less">
.monitor-card {
  height: 100%;
}

.system-monitor-grid {
  :deep(.el-card__body) {
    min-height: 4rem;
  }
}

.monitor-links {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 1rem;
  padding: 0.2rem 0;

  :deep(.el-link) {
    font-size: 0.76rem;
  }
}

.system-info {
  background: #1e293b;
  color: #e2e8f0;
  padding: 12px;
  border-radius: 8px;
  overflow-x: auto;
  font-size: 11px;
  margin: 0;
}
</style>
