<template>
  <div ref="chartRef" class="chart-box" :style="{ height }" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as echarts from 'echarts/core'
import { GaugeChart, type GaugeSeriesOption } from 'echarts/charts'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([GaugeChart, CanvasRenderer])

type ECOption = echarts.ComposeOption<GaugeSeriesOption>

const props = withDefaults(
  defineProps<{ value: number; height?: string; title?: string }>(),
  { height: '220px', title: '系统健康度' }
)

const chartRef = ref<HTMLDivElement>()
let chart: echarts.ECharts | null = null

function render(): void {
  if (!chartRef.value) return
  if (!chart) chart = echarts.init(chartRef.value)

  const option: ECOption = {
    series: [
      {
        type: 'gauge',
        startAngle: 200,
        endAngle: -20,
        min: 0,
        max: 100,
        progress: { show: true, width: 10 },
        axisLine: { lineStyle: { width: 10 } },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: { show: false },
        pointer: { show: false },
        title: { offsetCenter: [0, '70%'], fontSize: 12 },
        detail: {
          valueAnimation: true,
          fontSize: 22,
          offsetCenter: [0, '10%'],
          formatter: '{value}%'
        },
        data: [{ value: props.value, name: props.title }]
      }
    ]
  }
  chart.setOption(option)
}

function handleResize(): void {
  chart?.resize()
}

watch(() => props.value, render)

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
