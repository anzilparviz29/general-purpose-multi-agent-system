"use client"

import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Thermometer, Activity, Gauge, RotateCw, AlertTriangle, TrendingUp, Calendar } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { TelemetryTable } from "@/components/telemetry-table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export default function ServoMotorDetailPage() {
  const params = useParams()
  const router = useRouter()
  const armId = params.id as string
  const servoId = params.servoId as string

  // Mock data - in real app, fetch based on armId and servoId
  const servoDetails = {
    "J1": {
      id: "J1",
      name: "J1 - Base Rotation",
      armId: "RA-01",
      armName: "Assembly Arm Alpha",
      temp: 41,
      status: "Healthy",
      position: 45.2,
      load: 68,
      cycles: 45231,
      voltage: 24.1,
      current: 2.8,
      torque: 15.2,
      speed: 120,
      specifications: {
        maxTorque: "20 Nm",
        maxSpeed: "180 RPM",
        ratedVoltage: "24V DC",
        ratedCurrent: "3.5A",
        encoderResolution: "4096 ppr",
        gearRatio: "100:1",
      },
      maintenance: {
        lastService: "2025-11-15",
        nextService: "2025-12-15",
        totalDowntime: "2.5 hours",
        mtbf: "8760 hours",
      },
      alerts: [
        { date: "2025-11-28", severity: "Info", message: "Position variance within acceptable range", resolved: true },
      ],
      temperatureHistory: [
        { time: "00:00", value: 38 },
        { time: "02:00", value: 39 },
        { time: "04:00", value: 40 },
        { time: "06:00", value: 41 },
        { time: "08:00", value: 42 },
        { time: "10:00", value: 41 },
        { time: "12:00", value: 41 },
      ],
      loadHistory: [
        { time: "00:00", value: 65 },
        { time: "02:00", value: 67 },
        { time: "04:00", value: 66 },
        { time: "06:00", value: 68 },
        { time: "08:00", value: 70 },
        { time: "10:00", value: 69 },
        { time: "12:00", value: 68 },
      ],
    },
    "J3": {
      id: "J3",
      name: "J3 - Elbow",
      armId: "RA-03",
      armName: "Assembly Arm Charlie",
      temp: 82,
      status: "Critical",
      position: 35.7,
      load: 92,
      cycles: 52140,
      voltage: 23.8,
      current: 3.4,
      torque: 18.5,
      speed: 95,
      specifications: {
        maxTorque: "20 Nm",
        maxSpeed: "180 RPM",
        ratedVoltage: "24V DC",
        ratedCurrent: "3.5A",
        encoderResolution: "4096 ppr",
        gearRatio: "100:1",
      },
      maintenance: {
        lastService: "2025-10-20",
        nextService: "2025-11-30",
        totalDowntime: "8.5 hours",
        mtbf: "7320 hours",
      },
      alerts: [
        { date: "2025-11-30", severity: "Critical", message: "Temperature exceeding safe limits (82°C)", resolved: false },
        { date: "2025-11-29", severity: "Warning", message: "Load consistently above 90%", resolved: false },
        { date: "2025-11-28", severity: "Warning", message: "Vibration levels elevated", resolved: false },
      ],
      temperatureHistory: [
        { time: "00:00", value: 72 },
        { time: "02:00", value: 75 },
        { time: "04:00", value: 78 },
        { time: "06:00", value: 80 },
        { time: "08:00", value: 82 },
        { time: "10:00", value: 83 },
        { time: "12:00", value: 82 },
      ],
      loadHistory: [
        { time: "00:00", value: 85 },
        { time: "02:00", value: 88 },
        { time: "04:00", value: 90 },
        { time: "06:00", value: 92 },
        { time: "08:00", value: 93 },
        { time: "10:00", value: 92 },
        { time: "12:00", value: 92 },
      ],
    },
  }

  // Find servo by matching the ID from the URL (J1, J2, etc.)
  const servo = Object.values(servoDetails).find(s => s.id === servoId)

  if (!servo) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Card className="w-96">
          <CardHeader>
            <CardTitle>Servo Motor Not Found</CardTitle>
            <CardDescription>The requested servo motor could not be found.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => router.push(`/dashboard/robotic-arms/${armId}`)} className="w-full">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Robotic Arm
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push(`/dashboard/robotic-arms/${armId}`)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{servo.name}</h1>
            <p className="text-muted-foreground mt-1">{servo.armName} • {servo.id}</p>
          </div>
        </div>
        <Badge 
          variant={servo.status === "Critical" ? "destructive" : servo.status === "Warning" ? "default" : "outline"}
          className={`text-base px-4 py-2 ${servo.status === "Warning" ? "bg-yellow-500 text-white hover:bg-yellow-600" : ""}`}
        >
          {servo.status}
        </Badge>
      </div>

      {/* Real-time Metrics Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Temperature</CardTitle>
            <Thermometer className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{servo.temp}°C</div>
            <p className={`text-xs mt-2 ${servo.temp > 75 ? "text-destructive" : "text-muted-foreground"}`}>
              {servo.temp > 75 ? "Above safe limit" : "Within normal range"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Load</CardTitle>
            <Gauge className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{servo.load}%</div>
            <Progress value={servo.load} className="mt-2 h-2" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Position</CardTitle>
            <RotateCw className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{servo.position}°</div>
            <p className="text-muted-foreground text-xs mt-2">Current angle</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Cycles</CardTitle>
            <Activity className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{servo.cycles.toLocaleString()}</div>
            <p className="text-muted-foreground text-xs mt-2">Total operations</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Operational Data */}
        <Card>
          <CardHeader>
            <CardTitle>Operational Data</CardTitle>
            <CardDescription>Current operating parameters</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Voltage</p>
                <p className="text-lg font-bold">{servo.voltage}V</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Current</p>
                <p className="text-lg font-bold">{servo.current}A</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Torque</p>
                <p className="text-lg font-bold">{servo.torque} Nm</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Speed</p>
                <p className="text-lg font-bold">{servo.speed} RPM</p>
              </div>
            </div>
            <Separator />
            <div className="space-y-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Load Percentage</span>
                  <span className="font-semibold">{servo.load}%</span>
                </div>
                <Progress 
                  value={servo.load} 
                  className={`h-2 ${
                    servo.load >= 90 ? "[&>*]:bg-red-500" : 
                    servo.load >= 75 ? "[&>*]:bg-yellow-500" : 
                    "[&>*]:bg-green-500"
                  }`}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Technical Specifications */}
        <Card>
          <CardHeader>
            <CardTitle>Technical Specifications</CardTitle>
            <CardDescription>Motor specifications and ratings</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Max Torque</span>
                <span className="font-medium">{servo.specifications.maxTorque}</span>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Max Speed</span>
                <span className="font-medium">{servo.specifications.maxSpeed}</span>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Rated Voltage</span>
                <span className="font-medium">{servo.specifications.ratedVoltage}</span>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Rated Current</span>
                <span className="font-medium">{servo.specifications.ratedCurrent}</span>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Encoder Resolution</span>
                <span className="font-medium">{servo.specifications.encoderResolution}</span>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Gear Ratio</span>
                <span className="font-medium">{servo.specifications.gearRatio}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Performance Metrics */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Temperature Trend */}
        <Card>
          <CardHeader>
            <CardTitle>Temperature Trend (24h)</CardTitle>
            <CardDescription>Temperature readings over the last 24 hours</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {servo.temperatureHistory.map((entry, index) => (
                <div key={index}>
                  {index > 0 && <Separator className="my-3" />}
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">{entry.time}</span>
                    <div className="flex items-center gap-3">
                      <Progress 
                        value={entry.value} 
                        className={`h-2 w-32 ${
                          entry.value > 75 ? "[&>*]:bg-red-500" : 
                          entry.value > 60 ? "[&>*]:bg-yellow-500" : 
                          "[&>*]:bg-green-500"
                        }`}
                      />
                      <span className="font-medium text-sm w-12 text-right">{entry.value}°C</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Load Trend */}
        <Card>
          <CardHeader>
            <CardTitle>Load Trend (24h)</CardTitle>
            <CardDescription>Load percentage readings over the last 24 hours</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {servo.loadHistory.map((entry, index) => (
                <div key={index}>
                  {index > 0 && <Separator className="my-3" />}
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">{entry.time}</span>
                    <div className="flex items-center gap-3">
                      <Progress 
                        value={entry.value} 
                        className={`h-2 w-32 ${
                          entry.value >= 90 ? "[&>*]:bg-red-500" : 
                          entry.value >= 75 ? "[&>*]:bg-yellow-500" : 
                          "[&>*]:bg-green-500"
                        }`}
                      />
                      <span className="font-medium text-sm w-12 text-right">{entry.value}%</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Maintenance Info */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Last Service</CardTitle>
            <Calendar className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold">
              {new Date(servo.maintenance.lastService).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
              })}
            </div>
            <p className="text-muted-foreground text-xs mt-1">
              {Math.floor((new Date().getTime() - new Date(servo.maintenance.lastService).getTime()) / (1000 * 60 * 60 * 24))} days ago
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Next Service</CardTitle>
            <Calendar className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold">
              {new Date(servo.maintenance.nextService).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
              })}
            </div>
            <p className="text-muted-foreground text-xs mt-1">
              In {Math.ceil((new Date(servo.maintenance.nextService).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))} days
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Downtime</CardTitle>
            <TrendingUp className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold">{servo.maintenance.totalDowntime}</div>
            <p className="text-muted-foreground text-xs mt-1">This year</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">MTBF</CardTitle>
            <TrendingUp className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold">{servo.maintenance.mtbf}</div>
            <p className="text-muted-foreground text-xs mt-1">Mean time between failures</p>
          </CardContent>
        </Card>
      </div>

      {/* Active Alerts */}
      <Card>
        <CardHeader>
          <CardTitle>Active Alerts</CardTitle>
          <CardDescription>Current alerts and notifications for this servo motor</CardDescription>
        </CardHeader>
        <CardContent>
          {servo.alerts.filter(a => !a.resolved).length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-500/10 mb-4">
                <TrendingUp className="h-6 w-6 text-green-500" />
              </div>
              <p className="font-medium">No Active Alerts</p>
              <p className="text-sm text-muted-foreground mt-1">This servo motor is operating normally</p>
            </div>
          ) : (
            <div className="space-y-4">
              {servo.alerts.filter(a => !a.resolved).map((alert, index) => (
                <div 
                  key={index}
                  className={`rounded-lg border p-4 ${
                    alert.severity === "Critical" ? "border-destructive/30 bg-destructive/5" :
                    alert.severity === "Warning" ? "border-yellow-500/30 bg-yellow-500/5" :
                    "border-blue-500/30 bg-blue-500/5"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <AlertTriangle className={`h-5 w-5 shrink-0 mt-0.5 ${
                      alert.severity === "Critical" ? "text-destructive" :
                      alert.severity === "Warning" ? "text-yellow-500" :
                      "text-blue-500"
                    }`} />
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <Badge variant={
                          alert.severity === "Critical" ? "destructive" : 
                          alert.severity === "Warning" ? "default" : 
                          "outline"
                        }
                        className={alert.severity === "Warning" ? "bg-yellow-500 text-white hover:bg-yellow-600" : ""}
                        >
                          {alert.severity}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {new Date(alert.date).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      <p className="text-sm font-medium mt-2">{alert.message}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Telemetry Data Section */}
      <div className="col-span-full">
        <Tabs defaultValue="recent" className="w-full">
          <TabsList>
            <TabsTrigger value="recent">Recent Telemetry</TabsTrigger>
            <TabsTrigger value="all">All Readings</TabsTrigger>
          </TabsList>
          <TabsContent value="recent" className="mt-4">
            <TelemetryTable servoMotorId={servoId} limit={50} />
          </TabsContent>
          <TabsContent value="all" className="mt-4">
            <TelemetryTable servoMotorId={servoId} limit={200} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
