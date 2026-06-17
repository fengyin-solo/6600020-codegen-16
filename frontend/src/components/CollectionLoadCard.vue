<template>
  <div class="bg-gray-900 rounded-xl p-4 h-full">
    <div class="flex justify-between items-center mb-4">
      <h3 class="text-sm text-gray-400 font-medium">当前采集负载</h3>
      <div class="flex items-center gap-2">
        <span class="w-2 h-2 rounded-full animate-pulse"
          :class="store.isPolling ? 'bg-green-500' : 'bg-gray-500'"></span>
        <span class="text-xs text-gray-500">{{ store.isPolling ? '采集中' : '已停止' }}</span>
      </div>
    </div>

    <div class="grid grid-cols-2 gap-3 mb-4">
      <div class="bg-gray-800/50 rounded-lg p-3">
        <div class="text-xs text-gray-500 mb-1">设备总数</div>
        <div class="text-xl font-bold text-gray-200">{{ load.totalDevices }}</div>
        <div class="text-xs text-gray-500 mt-1">
          在线 <span class="text-green-400">{{ load.onlineDevices }}</span>
          / 离线 <span class="text-red-400">{{ load.totalDevices - load.onlineDevices }}</span>
        </div>
      </div>
      <div class="bg-gray-800/50 rounded-lg p-3">
        <div class="text-xs text-gray-500 mb-1">数据点/秒</div>
        <div class="text-xl font-bold text-orange-400">{{ load.dataPointsPerSecond }}</div>
        <div class="text-xs text-gray-500 mt-1">
          {{ load.activeRegisters }} 个采集点
        </div>
      </div>
    </div>

    <div class="space-y-3">
      <div>
        <div class="flex justify-between text-xs mb-1">
          <span class="text-gray-500">在线率</span>
          <span class="text-gray-300">{{ onlineRate.toFixed(1) }}%</span>
        </div>
        <div class="h-2 bg-gray-700 rounded-full overflow-hidden">
          <div class="h-full bg-green-500 rounded-full transition-all duration-500"
            :style="{ width: onlineRate + '%' }"></div>
        </div>
      </div>

      <div>
        <div class="flex justify-between text-xs mb-1">
          <span class="text-gray-500">CPU 使用率</span>
          <span :class="load.cpuUsage > 80 ? 'text-red-400' : load.cpuUsage > 60 ? 'text-yellow-400' : 'text-green-400'">
            {{ load.cpuUsage.toFixed(1) }}%
          </span>
        </div>
        <div class="h-2 bg-gray-700 rounded-full overflow-hidden">
          <div class="h-full rounded-full transition-all duration-500"
            :class="load.cpuUsage > 80 ? 'bg-red-500' : load.cpuUsage > 60 ? 'bg-yellow-500' : 'bg-cyan-500'"
            :style="{ width: load.cpuUsage + '%' }"></div>
        </div>
      </div>

      <div>
        <div class="flex justify-between text-xs mb-1">
          <span class="text-gray-500">内存使用率</span>
          <span :class="load.memoryUsage > 80 ? 'text-red-400' : load.memoryUsage > 60 ? 'text-yellow-400' : 'text-green-400'">
            {{ load.memoryUsage.toFixed(1) }}%
          </span>
        </div>
        <div class="h-2 bg-gray-700 rounded-full overflow-hidden">
          <div class="h-full rounded-full transition-all duration-500"
            :class="load.memoryUsage > 80 ? 'bg-red-500' : load.memoryUsage > 60 ? 'bg-yellow-500' : 'bg-purple-500'"
            :style="{ width: load.memoryUsage + '%' }"></div>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-gray-800">
      <div class="text-center">
        <div class="text-lg font-bold text-gray-200">{{ load.totalRegisters }}</div>
        <div class="text-xs text-gray-500">总寄存器</div>
      </div>
      <div class="text-center">
        <div class="text-lg font-bold text-yellow-400">{{ load.unacknowledgedAlarms }}</div>
        <div class="text-xs text-gray-500">未确认告警</div>
      </div>
      <div class="text-center">
        <div class="text-lg font-bold text-gray-200">{{ load.pollInterval }}ms</div>
        <div class="text-xs text-gray-500">轮询间隔</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useModbusStore } from '../store/modbus'

const store = useModbusStore()

const load = computed(() => store.collectionLoad)

const onlineRate = computed(() => {
  if (load.value.totalDevices === 0) return 0
  return (load.value.onlineDevices / load.value.totalDevices) * 100
})
</script>
