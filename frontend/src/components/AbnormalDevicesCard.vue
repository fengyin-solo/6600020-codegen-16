<template>
  <div class="bg-gray-900 rounded-xl p-4 h-full flex flex-col">
    <div class="flex justify-between items-center mb-4">
      <h3 class="text-sm text-gray-400 font-medium">异常设备</h3>
      <div class="flex items-center gap-2">
        <span v-if="criticalCount > 0" class="text-xs bg-red-600 text-white px-2 py-0.5 rounded">
          严重 {{ criticalCount }}
        </span>
        <span v-if="warningCount > 0" class="text-xs bg-yellow-600 text-white px-2 py-0.5 rounded">
          警告 {{ warningCount }}
        </span>
        <span class="text-xs text-gray-500">共 {{ store.abnormalDevices.length }} 台</span>
      </div>
    </div>
    <div class="flex-1 overflow-y-auto space-y-2">
      <div v-if="store.abnormalDevices.length === 0" class="flex flex-col items-center justify-center h-32 text-gray-600">
        <div class="text-3xl mb-2">✓</div>
        <div class="text-sm">暂无异常设备</div>
      </div>
      <div v-for="device in store.abnormalDevices" :key="device.id"
        class="p-3 rounded-lg transition-colors cursor-pointer hover:bg-gray-800"
        :class="device.level === 'critical' ? 'bg-red-900/20 border-l-4 border-red-500' : 'bg-yellow-900/20 border-l-4 border-yellow-500'">
        <div class="flex justify-between items-start">
          <div class="flex-1">
            <div class="flex items-center gap-2">
              <span class="text-sm font-medium text-gray-200">{{ device.name }}</span>
              <span class="text-xs px-1.5 py-0.5 rounded"
                :class="device.level === 'critical' ? 'bg-red-600 text-white' : 'bg-yellow-600 text-white'">
                {{ getTypeLabel(device.type) }}
              </span>
            </div>
            <div class="text-xs text-gray-500 mt-1">{{ device.area }}区域</div>
            <div class="text-xs mt-2" :class="device.level === 'critical' ? 'text-red-400' : 'text-yellow-400'">
              {{ device.message }}
            </div>
          </div>
          <div class="text-right">
            <div class="text-xs text-gray-500">{{ formatTime(device.timestamp) }}</div>
            <button v-if="device.type === 'alarm'" @click.stop="handleAcknowledge(device.id)"
              class="text-xs text-blue-400 hover:text-blue-300 mt-1">
              确认
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useModbusStore } from '../store/modbus'

const store = useModbusStore()

const criticalCount = computed(() => store.abnormalDevices.filter(d => d.level === 'critical').length)
const warningCount = computed(() => store.abnormalDevices.filter(d => d.level === 'warning').length)

function getTypeLabel(type: string): string {
  const map: Record<string, string> = {
    offline: '离线',
    alarm: '告警',
    fault: '故障'
  }
  return map[type] || type
}

function formatTime(timestamp: number): string {
  const now = Date.now()
  const diff = now - timestamp
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return Math.floor(diff / 60000) + '分钟前'
  if (diff < 86400000) return Math.floor(diff / 3600000) + '小时前'
  return new Date(timestamp).toLocaleDateString()
}

function handleAcknowledge(deviceId: string) {
  const alarms = store.alarms.filter(a => a.deviceId === deviceId && !a.acknowledged)
  alarms.forEach(a => store.acknowledgeAlarm(a.id))
}
</script>
