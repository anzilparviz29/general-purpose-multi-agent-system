'use client'

import { useEffect, useState, useCallback } from 'react'
import { Activity, Thermometer, Zap, Gauge, RefreshCw, AlertTriangle } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { getAllServoMotors, getTelemetryByServoMotor } from '@/lib/api/telemetry-wrapper.service'
import { getCarbonFootprintSummary } from '@/lib/api/carbon-footprint.service'

interface TelemetryData {
  id: string
  servoMotorId: string
  speed: number
  vibration: number
  temperature: number
  current: number
  voltage: number
  power: number
  timestamp: Date | string
  createdAt: Date | string
}

interface ServoMotor {
  id: string
  motorId: string
  motorName: string
  jointPosition: string
  roboticArmId: string
  roboticArm?: {
    id: string
    name: string
    model: string
    manufacturer?: string
    location?: string
  }
  totalCarbonFootprintKg?: number
  carbonIntensityRegion?: string
}

interface LiveTelemetryItem {
  servoMotor: ServoMotor
  latestTelemetry: TelemetryData | null
  status: 'Healthy' | 'Warning' | 'Critical' | 'Offline'
  carbonFootprint?: number
}

export default function TelemetryPage() {
  const [liveData, setLiveData] = useState<LiveTelemetryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null)
  const [autoRefresh, setAutoRefresh] = useState(true)

  const fetchTelemetryData = useCallback(async () => {
    try {
      setError(null)
      
      // Fetch all servo motors
      const servoMotors = await getAllServoMotors()
      
      // Fetch latest telemetry for each servo motor
      const telemetryPromises = servoMotors.map(async (servo) => {
        try {
          const [telemetryResponse, carbonFootprint] = await Promise.all([
            getTelemetryByServoMotor(servo.id, 1), // Get latest 1 record
            getCarbonFootprintSummary(servo.id).catch(() => null)
          ])
          
          const latestTelemetry = telemetryResponse.data?.[0] || null
          
          // Determine status based on telemetry readings
          let status: 'Healthy' | 'Warning' | 'Critical' | 'Offline' = 'Offline'
          if (latestTelemetry) {
            const { temperature, vibration } = latestTelemetry
            if (temperature >= 80 || vibration >= 2.5) {
              status = 'Critical'
            } else if (temperature >= 65 || vibration >= 1.5) {
              status = 'Warning'
            } else {
              status = 'Healthy'
            }
          }
          
          return {
            servoMotor: servo,
            latestTelemetry,
            status,
            carbonFootprint: carbonFootprint?.totalCarbonFootprintKg || 0
          }
        } catch (err) {
          console.error(`Error fetching telemetry for servo ${servo.id}:`, err)
          return {
            servoMotor: servo,
            latestTelemetry: null,
            status: 'Offline' as const,
            carbonFootprint: 0
          }
        }
      })
      
      const results = await Promise.all(telemetryPromises)
      setLiveData(results)
      setLastUpdate(new Date())
    } catch (err) {
      console.error('Error fetching telemetry data:', err)
      setError('Failed to fetch telemetry data')
    } finally {
      setLoading(false)
    }
  }, [])

  // Auto-refresh every 5 seconds
  useEffect(() => {
    fetchTelemetryData()
    
    if (!autoRefresh) return
    
    const interval = setInterval(fetchTelemetryData, 5000)
    return () => clearInterval(interval)
  }, [fetchTelemetryData, autoRefresh])

  const refreshData = () => {
    setLoading(true)
    fetchTelemetryData()
  }

  const toggleAutoRefresh = () => {
    setAutoRefresh(!autoRefresh)
  }

  const getStatusVariant = (status: string) => {
    switch (status) {
      case "Critical":
        return "destructive"
      case "Warning":
        return "default" 
      case "Healthy":
        return "outline"
      case "Offline":
        return "secondary"
      default:
        return "secondary"
    }
  }

  const getTempColor = (temp?: number) => {
    if (!temp) return "text-gray-400"
    if (temp >= 80) return "text-red-500"
    if (temp >= 65) return "text-yellow-500"
    return "text-green-500"
  }

  const getVibrationColor = (vib?: number) => {
    if (!vib) return "text-gray-400"
    if (vib >= 2.5) return "text-red-500"
    if (vib >= 1.5) return "text-yellow-500"
    return "text-green-500"
  }

  // Calculate averages from live data
  const validTelemetry = liveData.filter(item => item.latestTelemetry)
  const avgTemp = validTelemetry.length > 0 
    ? (validTelemetry.reduce((sum, item) => sum + (item.latestTelemetry?.temperature || 0), 0) / validTelemetry.length).toFixed(1)
    : "0"
  const avgVibration = validTelemetry.length > 0
    ? (validTelemetry.reduce((sum, item) => sum + (item.latestTelemetry?.vibration || 0), 0) / validTelemetry.length).toFixed(2)
    : "0"
  const avgPower = validTelemetry.length > 0
    ? (validTelemetry.reduce((sum, item) => sum + (item.latestTelemetry?.power || 0), 0) / validTelemetry.length / 1000).toFixed(1) // Convert W to kW
    : "0"
  const avgSpeed = validTelemetry.length > 0
    ? Math.round(validTelemetry.reduce((sum, item) => sum + (item.latestTelemetry?.speed || 0), 0) / validTelemetry.length)
    : 0

  if (loading && liveData.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center space-x-2">
          <RefreshCw className="h-4 w-4 animate-spin" />
          <span>Loading telemetry data...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Live Telemetry</h1>
          <p className="text-muted-foreground">
            Real-time sensor data and performance metrics from all equipment
            {lastUpdate && (
              <span className="ml-2 text-xs">
                Last updated: {lastUpdate.toLocaleTimeString()}
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={refreshData}
            disabled={loading}
          >
            <RefreshCw className={`mr-1 h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            variant={autoRefresh ? "default" : "outline"}
            size="sm"
            onClick={toggleAutoRefresh}
          >
            <Activity className="mr-1 h-3 w-3" />
            {autoRefresh ? 'Live' : 'Paused'}
          </Button>
        </div>
      </div>

      {error && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <div className="flex items-center text-red-600">
              <AlertTriangle className="h-4 w-4 mr-2" />
              {error}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Temperature</CardTitle>
            <Thermometer className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{avgTemp}°C</div>
            <p className="text-muted-foreground text-xs">Across {validTelemetry.length} active units</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Vibration</CardTitle>
            <Activity className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{avgVibration} mm/s</div>
            <p className="text-muted-foreground text-xs">Within normal range</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Power</CardTitle>
            <Zap className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{avgPower} kW</div>
            <p className="text-muted-foreground text-xs">Current consumption</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Speed</CardTitle>
            <Gauge className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{avgSpeed} RPM</div>
            <p className="text-muted-foreground text-xs">Current rotation speed</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Real-Time Equipment Telemetry</CardTitle>
          <CardDescription>
            Live sensor readings updated every 5 seconds • {liveData.length} total units • {validTelemetry.length} active
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Equipment</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Temp (°C)</TableHead>
                <TableHead>Vibration (mm/s)</TableHead>
                <TableHead>Power (W)</TableHead>
                <TableHead>Speed (RPM)</TableHead>
                <TableHead>Carbon (kg CO₂)</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {liveData.map((item) => (
                <TableRow key={item.servoMotor.id}>
                  <TableCell className="font-medium">
                    <div>
                      <div className="font-semibold">{item.servoMotor.motorName}</div>
                      <div className="text-xs text-muted-foreground">
                        {item.servoMotor.jointPosition} • {item.servoMotor.motorId}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">
                    {item.servoMotor.roboticArm?.name || 'Unknown'} - {item.servoMotor.roboticArm?.location || 'Unknown'}
                  </TableCell>
                  <TableCell>
                    <span className={`font-semibold ${getTempColor(item.latestTelemetry?.temperature)}`}>
                      {item.latestTelemetry?.temperature?.toFixed(1) || '--'}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className={`font-semibold ${getVibrationColor(item.latestTelemetry?.vibration)}`}>
                      {item.latestTelemetry?.vibration?.toFixed(2) || '--'}
                    </span>
                  </TableCell>
                  <TableCell>{item.latestTelemetry?.power?.toFixed(1) || '--'}</TableCell>
                  <TableCell>{item.latestTelemetry?.speed?.toFixed(0) || '--'}</TableCell>
                  <TableCell className="text-xs">
                    <div className="font-mono">
                      {(item.carbonFootprint ?? 0) > 0 ? item.carbonFootprint?.toFixed(4) : '--'}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={getStatusVariant(item.status)} className="text-xs">
                      {item.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
              {liveData.length === 0 && !loading && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                    No telemetry data available
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Temperature Distribution</CardTitle>
            <CardDescription>Equipment temperature ranges</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm">Normal (&lt; 50°C)</span>
                <span className="text-sm font-medium">
                  {validTelemetry.filter((item) => (item.latestTelemetry?.temperature || 0) < 50).length} units
                </span>
              </div>
              <div className="h-2 rounded-full bg-green-500" style={{ width: validTelemetry.length > 0 ? `${(validTelemetry.filter((item) => (item.latestTelemetry?.temperature || 0) < 50).length / validTelemetry.length) * 100}%` : '0%' }} />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm">Elevated (50-65°C)</span>
                <span className="text-sm font-medium">
                  {validTelemetry.filter((item) => {
                    const temp = item.latestTelemetry?.temperature || 0
                    return temp >= 50 && temp < 65
                  }).length} units
                </span>
              </div>
              <div className="h-2 rounded-full bg-yellow-500" style={{ width: validTelemetry.length > 0 ? `${(validTelemetry.filter((item) => {
                const temp = item.latestTelemetry?.temperature || 0
                return temp >= 50 && temp < 65
              }).length / validTelemetry.length) * 100}%` : '0%' }} />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm">Warning (65-80°C)</span>
                <span className="text-sm font-medium">
                  {validTelemetry.filter((item) => {
                    const temp = item.latestTelemetry?.temperature || 0
                    return temp >= 65 && temp < 80
                  }).length} units
                </span>
              </div>
              <div className="h-2 rounded-full bg-orange-500" style={{ width: validTelemetry.length > 0 ? `${(validTelemetry.filter((item) => {
                const temp = item.latestTelemetry?.temperature || 0
                return temp >= 65 && temp < 80
              }).length / validTelemetry.length) * 100}%` : '0%' }} />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm">Critical (&gt; 80°C)</span>
                <span className="text-sm font-medium">
                  {validTelemetry.filter((item) => (item.latestTelemetry?.temperature || 0) >= 80).length} units
                </span>
              </div>
              <div className="h-2 rounded-full bg-red-500" style={{ width: validTelemetry.length > 0 ? `${(validTelemetry.filter((item) => (item.latestTelemetry?.temperature || 0) >= 80).length / validTelemetry.length) * 100}%` : '0%' }} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Vibration Analysis</CardTitle>
            <CardDescription>Equipment vibration levels</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm">Normal (&lt; 1.0 mm/s)</span>
                <span className="text-sm font-medium">
                  {validTelemetry.filter((item) => (item.latestTelemetry?.vibration || 0) < 1.0).length} units
                </span>
              </div>
              <div className="h-2 rounded-full bg-green-500" style={{ width: validTelemetry.length > 0 ? `${(validTelemetry.filter((item) => (item.latestTelemetry?.vibration || 0) < 1.0).length / validTelemetry.length) * 100}%` : '0%' }} />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm">Acceptable (1.0-1.5 mm/s)</span>
                <span className="text-sm font-medium">
                  {validTelemetry.filter((item) => {
                    const vib = item.latestTelemetry?.vibration || 0
                    return vib >= 1.0 && vib < 1.5
                  }).length} units
                </span>
              </div>
              <div className="h-2 rounded-full bg-blue-500" style={{ width: validTelemetry.length > 0 ? `${(validTelemetry.filter((item) => {
                const vib = item.latestTelemetry?.vibration || 0
                return vib >= 1.0 && vib < 1.5
              }).length / validTelemetry.length) * 100}%` : '0%' }} />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm">Warning (1.5-2.5 mm/s)</span>
                <span className="text-sm font-medium">
                  {validTelemetry.filter((item) => {
                    const vib = item.latestTelemetry?.vibration || 0
                    return vib >= 1.5 && vib < 2.5
                  }).length} units
                </span>
              </div>
              <div className="h-2 rounded-full bg-yellow-500" style={{ width: validTelemetry.length > 0 ? `${(validTelemetry.filter((item) => {
                const vib = item.latestTelemetry?.vibration || 0
                return vib >= 1.5 && vib < 2.5
              }).length / validTelemetry.length) * 100}%` : '0%' }} />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm">Critical (&gt; 2.5 mm/s)</span>
                <span className="text-sm font-medium">
                  {validTelemetry.filter((item) => (item.latestTelemetry?.vibration || 0) >= 2.5).length} units
                </span>
              </div>
              <div className="h-2 rounded-full bg-red-500" style={{ width: validTelemetry.length > 0 ? `${(validTelemetry.filter((item) => (item.latestTelemetry?.vibration || 0) >= 2.5).length / validTelemetry.length) * 100}%` : '0%' }} />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
