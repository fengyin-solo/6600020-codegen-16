import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import type { Device, Alarm, ModbusRegister, AreaMetric, AbnormalDevice, CollectionLoad } from '../types'

export const useModbusStore = defineStore('modbus', () => {
  const devices = ref<Device[]>([])
  const alarms = ref<Alarm[]>([])
  const historyData = ref<Record<string, { time: number[]; values: number[] }>>({})
  const isPolling = ref(false)
  const pollInterval = ref(1000)
  const selectedDevice = ref<Device | null>(null)
  const pollCount = ref(0)
  const systemLoad = ref({ cpu: 23, memory: 45 })

  const criticalAlarms = computed(() => alarms.value.filter(a => a.level === 'critical' && !a.acknowledged))
  const onlineDevices = computed(() => devices.value.filter(d => d.online))

  const areas = computed(() => {
    const areaMap = new Map<string, Device[]>()
    for (const d of devices.value) {
      if (!areaMap.has(d.area)) areaMap.set(d.area, [])
      areaMap.get(d.area)!.push(d)
    }
    return areaMap
  })

  const areaMetrics = computed<AreaMetric[]>(() => {
    const result: AreaMetric[] = []
    for (const [areaId, areaDevices] of areas.value) {
      const onlineCount = areaDevices.filter(d => d.online).length
      const areaAlarms = alarms.value.filter(a => areaDevices.some(d => d.id === a.deviceId))
      const criticalCount = areaAlarms.filter(a => a.level === 'critical' && !a.acknowledged).length
      
      let totalOutput = 0
      let totalEfficiency = 0
      let effCount = 0
      for (const d of areaDevices) {
        if (!d.online) continue
        for (const r of d.registers) {
          if (typeof r.value === 'number') {
            if (r.name.includes('流量') || r.name.includes('转速')) {
              totalOutput += r.value
            }
            if (r.name.includes('温度') || r.name.includes('压力')) {
              totalEfficiency += Math.max(0, 100 - Math.abs(r.value / (r.value > 100 ? 10 : 0.5) * 5))
              effCount++
            }
          }
        }
      }
      const efficiency = effCount > 0 ? totalEfficiency / effCount : 0

      result.push({
        areaId,
        areaName: `${areaId}区域`,
        deviceCount: areaDevices.length,
        onlineCount,
        efficiency: Math.round(efficiency * 10) / 10,
        output: Math.round(totalOutput * 10) / 10,
        alarmCount: areaAlarms.length,
        criticalAlarmCount: criticalCount
      })
    }
    return result.sort((a, b) => b.efficiency - a.efficiency)
  })

  const abnormalDevices = computed<AbnormalDevice[]>(() => {
    const result: AbnormalDevice[] = []
    for (const d of devices.value) {
      if (!d.online) {
        result.push({
          id: d.id,
          name: d.name,
          area: d.area,
          type: 'offline',
          level: 'critical',
          message: '设备离线',
          timestamp: Date.now()
        })
        continue
      }
      const deviceAlarms = alarms.value.filter(a => a.deviceId === d.id && !a.acknowledged)
      if (deviceAlarms.length > 0) {
        const hasCritical = deviceAlarms.some(a => a.level === 'critical')
        const latestAlarm = deviceAlarms[0]
        result.push({
          id: d.id,
          name: d.name,
          area: d.area,
          type: 'alarm',
          level: hasCritical ? 'critical' : 'warning',
          message: latestAlarm.message,
          timestamp: latestAlarm.timestamp
        })
      }
    }
    return result.sort((a, b) => {
      if (a.level !== b.level) return a.level === 'critical' ? -1 : 1
      return b.timestamp - a.timestamp
    })
  })

  const collectionLoad = computed<CollectionLoad>(() => {
    const totalRegisters = devices.value.reduce((sum, d) => sum + d.registers.length, 0)
    const activeRegisters = onlineDevices.value.reduce((sum, d) => sum + d.registers.length, 0)
    const unackAlarms = alarms.value.filter(a => !a.acknowledged).length
    const dps = pollInterval.value > 0 ? Math.round(activeRegisters * 1000 / pollInterval.value) : 0

    return {
      totalDevices: devices.value.length,
      onlineDevices: onlineDevices.value.length,
      totalRegisters,
      activeRegisters,
      pollInterval: pollInterval.value,
      dataPointsPerSecond: dps,
      totalAlarms: alarms.value.length,
      unacknowledgedAlarms: unackAlarms,
      cpuUsage: systemLoad.value.cpu,
      memoryUsage: systemLoad.value.memory
    }
  })

  function initMockDevices() {
    devices.value = [
      {
        id: 'dev1', name: '温湿度传感器-A区', area: 'A', ip: '192.168.1.101', port: 502, slaveId: 1, online: true,
        registers: [
          { address: 0, name: '温度', type: 'holding', value: 25.6, unit: '°C', updatedAt: Date.now() },
          { address: 1, name: '湿度', type: 'holding', value: 62.3, unit: '%RH', updatedAt: Date.now() },
          { address: 2, name: '露点', type: 'holding', value: 17.8, unit: '°C', updatedAt: Date.now() },
        ]
      },
      {
        id: 'dev2', name: '压力变送器-B区', area: 'B', ip: '192.168.1.102', port: 502, slaveId: 2, online: true,
        registers: [
          { address: 0, name: '管道压力', type: 'holding', value: 3.45, unit: 'MPa', updatedAt: Date.now() },
          { address: 1, name: '差压', type: 'holding', value: 0.12, unit: 'kPa', updatedAt: Date.now() },
        ]
      },
      {
        id: 'dev3', name: '电机控制器-C区', area: 'C', ip: '192.168.1.103', port: 502, slaveId: 3, online: false,
        registers: [
          { address: 0, name: '转速', type: 'holding', value: 1480, unit: 'RPM', updatedAt: Date.now() },
          { address: 1, name: '电流', type: 'holding', value: 12.5, unit: 'A', updatedAt: Date.now() },
          { address: 2, name: '运行状态', type: 'coil', value: true, unit: '', updatedAt: Date.now() },
        ]
      },
      {
        id: 'dev4', name: '流量计-D区', area: 'D', ip: '192.168.1.104', port: 502, slaveId: 4, online: true,
        registers: [
          { address: 0, name: '瞬时流量', type: 'holding', value: 156.7, unit: 'L/min', updatedAt: Date.now() },
          { address: 1, name: '累计流量', type: 'holding', value: 98234, unit: 'L', updatedAt: Date.now() },
        ]
      },
      {
        id: 'dev5', name: '温控仪-A区', area: 'A', ip: '192.168.1.105', port: 502, slaveId: 5, online: true,
        registers: [
          { address: 0, name: '设定温度', type: 'holding', value: 26.0, unit: '°C', updatedAt: Date.now() },
          { address: 1, name: '加热功率', type: 'holding', value: 45, unit: '%', updatedAt: Date.now() },
        ]
      },
      {
        id: 'dev6', name: '液位计-B区', area: 'B', ip: '192.168.1.106', port: 502, slaveId: 6, online: true,
        registers: [
          { address: 0, name: '液位高度', type: 'holding', value: 1.85, unit: 'm', updatedAt: Date.now() },
        ]
      },
      {
        id: 'dev7', name: '振动传感器-C区', area: 'C', ip: '192.168.1.107', port: 502, slaveId: 7, online: true,
        registers: [
          { address: 0, name: '振动幅值', type: 'holding', value: 2.3, unit: 'mm/s', updatedAt: Date.now() },
        ]
      },
      {
        id: 'dev8', name: '电能表-D区', area: 'D', ip: '192.168.1.108', port: 502, slaveId: 8, online: true,
        registers: [
          { address: 0, name: '有功功率', type: 'holding', value: 45.6, unit: 'kW', updatedAt: Date.now() },
          { address: 1, name: '功率因数', type: 'holding', value: 0.92, unit: '', updatedAt: Date.now() },
        ]
      },
    ]
    selectedDevice.value = devices.value[0]
  }

  function simulatePoll() {
    pollCount.value++
    for (const dev of devices.value) {
      if (!dev.online) continue
      for (const reg of dev.registers) {
        if (typeof reg.value === 'number') {
          const noise = (Math.random() - 0.5) * reg.value * 0.02
          reg.value = Math.round((reg.value + noise) * 100) / 100
          reg.updatedAt = Date.now()
          const key = `${dev.id}_${reg.address}`
          if (!historyData.value[key]) historyData.value[key] = { time: [], values: [] }
          historyData.value[key].time.push(Date.now())
          historyData.value[key].values.push(reg.value)
          if (historyData.value[key].time.length > 100) {
            historyData.value[key].time.shift()
            historyData.value[key].values.shift()
          }
          if (reg.name === '温度' && reg.value > 28) {
            alarms.value.unshift({
              id: `a_${Date.now()}`, deviceId: dev.id, register: reg.name,
              message: `${dev.name} ${reg.name}超限: ${reg.value}${reg.unit}`,
              level: reg.value > 30 ? 'critical' : 'warning',
              timestamp: Date.now(), acknowledged: false
            })
          }
        }
      }
    }
    if (alarms.value.length > 50) alarms.value = alarms.value.slice(0, 50)
    
    systemLoad.value.cpu = Math.round((20 + Math.random() * 15) * 10) / 10
    systemLoad.value.memory = Math.round((40 + Math.random() * 10) * 10) / 10
  }

  function acknowledgeAlarm(id: string) {
    const a = alarms.value.find(a => a.id === id)
    if (a) a.acknowledged = true
  }

  function toggleDevice(id: string) {
    const d = devices.value.find(d => d.id === id)
    if (d) d.online = !d.online
  }

  return {
    devices, alarms, historyData, isPolling, pollInterval, selectedDevice, pollCount,
    criticalAlarms, onlineDevices, areaMetrics, abnormalDevices, collectionLoad,
    initMockDevices, simulatePoll, acknowledgeAlarm, toggleDevice
  }
})
