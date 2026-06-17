<template>
  <div class="flex h-screen">
    <!-- Sidebar -->
    <div class="w-64 bg-gray-900 p-4 flex flex-col gap-3 border-r border-gray-800 overflow-y-auto">
      <h1 class="text-lg font-bold text-orange-400">Modbus 工业监控</h1>
      <div class="flex gap-2">
        <button @click="startPoll" :disabled="store.isPolling" class="flex-1 bg-green-700 py-1.5 rounded text-xs hover:bg-green-600 disabled:opacity-50">
          {{ store.isPolling ? '采集中...' : '开始采集' }}
        </button>
        <button @click="stopPoll" :disabled="!store.isPolling" class="flex-1 bg-red-700 py-1.5 rounded text-xs hover:bg-red-600 disabled:opacity-50">
          停止
        </button>
      </div>
      <div>
        <label class="text-gray-400 text-xs">轮询间隔: {{ store.pollInterval }}ms</label>
        <input type="range" v-model.number="store.pollInterval" min="200" max="5000" step="100" class="w-full" />
      </div>

      <h3 class="text-gray-400 text-xs mt-2">设备列表</h3>
      <div v-for="d in store.devices" :key="d.id" @click="store.selectedDevice = d"
        class="bg-gray-800 rounded p-2 cursor-pointer text-sm"
        :class="store.selectedDevice?.id === d.id ? 'ring-1 ring-orange-500' : ''">
        <div class="flex justify-between">
          <span>{{ d.name }}</span>
          <span class="w-2 h-2 rounded-full mt-1.5" :class="d.online ? 'bg-green-500' : 'bg-red-500'"></span>
        </div>
        <div class="text-xs text-gray-500">{{ d.ip }}:{{ d.port }} [{{ d.slaveId }}]</div>
      </div>

      <div v-if="store.criticalAlarms.length" class="bg-red-900/50 rounded p-2 mt-2">
        <h4 class="text-red-400 text-xs font-bold">⚠ 严重告警 {{ store.criticalAlarms.length }}</h4>
        <div v-for="a in store.criticalAlarms.slice(0, 3)" :key="a.id" class="text-xs text-red-300 mt-1 truncate">
          {{ a.message }}
        </div>
      </div>

      <div class="text-xs text-gray-600 mt-auto">
        在线: {{ store.onlineDevices.length }}/{{ store.devices.length }}
      </div>
    </div>

    <!-- Main Content -->
    <div class="flex-1 flex flex-col overflow-hidden">
      <!-- Tab Navigation -->
      <div class="bg-gray-900 border-b border-gray-800 px-4 pt-3">
        <div class="flex gap-1">
          <button v-for="tab in tabs" :key="tab.key" @click="activeTab = tab.key"
            class="px-4 py-2 text-sm font-medium rounded-t-lg transition-colors"
            :class="activeTab === tab.key ? 'bg-gray-800 text-orange-400 border-b-2 border-orange-500' : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/50'">
            {{ tab.label }}
          </button>
        </div>
      </div>

      <!-- Tab Content -->
      <div class="flex-1 p-4 overflow-y-auto">
        <!-- 设备监控 Tab -->
        <div v-show="activeTab === 'device'" class="flex flex-col gap-3 h-full">
          <!-- Register Gauges -->
          <div class="grid grid-cols-4 gap-3">
            <template v-for="d in store.devices" :key="d.id">
              <div v-for="r in d.registers" :key="`${d.id}_${r.address}`"
                class="bg-gray-900 rounded-xl p-3">
                <div class="text-xs text-gray-400">{{ d.name }}</div>
                <div class="text-2xl font-bold" :class="d.online ? 'text-orange-400' : 'text-gray-600'">
                  {{ typeof r.value === 'number' ? r.value.toFixed(r.value > 100 ? 0 : 1) : r.value ? 'ON' : 'OFF' }}
                </div>
                <div class="text-xs text-gray-500">{{ r.name }} {{ r.unit }}</div>
              </div>
            </template>
          </div>

          <!-- Chart -->
          <div class="bg-gray-900 rounded-xl p-3 flex-1">
            <h3 class="text-sm text-gray-400 mb-2">
              实时趋势 — {{ store.selectedDevice?.name || '选择设备' }}
            </h3>
            <TrendChart />
          </div>

          <!-- Alarm List -->
          <div class="bg-gray-900 rounded-xl p-3 max-h-48 overflow-y-auto">
            <h3 class="text-sm text-gray-400 mb-2">告警记录</h3>
            <div v-for="a in store.alarms.slice(0, 10)" :key="a.id"
              class="flex justify-between text-xs bg-gray-800 rounded p-2 mb-1"
              :class="{ 'border-l-4 border-red-500': a.level === 'critical', 'border-l-4 border-yellow-500': a.level === 'warning' }">
              <span>{{ a.message }}</span>
              <div class="flex gap-2">
                <span class="text-gray-500">{{ new Date(a.timestamp).toLocaleTimeString() }}</span>
                <button v-if="!a.acknowledged" @click="store.acknowledgeAlarm(a.id)" class="text-blue-400 hover:underline">确认</button>
              </div>
            </div>
          </div>
        </div>

        <!-- 产线看板 Tab -->
        <div v-show="activeTab === 'dashboard'" class="flex flex-col gap-3 h-full">
          <!-- KPI Row -->
          <div class="grid grid-cols-4 gap-3">
            <div class="bg-gray-900 rounded-xl p-4">
              <div class="text-xs text-gray-500">总设备数</div>
              <div class="text-2xl font-bold text-gray-200 mt-1">{{ store.collectionLoad.totalDevices }}</div>
              <div class="text-xs text-green-400 mt-1">在线 {{ store.collectionLoad.onlineDevices }} 台</div>
            </div>
            <div class="bg-gray-900 rounded-xl p-4">
              <div class="text-xs text-gray-500">运行效率</div>
              <div class="text-2xl font-bold text-orange-400 mt-1">{{ overallEfficiency.toFixed(1) }}%</div>
              <div class="text-xs text-gray-500 mt-1">区域平均</div>
            </div>
            <div class="bg-gray-900 rounded-xl p-4">
              <div class="text-xs text-gray-500">异常设备</div>
              <div class="text-2xl font-bold mt-1" :class="store.abnormalDevices.length > 0 ? 'text-red-400' : 'text-green-400'">
                {{ store.abnormalDevices.length }}
              </div>
              <div class="text-xs text-yellow-400 mt-1">{{ store.collectionLoad.unacknowledgedAlarms }} 条未确认告警</div>
            </div>
            <div class="bg-gray-900 rounded-xl p-4">
              <div class="text-xs text-gray-500">数据采集</div>
              <div class="text-2xl font-bold text-cyan-400 mt-1">{{ store.collectionLoad.dataPointsPerSecond }}</div>
              <div class="text-xs text-gray-500 mt-1">点/秒</div>
            </div>
          </div>

          <!-- Main Dashboard Grid -->
          <div class="grid grid-cols-3 gap-3 flex-1 min-h-0">
            <div class="col-span-2 min-h-0">
              <AreaRankingCard />
            </div>
            <div class="flex flex-col gap-3 min-h-0">
              <div class="flex-1 min-h-0">
                <AbnormalDevicesCard />
              </div>
              <div class="flex-1 min-h-0">
                <CollectionLoadCard />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useModbusStore } from './store/modbus'
import TrendChart from './components/TrendChart.vue'
import AreaRankingCard from './components/AreaRankingCard.vue'
import AbnormalDevicesCard from './components/AbnormalDevicesCard.vue'
import CollectionLoadCard from './components/CollectionLoadCard.vue'

const store = useModbusStore()
let timer: number | null = null

const tabs = [
  { key: 'device', label: '设备监控' },
  { key: 'dashboard', label: '产线看板' },
]

const activeTab = ref('dashboard')

const overallEfficiency = computed(() => {
  if (!store.areaMetrics.length) return 0
  const sum = store.areaMetrics.reduce((acc, a) => acc + a.efficiency, 0)
  return sum / store.areaMetrics.length
})

function startPoll() {
  store.isPolling = true
  timer = window.setInterval(() => store.simulatePoll(), store.pollInterval)
}

function stopPoll() {
  store.isPolling = false
  if (timer) { clearInterval(timer); timer = null }
}

onMounted(() => store.initMockDevices())
onUnmounted(() => stopPoll())
</script>
