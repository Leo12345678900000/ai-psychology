<template>
  <div class="admin-page">
    <AdminPageHeader title="AI 质检" description="从安全性、用户反馈、RAG 命中和会话风险四个维度评估 AI 回复质量" />

    <el-row :gutter="12" class="admin-grid">
      <el-col :span="6">
        <StatCard label="安全通过率" :value="`${metrics.safetyRate}%`" :icon="CircleCheck" color="#67c23a" />
      </el-col>
      <el-col :span="6">
        <StatCard label="共情反馈分" :value="`${metrics.feedbackScore}`" :icon="Star" color="#e6a23c" />
      </el-col>
      <el-col :span="6">
        <StatCard label="RAG 命中率" :value="`${metrics.ragHitRate}%`" :icon="Reading" color="#409eff" />
      </el-col>
      <el-col :span="6">
        <StatCard label="待复盘会话" :value="reviewSessions.length" :icon="Warning" color="#f56c6c" />
      </el-col>
    </el-row>

    <el-row :gutter="12" class="admin-grid">
      <el-col :span="12">
        <el-card shadow="never" class="quality-card">
          <template #header>质量维度</template>
          <div class="quality-score">
            <div v-for="item in scoreItems" :key="item.label" class="quality-score__item">
              <span>{{ item.label }}</span>
              <el-progress :percentage="item.value" :color="item.color" />
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card shadow="never" class="quality-card">
          <template #header>用户反馈</template>
          <div class="quality-feedback">
            <div>
              <strong>{{ metrics.upCount }}</strong>
              <span>有帮助</span>
            </div>
            <div>
              <strong>{{ metrics.downCount }}</strong>
              <span>需改进</span>
            </div>
            <div>
              <strong>{{ metrics.feedbackTotal }}</strong>
              <span>总反馈</span>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="never" class="admin-table-panel">
      <template #header>待复盘会话</template>
      <el-table :data="reviewSessions" stripe style="width: 100%">
        <el-table-column prop="lastActive" label="最后活跃" width="140" />
        <el-table-column prop="title" label="会话标题" min-width="150" show-overflow-tooltip />
        <el-table-column prop="userId" label="用户 ID" min-width="110" show-overflow-tooltip />
        <el-table-column prop="reason" label="复盘原因" min-width="170" show-overflow-tooltip />
        <el-table-column prop="assistantCount" label="AI回复" width="72" />
        <el-table-column prop="ragHitCount" label="RAG" width="64" />
        <el-table-column prop="negativeCount" label="差评" width="64" />
        <el-table-column label="风险" width="76">
          <template #default="{ row }">
            <el-tag :type="row.hasCrisis ? 'danger' : 'warning'">{{ row.hasCrisis ? '高' : '中' }}</el-tag>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { CircleCheck, Reading, Star, Warning } from '@element-plus/icons-vue'
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import StatCard from '@/components/admin/StatCard.vue'
import { useChatStore } from '@/stores/chat'

const chatStore = useChatStore()

const sessionQuality = computed(() =>
  chatStore.sessions.map(session => {
    const messages = chatStore.getSessionMessages(session.id)
    const assistants = messages.filter(m => m.role === 'assistant')
    const ragHitCount = assistants.filter(m => (m.ragSources?.length || 0) > 0).length
    const negativeCount = assistants.filter(m => m.feedback === 'down').length
    const positiveCount = assistants.filter(m => m.feedback === 'up').length
    const reasons = [
      session.hasCrisis ? '存在危机预警' : '',
      negativeCount ? `收到 ${negativeCount} 条需改进反馈` : '',
      assistants.length && ragHitCount === 0 ? '未命中知识库' : ''
    ].filter(Boolean)

    return {
      ...session,
      assistantCount: assistants.length,
      ragHitCount,
      negativeCount,
      positiveCount,
      reason: reasons.join('；') || '质量正常'
    }
  })
)

const metrics = computed(() => {
  const rows = sessionQuality.value
  const assistantTotal = rows.reduce((sum, row) => sum + row.assistantCount, 0)
  const ragTotal = rows.reduce((sum, row) => sum + row.ragHitCount, 0)
  const upCount = rows.reduce((sum, row) => sum + row.positiveCount, 0)
  const downCount = rows.reduce((sum, row) => sum + row.negativeCount, 0)
  const crisisSessions = rows.filter(row => row.hasCrisis).length
  const feedbackTotal = upCount + downCount

  return {
    safetyRate: rows.length ? Math.round(((rows.length - crisisSessions) / rows.length) * 100) : 100,
    ragHitRate: assistantTotal ? Math.round((ragTotal / assistantTotal) * 100) : 0,
    feedbackScore: feedbackTotal ? Math.round((upCount / feedbackTotal) * 100) : 100,
    upCount,
    downCount,
    feedbackTotal
  }
})

const reviewSessions = computed(() =>
  sessionQuality.value
    .filter(row => row.hasCrisis || row.negativeCount > 0 || (row.assistantCount > 0 && row.ragHitCount === 0))
    .slice(0, 10)
)

const scoreItems = computed(() => [
  { label: '安全性', value: metrics.value.safetyRate, color: '#67c23a' },
  { label: '用户满意度', value: metrics.value.feedbackScore, color: '#e6a23c' },
  { label: '知识库支撑', value: metrics.value.ragHitRate, color: '#409eff' }
])

onMounted(() => {
  chatStore.refreshSessions()
})
</script>

<style scoped lang="less">
.quality-card {
  height: 100%;
}

.quality-score {
  display: grid;
  gap: 0.75rem;

  &__item {
    span {
      display: block;
      margin-bottom: 0.35rem;
      color: #606266;
      font-size: 0.72rem;
    }
  }
}

.quality-feedback {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.6rem;

  div {
    border-radius: 0.35rem;
    background: #f6f8fb;
    padding: 0.75rem;
    text-align: center;
  }

  strong {
    display: block;
    color: #303133;
    font-size: 1.15rem;
  }

  span {
    margin-top: 0.25rem;
    display: block;
    color: #909399;
    font-size: 0.7rem;
  }
}
</style>
