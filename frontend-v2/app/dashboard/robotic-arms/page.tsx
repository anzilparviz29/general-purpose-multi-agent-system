"use client"

import { useRouter } from "next/navigation"
import { Bot, Thermometer, Activity, Clock, AlertCircle, CheckCircle, AlertTriangle } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { DynamicFormDialog } from "@/components/dynamic-form-dialog"
import { roboticArmFormConfig } from "@/components/form-configs"

export default function RoboticArmsPage() {
  const router = useRouter()
  
  const handleAddRoboticArm = (formData: Record<string, string>) => {
    // Handle the new robotic arm data
    // In a real application, this would make an API call
    console.log("New robotic arm added:", formData)
    // You could also update local state, trigger a refetch, etc.
  }
  
  const roboticArms = [
    {
      id: "RA-01",
      name: "Assembly Arm Alpha",
      status: "Healthy",
      health: 98,
      temperature: 42,
      vibration: 0.5,
      cycles: 45231,
      efficiency: 96,
      line: "Line A - Assembly",
      lastMaintenance: "2025-11-15",
      nextMaintenance: "2025-12-15",
      servos: [
        { joint: "J1", temp: 41, status: "Healthy" },
        { joint: "J2", temp: 43, status: "Healthy" },
        { joint: "J3", temp: 42, status: "Healthy" },
        { joint: "J4", temp: 40, status: "Healthy" },
        { joint: "J5", temp: 42, status: "Healthy" },
        { joint: "J6", temp: 39, status: "Healthy" },
      ],
    },
    {
      id: "RA-03",
      name: "Assembly Arm Charlie",
      status: "Critical",
      health: 45,
      temperature: 82,
      vibration: 3.2,
      cycles: 52140,
      efficiency: 62,
      line: "Line A - Assembly",
      lastMaintenance: "2025-10-20",
      nextMaintenance: "2025-11-30",
      servos: [
        { joint: "J1", temp: 78, status: "Warning" },
        { joint: "J2", temp: 81, status: "Warning" },
        { joint: "J3", temp: 82, status: "Critical" },
        { joint: "J4", temp: 79, status: "Warning" },
        { joint: "J5", temp: 77, status: "Warning" },
        { joint: "J6", temp: 80, status: "Warning" },
      ],
    },
    {
      id: "RA-07",
      name: "Welding Arm Beta",
      status: "Degrading",
      health: 72,
      temperature: 68,
      vibration: 1.8,
      cycles: 48923,
      efficiency: 78,
      line: "Line B - Welding",
      lastMaintenance: "2025-11-01",
      nextMaintenance: "2025-12-01",
      servos: [
        { joint: "J1", temp: 68, status: "Degrading" },
        { joint: "J2", temp: 65, status: "Warning" },
        { joint: "J3", temp: 63, status: "Healthy" },
        { joint: "J4", temp: 66, status: "Warning" },
        { joint: "J5", temp: 67, status: "Warning" },
        { joint: "J6", temp: 64, status: "Healthy" },
      ],
    },
    {
      id: "RA-12",
      name: "Packaging Arm Delta",
      status: "Scheduled",
      health: 88,
      temperature: 45,
      vibration: 0.8,
      cycles: 41205,
      efficiency: 91,
      line: "Line C - Packaging",
      lastMaintenance: "2025-11-10",
      nextMaintenance: "2025-12-05",
      servos: [
        { joint: "J1", temp: 44, status: "Healthy" },
        { joint: "J2", temp: 46, status: "Healthy" },
        { joint: "J3", temp: 45, status: "Healthy" },
        { joint: "J4", temp: 43, status: "Healthy" },
        { joint: "J5", temp: 47, status: "Healthy" },
        { joint: "J6", temp: 44, status: "Healthy" },
      ],
    },
    {
      id: "RA-15",
      name: "QC Arm Echo",
      status: "Healthy",
      health: 95,
      temperature: 42,
      vibration: 0.6,
      cycles: 38742,
      efficiency: 94,
      line: "Line D - Quality Check",
      lastMaintenance: "2025-11-20",
      nextMaintenance: "2025-12-20",
      servos: [
        { joint: "J1", temp: 42, status: "Healthy" },
        { joint: "J2", temp: 41, status: "Healthy" },
        { joint: "J3", temp: 43, status: "Healthy" },
        { joint: "J4", temp: 40, status: "Healthy" },
        { joint: "J5", temp: 42, status: "Healthy" },
        { joint: "J6", temp: 41, status: "Healthy" },
      ],
    },
    {
      id: "RA-21",
      name: "Assembly Arm Foxtrot",
      status: "Healthy",
      health: 92,
      temperature: 44,
      vibration: 0.7,
      cycles: 43891,
      efficiency: 93,
      line: "Line A - Assembly",
      lastMaintenance: "2025-11-18",
      nextMaintenance: "2025-12-18",
      servos: [
        { joint: "J1", temp: 43, status: "Healthy" },
        { joint: "J2", temp: 45, status: "Healthy" },
        { joint: "J3", temp: 44, status: "Healthy" },
        { joint: "J4", temp: 42, status: "Healthy" },
        { joint: "J5", temp: 46, status: "Healthy" },
        { joint: "J6", temp: 43, status: "Healthy" },
      ],
    },
  ]

  const getStatusVariant = (status: string) => {
    switch (status) {
      case "Critical":
        return "destructive"
      case "Degrading":
        return "default"
      case "Warning":
        return "default"
      case "Scheduled":
        return "secondary"
      case "Healthy":
        return "outline"
      default:
        return "outline"
    }
  }

  const getHealthColor = (health: number) => {
    if (health >= 85) return "bg-green-500"
    if (health >= 70) return "bg-yellow-500"
    if (health >= 50) return "bg-orange-500"
    return "bg-red-500"
  }

  const totalArms = roboticArms.length
  const operationalArms = roboticArms.filter(arm => arm.status === "Healthy" || arm.status === "Scheduled").length
  const criticalAlerts = roboticArms.filter(arm => arm.status === "Critical").length
  const avgTemperature = Math.round(roboticArms.reduce((sum, arm) => sum + arm.temperature, 0) / roboticArms.length)

  return (
    <div className="flex flex-col gap-6">
      {/* Header with Add Button */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Robotic Arms</h1>
          <p className="text-muted-foreground">Monitor and manage all robotic arms across production lines</p>
        </div>
        <DynamicFormDialog 
          config={roboticArmFormConfig} 
          onSubmit={handleAddRoboticArm} 
        />
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Arms</CardTitle>
            <Bot className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalArms}</div>
            <p className="text-muted-foreground text-xs">Across 4 production lines</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Operational</CardTitle>
            <CheckCircle className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{operationalArms}</div>
            <p className="text-muted-foreground text-xs">
              {Math.round((operationalArms / totalArms) * 100)}% uptime
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Critical Alerts</CardTitle>
            <AlertTriangle className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{criticalAlerts}</div>
            <p className="text-muted-foreground text-xs">
              {criticalAlerts > 0 ? "Requires immediate attention" : "All systems normal"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Temperature</CardTitle>
            <Thermometer className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{avgTemperature}°C</div>
            <p className="text-muted-foreground text-xs">Within normal range</p>
          </CardContent>
        </Card>
      </div>

      {/* Robotic Arms Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {roboticArms.map((arm) => (
        <Card 
          key={arm.id} 
          className="flex flex-col cursor-pointer transition-all hover:shadow-lg hover:border-primary/50"
          onClick={() => router.push(`/dashboard/robotic-arms/${arm.id}`)}
        >
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                  <Bot className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <CardTitle className="text-base truncate">
                    {arm.name} ({arm.id})
                  </CardTitle>
                  <CardDescription className="text-xs mt-0.5">{arm.line}</CardDescription>
                </div>
              </div>
              <Badge 
                variant={arm.status === "Critical" ? "destructive" : arm.status === "Degrading" ? "default" : "outline"}
                className={`shrink-0 ${arm.status === "Degrading" ? "bg-yellow-500 text-white hover:bg-yellow-600" : ""}`}
              >
                {arm.status}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="flex-1 space-y-4">
            {/* Health Progress */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium">Health</span>
                <span className="font-semibold">{arm.health}%</span>
              </div>
              <Progress 
                value={arm.health} 
                className={`h-2 ${
                  arm.health >= 85 ? "[&>*]:bg-green-500" : 
                  arm.health >= 70 ? "[&>*]:bg-yellow-500" : 
                  arm.health >= 50 ? "[&>*]:bg-orange-500" : 
                  "[&>*]:bg-red-500"
                }`}
              />
            </div>

            {/* Key Metrics Grid */}
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Thermometer className="h-3.5 w-3.5" />
                  <span className="text-[10px] font-medium">Temperature</span>
                </div>
                <p className="text-xl font-bold">{arm.temperature}°C</p>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Activity className="h-3.5 w-3.5" />
                  <span className="text-[10px] font-medium">Vibration</span>
                </div>
                <p className="text-xl font-bold">{arm.vibration} mm/s</p>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Clock className="h-3.5 w-3.5" />
                  <span className="text-[10px] font-medium">Cycles</span>
                </div>
                <p className="text-xl font-bold">{arm.cycles.toLocaleString()}</p>
              </div>
            </div>

            {/* Efficiency Progress */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium">Efficiency</span>
                <span className="font-semibold">{arm.efficiency}%</span>
              </div>
              <Progress value={arm.efficiency} className="h-2" />
            </div>

            {/* Critical Servo Alert */}
            {arm.servos.some(s => s.status === "Critical" || s.status === "Warning") && (
              <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
                <AlertCircle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                <div className="flex-1 space-y-1">
                  <p className="text-xs font-medium text-destructive">
                    {arm.servos.filter(s => s.status === "Critical").length} Critical Servo{arm.servos.filter(s => s.status === "Critical").length !== 1 ? "s" : ""}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    {arm.servos.filter(s => s.status === "Critical" || s.status === "Warning")
                      .map(s => s.joint).join(", ")}
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      ))}
      </div>
    </div>
  )
}
