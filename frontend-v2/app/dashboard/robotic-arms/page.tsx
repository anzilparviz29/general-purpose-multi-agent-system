import { Bot, Thermometer, Activity, Clock, AlertTriangle, CheckCircle } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export default function RoboticArmsPage() {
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

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Robotic Arms</h1>
          <p className="text-muted-foreground">
            Monitor and manage all robotic arms across production lines
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Arms</CardTitle>
            <Bot className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">24</div>
            <p className="text-muted-foreground text-xs">Across 4 production lines</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Operational</CardTitle>
            <CheckCircle className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">22</div>
            <p className="text-muted-foreground text-xs">91.7% uptime</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Critical Alerts</CardTitle>
            <AlertTriangle className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">1</div>
            <p className="text-muted-foreground text-xs">Requires immediate attention</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Temperature</CardTitle>
            <Thermometer className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">48°C</div>
            <p className="text-muted-foreground text-xs">Within normal range</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4">
        {roboticArms.map((arm) => (
          <Card key={arm.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <CardTitle className="flex items-center gap-2">
                    <Bot className="h-5 w-5" />
                    {arm.name} ({arm.id})
                  </CardTitle>
                  <CardDescription>{arm.line}</CardDescription>
                </div>
                <Badge variant={getStatusVariant(arm.status)}>{arm.status}</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="overview" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="servos">Servo Motors</TabsTrigger>
                  <TabsTrigger value="maintenance">Maintenance</TabsTrigger>
                </TabsList>
                <TabsContent value="overview" className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground text-sm">Health</span>
                        <span className="text-sm font-medium">{arm.health}%</span>
                      </div>
                      <Progress value={arm.health} className={getHealthColor(arm.health)} />
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Thermometer className="text-muted-foreground h-4 w-4" />
                        <span className="text-sm font-medium">Temperature</span>
                      </div>
                      <p className="text-2xl font-bold">{arm.temperature}°C</p>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Activity className="text-muted-foreground h-4 w-4" />
                        <span className="text-sm font-medium">Vibration</span>
                      </div>
                      <p className="text-2xl font-bold">{arm.vibration} mm/s</p>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Clock className="text-muted-foreground h-4 w-4" />
                        <span className="text-sm font-medium">Cycles</span>
                      </div>
                      <p className="text-2xl font-bold">{arm.cycles.toLocaleString()}</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground text-sm">Efficiency</span>
                      <span className="text-sm font-medium">{arm.efficiency}%</span>
                    </div>
                    <Progress value={arm.efficiency} />
                  </div>
                </TabsContent>
                <TabsContent value="servos" className="space-y-4">
                  <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                    {arm.servos.map((servo) => (
                      <div
                        key={servo.joint}
                        className="flex items-center justify-between rounded-lg border p-3"
                      >
                        <div className="space-y-1">
                          <p className="text-sm font-medium">{servo.joint}</p>
                          <p className="text-muted-foreground text-xs">
                            {servo.temp}°C
                          </p>
                        </div>
                        <Badge variant={getStatusVariant(servo.status)} className="text-xs">
                          {servo.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </TabsContent>
                <TabsContent value="maintenance" className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <p className="text-sm font-medium">Last Maintenance</p>
                      <p className="text-muted-foreground text-sm">
                        {new Date(arm.lastMaintenance).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })}
                      </p>
                    </div>
                    <div className="space-y-2">
                      <p className="text-sm font-medium">Next Scheduled</p>
                      <p className="text-muted-foreground text-sm">
                        {new Date(arm.nextMaintenance).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })}
                      </p>
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
