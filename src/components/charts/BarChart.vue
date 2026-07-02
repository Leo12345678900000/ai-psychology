<template>
  <div ref="chartRef" class="chart-box" :style="{ height }" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as echarts from 'echarts/core'
import { BarChart, type BarSeriesOption } from 'echarts/charts'
import {
  GridComponent,
  TooltipComponent,
  type GridComponentOption,
  type TooltipComponentOption
} from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([BarChart, GridComponent, TooltipComponent, CanvasRenderer])

type ECOption = echarts.ComposeOption<
  BarSeriesOption | GridComponentOption | TooltipComponentOption
>

const props = withDefaults(
  defineProps<{ xData: string[]; yData: number[]; height?: string; color?: string }>(),
  { height: '260px', color: '#409eff' }
)

const chartRef = ref<HTMLDivElement>()
let chart: echarts.ECharts | null = null

function render(): void {
  if (!chartRef.value) return
  if (!chart) chart = echarts.init(chartRef.value)

  const option: ECOption = {
    tooltip: { trigger: 'axis' },
    grid: { top: 24, left: 40, right: 16, bottom: 24 },
    xAxis: { type: 'category', data: props.xData },
    yAxis: { type: 'value', minInterval: 1 },
    series: [
      {
        type: 'bar',
        data: props.yData,
        itemStyle: { color: props.color, borderRadius: [4, 4, 0, 0] },
        barWidth: '50%'
      }
    ]
  }
  chart.setOption(option)
}

function handleResize(): void {
  chart?.resize()
}

watch(() => [props.xData, props.yData], render, { deep: true })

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
