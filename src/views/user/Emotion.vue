<template>
  <div class="emotion-page">
    <DisclaimerBanner />
    <div class="page-card emotion-page__header">
      <h3>我的情绪报告</h3>
      <p v-if="stats.keywords.length">本周关键词：{{ stats.keywords.join('、') }}</p>
      <p v-else>暂无足够数据，多聊几次后会生成报告</p>
    </div>

    <div class="page-card">
      <h4>近 7 天情绪趋势</h4>
      <TrendChart :x-data="trendX" :series="trendSeries" />
    </div>

    <div class="emotion-page__charts">
      <div class="page-card">
        <h4>情绪分布</h4>
        <PieChart :data="stats.distribution.length ? stats.distribution : defaultPie" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { getEmotionReport } from '@/api'
import type { EmotionStat } from '@/types'
import PieChart from '@/components/charts/PieChart.vue'
import TrendChart from '@/components/charts/TrendChart.vue'
import DisclaimerBanner from '@/components/user/DisclaimerBanner.vue'
import { useChatStore } from '@/stores/chat'
import { useUserStore } from '@/stores/user'

const userStore = useUserStore()
const chatStore = useChatStore()

const remoteStats = ref<{
  trend: { date: string; value: number }[]
  distribution: EmotionStat[]
  keywords: string[]
} | null>(null)

const stats = computed(() => {
  const uid = userStore.currentUser?.id || ''
  return remoteStats.value || chatStore.getEmotionStats(uid, 7)
})

const trendX = computed(() => stats.value.trend.map(t => t.date.slice(5)))
const trendSeries = computed(() => [
  { name: '情绪指数', data: stats.value.trend.map(t => t.value), color: '#6b9dfc' }
])

const defaultPie = [{ name: '暂无数据', value: 1 }]

onMounted(async () => {
  const uid = userStore.currentUser?.id
  if (!uid) return
  try {
    remoteStats.value = await getEmotionReport(uid, 7)
  } catch {
    remoteStats.value = null
  }
})
</script>

<style scoped lang="less">
.emotion-page {
  padding: 12px;

  &__header {
    margin-bottom: 12px;

    h3 {
      margin: 0 0 8px;
      font-size: 18px;
    }

    p {
      margin: 0;
      font-size: 13px;
      color: #64748b;
    }
  }

  h4 {
    margin: 0 0 8px;
    font-size: 15px;
    color: #334155;
  }

  .page-card {
    margin-bottom: 12px;
  }
}
</style>
