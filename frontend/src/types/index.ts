export interface ModbusRegister {
  address: number
  name: string
  type: 'coil' | 'discrete' | 'holding' | 'input'
  value: number | boolean
  unit: string
  updatedAt: number
}

export interface Device {
  id: string
  name: string
  area: string
  ip: string
  port: number
  slaveId: number
  online: boolean
  registers: ModbusRegister[]
}

export interface Alarm {
  id: string
  deviceId: string
  register: string
  message: string
  level: 'info' | 'warning' | 'critical'
  timestamp: number
  acknowledged: boolean
}

export interface AreaMetric {
  areaId: string
  areaName: string
  deviceCount: number
  onlineCount: number
  efficiency: number
  output: number
  alarmCount: number
  criticalAlarmCount: number
}

export interface AbnormalDevice {
  id: string
  name: string
  area: string
  type: 'offline' | 'alarm' | 'fault'
  level: 'warning' | 'critical'
  message: string
  timestamp: number
}

export interface CollectionLoad {
  totalDevices: number
  onlineDevices: number
  totalRegisters: number
  activeRegisters: number
  pollInterval: number
  dataPointsPerSecond: number
  totalAlarms: number
  unacknowledgedAlarms: number
  cpuUsage: number
  memoryUsage: number
}
