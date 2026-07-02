<template>
  <div class="admin-page">
    <AdminPageHeader title="危机预警中心" description="监控危机事件趋势，及时处理待办预警" />

    <el-card shadow="never" class="admin-chart-card">
      <template #header>近 7 天危机事件趋势</template>
      <TrendChart :x-data="trendX" :series="trendSeries" height="180px" />
    </el-card>

    <el-card shadow="never" class="admin-table-panel">
      <el-table :data="records" stripe style="width: 100%">
        <el-table-column prop="time" label="时间" width="140">
          <template #default="{ row }">{{ formatTime(row.time) }}</template>
        </el-table-column>
        <el-table-column prop="userId" label="用户 ID" min-width="100" show-overflow-tooltip />
        <el-table-column prop="sessionId" label="会话 ID" min-width="120" show-overflow-tooltip />
        <el-table-column prop="level" label="级别" width="72" align="center">
          <template #default="{ row }">
            <el-tag :type="levelType(row.level)">{{ levelLabel(row.level) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="content" label="触发内容" min-width="180" show-overflow-tooltip />
        <el-table-column prop="handled" label="状态" width="86" align="center">
          <template #default="{ row }">
            <el-tag :type="statusType(row)">{{ statusLabel(row) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="note" label="处理备注" min-width="120" show-overflow-tooltip />
        <el-table-column prop="handledAt" label="处理时间" width="130" show-overflow-tooltip />
        <el-table-column label="操作" width="86" fixed="right" align="center">
          <template #default="{ row }">
            <el-button link type="primary" size="small" class="admin-action-btn" @click="openProcess(row)">
              处理
            </el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-empty v-if="!records.length" description="暂无危机预警记录" />
    </el-card>

    <el-dialog v-model="processVisible" title="危机事件处理" width="420px">
      <el-form label-width="80px" size="small">
        <el-form-item label="处理状态">
          <el-select v-model="processForm.status" style="width: 100%">
            <el-option label="待处理" value="pending" />
            <el-option label="已联系" value="contacted" />
            <el-option label="已转介" value="referred" />
            <el-option label="已关闭" value="closed" />
          </el-select>
        </el-form-item>
        <el-form-item label="处理人">
          <el-input v-model="processForm.handler" placeholder="请输入处理人" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input
            v-model="processForm.note"
            type="textarea"
            :rows="3"
            placeholder="记录联系情况、转介建议或后续跟进说明"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="processVisible = false">取消</el-button>
        <el-button type="primary" @click="saveProcess">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import TrendChart from '@/components/charts/TrendChart.vue'
import { useChatStore } from '@/stores/chat'
import type { CrisisRecord } from '@/types'

const chatStore = useChatStore()
const processVisible = ref(false)
const currentRecordId = ref('')
const processForm = reactive({
  status: 'contacted' as NonNullable<CrisisRecord['status']>,
  handler: 'admin',
  note: ''
})

const records = computed(() => chatStore.crisisRecords)

const trendX = computed(() => {
  const days: string[] = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    days.push(`${d.getMonth() + 1}/${d.getDate()}`)
  }
  return days
})

const trendSeries = computed(() => {
  const counts = trendX.value.map(label => {
    return records.value.filter(r => {
      const d = new Date(r.time)
      const key = `${d.getMonth() + 1}/${d.getDate()}`
      return key === label
    }).length
  })
  return [{ name: '危机事件', data: counts, color: '#f56c6c' }]
})

function formatTime(iso: string): string {
  return iso.replace('T', ' ').slice(0, 19)
}

function levelType(level: string): 'danger' | 'warning' | 'info' {
  if (level === 'high') return 'danger'
  if (level === 'medium') return 'warning'
  return 'info'
}

function levelLabel(level: string): string {
  const map: Record<string, string> = { high: '高危', medium: '中危', low: '低危' }
  return map[level] || level
}

function statusLabel(row: unknown): string {
  const record = row as CrisisRecord
  const status = record.status || (record.handled ? 'closed' : 'pending')
  const map: Record<string, string> = {
    pending: '待处理',
    contacted: '已联系',
    referred: '已转介',
    closed: '已关闭'
  }
  return map[status] || '待处理'
}

function statusType(row: unknown): 'danger' | 'warning' | 'success' | 'info' {
  const record = row as CrisisRecord
  const status = record.status || (record.handled ? 'closed' : 'pending')
  if (status === 'pending') return 'danger'
  if (status === 'contacted') return 'warning'
  if (status === 'referred') return 'info'
  return 'success'
}

function openProcess(row: unknown): void {
  const record = row as CrisisRecord
  currentRecordId.value = record.id
  processForm.status = record.status || (record.handled ? 'closed' : 'contacted')
  processForm.handler = record.handler || 'admin'
  processForm.note = record.note || ''
  processVisible.value = true
}

async function saveProcess(): Promise<void> {
  if (!currentRecordId.value) return
  const handled = processForm.status !== 'pending'
  await chatStore.updateCrisisRecord(currentRecordId.value, {
    status: processForm.status,
    handler: processForm.handler,
    note: processForm.note,
    handled,
    handledAt: handled ? new Date().toISOString().replace('T', ' ').slice(0, 19) : undefined
  })
  processVisible.value = false
  ElMessage.success('处理记录已保存')
}

onMounted(() => {
  void chatStore.refreshCrisisRecords()
})
</script>

<style scoped lang="less">
.admin-chart-card {
  margin-bottom: 10px;
}
</style>
