"use client"

import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Bot, Thermometer, Activity, Clock, Calendar, AlertTriangle, TrendingUp, Wrench, CheckCircle } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { DynamicFormDialog } from "@/components/dynamic-form-dialog"
import { servoMotorFormConfig } from "@/components/form-configs"

export default function RoboticArmDetailPage() {
  const params = useParams()
  const router = useRouter()
  const armId = params.id as string

  const handleAddServoMotor = async (formData: Record<string, string>) => {
    console.log("Adding servo motor to arm:", armId, formData)
    // In real app, make API call to add servo motor
    // await fetch(`/api/robotic-arms/${armId}/servos`, {
    //   method: 'POST',
    //   body: JSON.stringify(formData)
    // })
  }

  // Mock data - in real app, fetch based on armId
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
      location: "Building A, Floor 2, Station 3",
      manufacturer: "ACME Robotics",
      model: "AR-5000X",
      serialNumber: "SN-2023-001-RA01",
      installDate: "2023-01-15",
      lastMaintenance: "2025-11-15",
      nextMaintenance: "2025-12-15",
      operatingHours: 8760,
      powerConsumption: 3.2,
      servos: [
        { joint: "J1 - Base Rotation", temp: 41, status: "Healthy", position: 45.2, load: 68, cycles: 45231 },
        { joint: "J2 - Shoulder", temp: 43, status: "Healthy", position: 32.8, load: 72, cycles: 45231 },
        { joint: "J3 - Elbow", temp: 42, status: "Healthy", position: 28.5, load: 65, cycles: 45231 },
        { joint: "J4 - Wrist Roll", temp: 40, status: "Healthy", position: 90.0, load: 45, cycles: 45231 },
        { joint: "J5 - Wrist Pitch", temp: 42, status: "Healthy", position: 15.3, load: 50, cycles: 45231 },
        { joint: "J6 - Wrist Yaw", temp: 39, status: "Healthy", position: 0.0, load: 38, cycles: 45231 },
      ],
      maintenanceHistory: [
        { date: "2025-11-15", type: "Preventive", description: "Routine inspection and lubrication", technician: "John Smith", duration: "2 hours" },
        { date: "2025-10-10", type: "Corrective", description: "Replaced J2 bearing", technician: "Sarah Johnson", duration: "4 hours" },
        { date: "2025-09-15", type: "Preventive", description: "Routine inspection and lubrication", technician: "John Smith", duration: "2 hours" },
        { date: "2025-08-20", type: "Preventive", description: "Software update and calibration", technician: "Mike Davis", duration: "3 hours" },
      ],
      alerts: [
        { date: "2025-11-28", severity: "Info", message: "Scheduled maintenance due in 17 days", resolved: false },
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
      location: "Building A, Floor 2, Station 5",
      manufacturer: "ACME Robotics",
      model: "AR-5000X",
      serialNumber: "SN-2023-003-RA03",
      installDate: "2023-01-20",
      lastMaintenance: "2025-10-20",
      nextMaintenance: "2025-11-30",
      operatingHours: 9120,
      powerConsumption: 4.1,
      servos: [
        { joint: "J1 - Base Rotation", temp: 78, status: "Warning", position: 52.3, load: 85, cycles: 52140 },
        { joint: "J2 - Shoulder", temp: 81, status: "Warning", position: 41.2, load: 88, cycles: 52140 },
        { joint: "J3 - Elbow", temp: 82, status: "Critical", position: 35.7, load: 92, cycles: 52140 },
        { joint: "J4 - Wrist Roll", temp: 79, status: "Warning", position: 105.5, load: 78, cycles: 52140 },
        { joint: "J5 - Wrist Pitch", temp: 77, status: "Warning", position: 22.8, load: 82, cycles: 52140 },
        { joint: "J6 - Wrist Yaw", temp: 80, status: "Warning", position: 15.2, load: 75, cycles: 52140 },
      ],
      maintenanceHistory: [
        { date: "2025-10-20", type: "Preventive", description: "Routine inspection", technician: "John Smith", duration: "2 hours" },
        { date: "2025-09-15", type: "Corrective", description: "Replaced cooling fan", technician: "Sarah Johnson", duration: "3 hours" },
        { date: "2025-08-10", type: "Preventive", description: "Routine inspection and lubrication", technician: "Mike Davis", duration: "2 hours" },
      ],
      alerts: [
        { date: "2025-11-30", severity: "Critical", message: "J3 Elbow temperature exceeding safe limits (82°C)", resolved: false },
        { date: "2025-11-30", severity: "Warning", message: "Maintenance overdue by 1 day", resolved: false },
        { date: "2025-11-29", severity: "Warning", message: "Multiple servos showing elevated temperatures", resolved: false },
      ],
    },
  ]

  const arm = roboticArms.find(a => a.id === armId)

  if (!arm) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Card className="w-96">
          <CardHeader>
            <CardTitle>Robotic Arm Not Found</CardTitle>
            <CardDescription>The requested robotic arm could not be found.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => router.push("/dashboard/robotic-arms")} className="w-full">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Robotic Arms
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
          <Button variant="ghost" size="icon" onClick={() => router.push("/dashboard/robotic-arms")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{arm.name}</h1>
            <p className="text-muted-foreground mt-1">{arm.line} • {arm.location}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <DynamicFormDialog 
            config={servoMotorFormConfig} 
            onSubmit={handleAddServoMotor}
          />
          <Badge 
            variant={arm.status === "Critical" ? "destructive" : arm.status === "Degrading" ? "default" : "outline"}
            className={`text-base px-4 py-2 ${arm.status === "Degrading" ? "bg-yellow-500 text-white hover:bg-yellow-600" : ""}`}
          >
            {arm.status}
          </Badge>
        </div>
      </div>

      {/* Key Metrics Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Health Score</CardTitle>
            <TrendingUp className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{arm.health}%</div>
            <Progress 
              value={arm.health} 
              className={`mt-2 h-2 ${
                arm.health >= 85 ? "[&>*]:bg-green-500" : 
                arm.health >= 70 ? "[&>*]:bg-yellow-500" : 
                arm.health >= 50 ? "[&>*]:bg-orange-500" : 
                "[&>*]:bg-red-500"
              }`}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Temperature</CardTitle>
            <Thermometer className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{arm.temperature}°C</div>
            <p className="text-muted-foreground text-xs mt-2">
              {arm.temperature > 75 ? "Above normal" : "Within range"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Vibration</CardTitle>
            <Activity className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{arm.vibration} mm/s</div>
            <p className="text-muted-foreground text-xs mt-2">
              {arm.vibration > 2 ? "Elevated" : "Normal"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Efficiency</CardTitle>
            <Clock className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{arm.efficiency}%</div>
            <Progress value={arm.efficiency} className="mt-2 h-2" />
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="servos">Servo Motors</TabsTrigger>
          <TabsTrigger value="maintenance">Maintenance</TabsTrigger>
          <TabsTrigger value="alerts">Alerts</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {/* System Information */}
            <Card>
              <CardHeader>
                <CardTitle>System Information</CardTitle>
                <CardDescription>Technical specifications and details</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Model</p>
                    <p className="font-medium">{arm.model}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Manufacturer</p>
                    <p className="font-medium">{arm.manufacturer}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Serial Number</p>
                    <p className="font-medium">{arm.serialNumber}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Install Date</p>
                    <p className="font-medium">
                      {new Date(arm.installDate).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </p>
                  </div>
                </div>
                <Separator />
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Operating Hours</p>
                    <p className="font-medium">{arm.operatingHours.toLocaleString()} hrs</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Power Consumption</p>
                    <p className="font-medium">{arm.powerConsumption} kW</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Total Cycles</p>
                    <p className="font-medium">{arm.cycles.toLocaleString()}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Location</p>
                    <p className="font-medium text-sm">{arm.location}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Performance Metrics */}
            <Card>
              <CardHeader>
                <CardTitle>Performance Metrics</CardTitle>
                <CardDescription>Real-time operational data</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Health Score</span>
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
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Efficiency</span>
                    <span className="font-semibold">{arm.efficiency}%</span>
                  </div>
                  <Progress value={arm.efficiency} className="h-2" />
                </div>
                <Separator />
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Thermometer className="h-4 w-4 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">Temperature</p>
                    </div>
                    <p className="text-2xl font-bold">{arm.temperature}°C</p>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Activity className="h-4 w-4 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">Vibration</p>
                    </div>
                    <p className="text-2xl font-bold">{arm.vibration} mm/s</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="servos" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Servo Motor Status</CardTitle>
              <CardDescription>Detailed status for all 6 servo motors - click to view details</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {arm.servos.map((servo, index) => (
                  <div key={index}>
                    {index > 0 && <Separator className="my-4" />}
                    <div 
                      className="grid gap-4 md:grid-cols-2 cursor-pointer rounded-lg p-3 -m-3 transition-all hover:bg-accent"
                      onClick={() => {
                        const servoId = servo.joint.split(' ')[0] // Extract J1, J2, etc.
                        router.push(`/dashboard/robotic-arms/${armId}/servo/${servoId}`)
                      }}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <h4 className="font-semibold">{servo.joint}</h4>
                          <Badge 
                            variant={
                              servo.status === "Critical" ? "destructive" : 
                              servo.status === "Warning" || servo.status === "Degrading" ? "default" : 
                              "outline"
                            }
                            className={
                              servo.status === "Warning" || servo.status === "Degrading" 
                                ? "bg-yellow-500 text-white hover:bg-yellow-600" 
                                : ""
                            }
                          >
                            {servo.status}
                          </Badge>
                        </div>
                        <div className="grid grid-cols-2 gap-3 text-sm">
                          <div>
                            <p className="text-muted-foreground">Temperature</p>
                            <p className="font-medium text-lg">{servo.temp}°C</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Position</p>
                            <p className="font-medium text-lg">{servo.position}°</p>
                          </div>
                        </div>
                      </div>
                      <div className="space-y-3">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Load</span>
                            <span className="font-semibold">{servo.load}%</span>
                          </div>
                          <Progress value={servo.load} className="h-2" />
                        </div>
                        <div className="text-sm">
                          <p className="text-muted-foreground">Cycles</p>
                          <p className="font-medium">{servo.cycles.toLocaleString()}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="maintenance" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Last Maintenance</CardTitle>
                <Calendar className="text-muted-foreground h-4 w-4" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {new Date(arm.lastMaintenance).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })}
                </div>
                <p className="text-muted-foreground text-xs mt-1">
                  {Math.floor((new Date().getTime() - new Date(arm.lastMaintenance).getTime()) / (1000 * 60 * 60 * 24))} days ago
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Next Scheduled</CardTitle>
                <Wrench className="text-muted-foreground h-4 w-4" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {new Date(arm.nextMaintenance).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })}
                </div>
                <p className="text-muted-foreground text-xs mt-1">
                  In {Math.ceil((new Date(arm.nextMaintenance).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))} days
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Maintenance Count</CardTitle>
                <Wrench className="text-muted-foreground h-4 w-4" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{arm.maintenanceHistory.length}</div>
                <p className="text-muted-foreground text-xs mt-1">Total interventions</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Maintenance History</CardTitle>
              <CardDescription>Recent maintenance activities and interventions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {arm.maintenanceHistory.map((maintenance, index) => (
                  <div key={index}>
                    {index > 0 && <Separator className="my-4" />}
                    <div className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div className={`flex h-8 w-8 items-center justify-center rounded-full ${
                          maintenance.type === "Corrective" ? "bg-destructive/10" : "bg-primary/10"
                        }`}>
                          <Wrench className={`h-4 w-4 ${
                            maintenance.type === "Corrective" ? "text-destructive" : "text-primary"
                          }`} />
                        </div>
                        {index < arm.maintenanceHistory.length - 1 && (
                          <div className="w-0.5 flex-1 bg-border mt-2" style={{ minHeight: "40px" }} />
                        )}
                      </div>
                      <div className="flex-1 space-y-2 pb-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium">{maintenance.description}</p>
                            <p className="text-sm text-muted-foreground mt-1">
                              {new Date(maintenance.date).toLocaleDateString("en-US", {
                                year: "numeric",
                                month: "long",
                                day: "numeric",
                              })}
                            </p>
                          </div>
                          <Badge variant={maintenance.type === "Corrective" ? "destructive" : "outline"}>
                            {maintenance.type}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span>Technician: {maintenance.technician}</span>
                          <span>•</span>
                          <span>Duration: {maintenance.duration}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="alerts" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Active Alerts</CardTitle>
              <CardDescription>Current alerts and notifications for this robotic arm</CardDescription>
            </CardHeader>
            <CardContent>
              {arm.alerts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <CheckCircle className="h-12 w-12 text-green-500 mb-4" />
                  <p className="font-medium">No Active Alerts</p>
                  <p className="text-sm text-muted-foreground mt-1">This robotic arm is operating normally</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {arm.alerts.map((alert, index) => (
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
        </TabsContent>
      </Tabs>
    </div>
  )
}
