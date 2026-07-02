<template>
  <div ref="chartRef" class="chart-box" :style="{ height }" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as echarts from 'echarts/core'
import { PieChart, type PieSeriesOption } from 'echarts/charts'
import {
  LegendComponent,
  TooltipComponent,
  type LegendComponentOption,
  type TooltipComponentOption
} from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import type { EmotionStat } from '@/types'

echarts.use([PieChart, TooltipComponent, LegendComponent, CanvasRenderer])

type ECOption = echarts.ComposeOption<
  PieSeriesOption | TooltipComponentOption | LegendComponentOption
>

const props = withDefaults(
  defineProps<{ data: EmotionStat[]; height?: string; title?: string }>(),
  { height: '260px', title: '' }
)

const chartRef = ref<HTMLDivElement>()
let chart: echarts.ECharts | null = null

const colors = ['#6b9dfc', '#7ec8b8', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#22c55e']

function render(): void {
  if (!chartRef.value) return
  if (!chart) chart = echarts.init(chartRef.value)

  const option: ECOption = {
    title: props.title ? { text: props.title, left: 'center', top: 0, textStyle: { fontSize: 14 } } : undefined,
    tooltip: { trigger: 'item' },
    legend: { bottom: 0 },
    color: colors,
    series: [
      {
        type: 'pie',
        radius: ['40%', '65%'],
        center: ['50%', '45%'],
        data: props.data.map(d => ({ name: d.name, value: d.value })),
        label: { formatter: '{b}: {c}' }
      }
    ]
  }
  chart.setOption(option)
}

function handleResize(): void {
  chart?.resize()
}

watch(() => props.data, render, { deep: true })

onMounted(() => {
  render()
  window.addEventListener('resize', handleResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
  chart?.dispose()
})
</script>

<style scoped>
.chart-box {
  width: 100%;
}
</style>
