<template>
  <div class="admin-page">
    <AdminPageHeader title="数据概览" description="查看平台会话、危机预警与系统运行状态" />

    <el-row :gutter="12" class="admin-grid">
      <el-col :span="12">
        <StatCard label="今日会话" :value="stats.todaySessions" :icon="ChatDotSquare" color="#409eff" />
      </el-col>
      <el-col :span="12">
        <StatCard label="活跃用户" :value="stats.activeUsers" :icon="User" color="#67c23a" />
      </el-col>
      <el-col :span="12">
        <StatCard label="危机预警" :value="stats.crisisCount" :icon="Warning" color="#f56c6c" />
      </el-col>
      <el-col :span="12">
        <StatCard label="系统状态" :value="healthText" :icon="Monitor" color="#909399" />
      </el-col>
    </el-row>

    <el-row :gutter="12" class="admin-grid">
      <el-col :span="12">
        <el-card shadow="never" class="admin-chart-card">
          <template #header>近 7 日会话趋势</template>
          <TrendChart
            :x-data="stats.dailyTrend.map(d => d.date)"
            :series="[{ name: '会话数', data: stats.dailyTrend.map(d => d.count), color: '#409eff' }]"
            height="180px"
          />
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card shadow="never" class="admin-chart-card">
          <template #header>情绪类型分布</template>
          <BarChart :x-data="emotionX" :y-data="emotionY" color="#67c23a" height="180px" />
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="12" class="admin-grid">
      <el-col :span="12">
        <el-card shadow="never" class="admin-chart-card">
          <template #header>RAG 知识库状态</template>
          <PieChart :data="ragPie" title="" height="180px" />
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card shadow="never" class="admin-chart-card">
          <template #header>系统健康度</template>
          <GaugeChart :value="healthScore" height="180px" />
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="never" class="admin-table-panel">
      <template #header>最近危机预警</template>
      <el-table :data="recentCrisis" stripe style="width: 100%">
        <el-table-column prop="time" label="时间" width="140" />
        <el-table-column prop="userId" label="用户 ID" min-width="110" show-overflow-tooltip />
        <el-table-column prop="level" label="级别" width="70">
          <template #default="{ row }">
            <el-tag :type="levelType(row.level)">{{ row.level }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="content" label="触发内容" min-width="180" show-overflow-tooltip />
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ChatDotSquare, Monitor, User, Warning } from '@element-plus/icons-vue'
import { checkHealth, getRagStatus } from '@/api'
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import BarChart from '@/components/charts/BarChart.vue'
import GaugeChart from '@/components/charts/GaugeChart.vue'
import PieChart from '@/components/charts/PieChart.vue'
import TrendChart from '@/components/charts/TrendChart.vue'
import StatCard from '@/components/admin/StatCard.vue'
import { useChatStore } from '@/stores/chat'

const chatStore = useChatStore()
const healthText = ref('检测中')
const healthScore = ref(0)
const ragDocCount = ref(0)
const ragVectorCount = ref(0)

const stats = computed(() => chatStore.getSessionStats())

const emotionX = computed(() => {
  const map: Record<string, number> = {}
  chatStore.sessions.forEach(s => {
    if (s.mainEmotion) map[s.mainEmotion] = (map[s.mainEmotion] || 0) + 1
  })
  return Object.keys(map).length ? Object.keys(map) : ['暂无']
})

const emotionY = computed(() => {
  const map: Record<string, number> = {}
  chatStore.sessions.forEach(s => {
    if (s.mainEmotion) map[s.mainEmotion] = (map[s.mainEmotion] || 0) + 1
  })
  const vals = Object.values(map)
  return vals.length ? vals : [0]
})

const ragPie = computed(() => [
  { name: '文档', value: ragDocCount.value || 1 },
  { name: '向量', value: ragVectorCount.value || 1 }
])

const recentCrisis = computed(() =>
  chatStore.crisisRecords.slice(0, 5).map(r => ({
    ...r,
    time: r.time.replace('T', ' ').slice(0, 19)
  }))
)

function levelType(level: string): 'danger' | 'warning' | 'info' {
  if (level === 'high') return 'danger'
  if (level === 'medium') return 'warning'
  return 'info'
}

onMounted(async () => {
  chatStore.refreshSessions()
  try {
    const health = await checkHealth()
    healthText.value = health.status === 'ok' || health.status === 'healthy' ? '正常' : '异常'
    healthScore.value = healthText.value === '正常' ? 95 : 40
  } catch {
    healthText.value = '离线'
    healthScore.value = 20
  }

  try {
    const rag = await getRagStatus()
    ragDocCount.value = Number(rag.document_count || 0)
    ragVectorCount.value = Number(rag.vector_count || 0)
  } catch {
    ragDocCount.value = 0
    ragVectorCount.value = 0
  }
})
</script>

<style scoped lang="less">
.admin-chart-card {
  height: 100%;
}
</style>
