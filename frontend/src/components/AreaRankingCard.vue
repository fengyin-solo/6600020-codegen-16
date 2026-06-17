<template>
  <div class="bg-gray-900 rounded-xl p-4 h-full">
    <div class="flex justify-between items-center mb-4">
      <h3 class="text-sm text-gray-400 font-medium">区域关键指标排行</h3>
      <div class="flex gap-2">
        <button v-for="m in metrics" :key="m.key" @click="activeMetric = m.key"
          class="text-xs px-2 py-1 rounded transition-colors"
          :class="activeMetric === m.key ? 'bg-orange-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'">
          {{ m.label }}
        </button>
      </div>
    </div>
    <div class="space-y-3">
      <div v-for="(area, index) in sortedAreas" :key="area.areaId"
        class="flex items-center gap-3 p-2 rounded-lg bg-gray-800/50 hover:bg-gray-800 transition-colors">
        <div class="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold"
          :class="index === 0 ? 'bg-yellow-500 text-gray-900' : index === 1 ? 'bg-gray-400 text-gray-900' : index === 2 ? 'bg-orange-700 text-white' : 'bg-gray-700 text-gray-400'">
          {{ index + 1 }}
        </div>
        <div class="flex-1">
          <div class="flex justify-between items-center mb-1">
            <span class="text-sm text-gray-200 font-medium">{{ area.areaName }}</span>
            <span class="text-sm font-bold" :class="getValueColor(area, activeMetric)">
              {{ formatValue(area, activeMetric) }}
            </span>
          </div>
          <div class="h-2 bg-gray-700 rounded-full overflow-hidden">
            <div class="h-full rounded-full transition-all duration-500"
              :class="getBarColor(index)"
              :style="{ width: getBarWidth(area, activeMetric) + '%' }"></div>
          </div>
        </div>
        <div class="text-right text-xs text-gray-500 w-16">
          <div>{{ area.onlineCount }}/{{ area.deviceCount }} 在线</div>
          <div v-if="area.criticalAlarmCount > 0" class="text-red-400">
            {{ area.criticalAlarmCount }} 严重告警
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useModbusStore } from '../store/modbus'
import type { AreaMetric } from '../types'

const store = useModbusStore()

const metrics = [
  { key: 'efficiency', label: '运行效率' },
  { key: 'output', label: '产出量' },
  { key: 'alarmCount', label: '告警数' },
]

const activeMetric = ref('efficiency')

const sortedAreas = computed<AreaMetric[]>(() => {
  const areas = [...store.areaMetrics]
  if (activeMetric.value === 'alarmCount') {
    return areas.sort((a, b) => b.alarmCount - a.alarmCount)
  }
  return areas.sort((a, b) => (b[activeMetric.value as keyof AreaMetric] as number) - (a[activeMetric.value as keyof AreaMetric] as number))
})

const maxValue = computed(() => {
  if (!sortedAreas.value.length) return 1
  return Math.max(...sortedAreas.value.map(a => a[activeMetric.value as keyof AreaMetric] as number)) || 1
})

function getBarWidth(area: AreaMetric, metric: string): number {
  const val = area[metric as keyof AreaMetric] as number
  const max = maxValue.value
  return max > 0 ? Math.min(100, (val / max) * 100) : 0
}

function formatValue(area: AreaMetric, metric: string): string {
  const val = area[metric as keyof AreaMetric] as number
  if (metric === 'efficiency') return val.toFixed(1) + '%'
  if (metric === 'output') return val.toFixed(1)
  return val.toString()
}

function getValueColor(area: AreaMetric, metric: string): string {
  if (metric === 'alarmCount') {
    if (area.criticalAlarmCount > 0) return 'text-red-400'
    if (area.alarmCount > 0) return 'text-yellow-400'
    return 'text-green-400'
  }
  if (metric === 'efficiency') {
    if (area.efficiency >= 90) return 'text-green-400'
    if (area.efficiency >= 70) return 'text-yellow-400'
    return 'text-red-400'
  }
  return 'text-orange-400'
}

function getBarColor(index: number): string {
  const colors = ['bg-orange-500', 'bg-cyan-500', 'bg-purple-500', 'bg-green-500']
  return colors[index % colors.length]
}
</script>
