<template>
  <div ref="chartRef" class="chart-box" :style="{ height }" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as echarts from 'echarts/core'
import { LineChart, type LineSeriesOption } from 'echarts/charts'
import {
  GridComponent,
  LegendComponent,
  TooltipComponent,
  type GridComponentOption,
  type LegendComponentOption,
  type TooltipComponentOption
} from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([LineChart, GridComponent, TooltipComponent, LegendComponent, CanvasRenderer])

type ECOption = echarts.ComposeOption<
  LineSeriesOption | GridComponentOption | TooltipComponentOption | LegendComponentOption
>

const props = withDefaults(
  defineProps<{
    xData: string[]
    series: { name: string; data: number[]; color?: string }[]
    height?: string
  }>(),
  { height: '260px' }
)

const chartRef = ref<HTMLDivElement>()
let chart: echarts.ECharts | null = null

function render(): void {
  if (!chartRef.value) return
  if (!chart) chart = echarts.init(chartRef.value)

  const option: ECOption = {
    tooltip: { trigger: 'axis' },
    legend: { bottom: 0 },
    grid: { top: 24, left: 40, right: 16, bottom: 40 },
    xAxis: { type: 'category', data: props.xData, boundaryGap: false },
    yAxis: { type: 'value' },
    series: props.series.map(s => ({
      name: s.name,
      type: 'line',
      smooth: true,
      data: s.data,
      areaStyle: { opacity: 0.15 },
      itemStyle: { color: s.color || '#6b9dfc' }
    }))
  }
  chart.setOption(option)
}

function handleResize(): void {
  chart?.resize()
}

watch(() => [props.xData, props.series], render, { deep: true })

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
