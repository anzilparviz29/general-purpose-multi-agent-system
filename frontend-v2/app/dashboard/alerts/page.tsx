import { AlertTriangle, AlertCircle, Info, CheckCircle2 } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export default function AlertsPage() {
  const alerts = [
    {
      id: "ALT-2025-145",
      type: "Critical",
      title: "Servo Motor J3 - High Temperature",
      equipment: "RA-03",
      location: "Line A - Assembly",
      description: "Servo motor J3 temperature exceeding 80°C threshold",
      timestamp: "2025-11-30T14:23:00",
      temperature: 82,
      threshold: 75,
      recommendation: "Immediate inspection and coolant check required",
      status: "Active",
    },
    {
      id: "ALT-2025-144",
      type: "Warning",
      title: "Elevated Vibration Detected",
      equipment: "RA-07",
      location: "Line B - Welding",
      description: "Servo motor J1 showing abnormal vibration patterns",
      timestamp: "2025-11-30T13:45:00",
      vibration: 1.8,
      threshold: 1.5,
      recommendation: "Schedule maintenance within 48 hours",
      status: "Acknowledged",
    },
    {
      id: "ALT-2025-143",
      type: "Info",
      title: "Scheduled Maintenance Due",
      equipment: "RA-12",
      location: "Line C - Packaging",
      description: "Preventive maintenance scheduled for next week",
      timestamp: "2025-11-30T10:00:00",
      recommendation: "Coordinate with maintenance team for downtime window",
      status: "Scheduled",
    },
    {
      id: "ALT-2025-142",
      type: "Warning",
      title: "Power Consumption Spike",
      equipment: "RA-21",
      location: "Line A - Assembly",
      description: "25% increase in power consumption detected",
      timestamp: "2025-11-30T09:15:00",
      power: 15.5,
      threshold: 12.4,
      recommendation: "Check for mechanical resistance or alignment issues",
      status: "Investigating",
    },
    {
      id: "ALT-2025-141",
      type: "Resolved",
      title: "Cycle Time Anomaly",
      equipment: "RA-15",
      location: "Line D - Quality Check",
      description: "Cycle time exceeded normal range by 15%",
      timestamp: "2025-11-29T16:30:00",
      recommendation: "Sensor recalibration completed",
      status: "Resolved",
    },
  ]

  const getAlertIcon = (type: string) => {
    switch (type) {
      case "Critical":
        return <AlertTriangle className="h-5 w-5 text-red-500" />
      case "Warning":
        return <AlertCircle className="h-5 w-5 text-yellow-500" />
      case "Info":
        return <Info className="h-5 w-5 text-blue-500" />
      case "Resolved":
        return <CheckCircle2 className="h-5 w-5 text-green-500" />
      default:
        return <Info className="h-5 w-5" />
    }
  }

  const getAlertVariant = (type: string) => {
    switch (type) {
      case "Critical":
        return "destructive"
      case "Warning":
        return "default"
      case "Info":
        return "secondary"
      case "Resolved":
        return "outline"
      default:
        return "secondary"
    }
  }

  const getStatusVariant = (status: string) => {
    switch (status) {
      case "Active":
        return "destructive"
      case "Acknowledged":
        return "default"
      case "Investigating":
        return "default"
      case "Scheduled":
        return "secondary"
      case "Resolved":
        return "outline"
      default:
        return "secondary"
    }
  }

  const criticalAlerts = alerts.filter((a) => a.type === "Critical")
  const warningAlerts = alerts.filter((a) => a.type === "Warning")
  const infoAlerts = alerts.filter((a) => a.type === "Info")
  const resolvedAlerts = alerts.filter((a) => a.type === "Resolved")

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Alerts & Notifications</h1>
          <p className="text-muted-foreground">
            System-wide alerts and predictive maintenance notifications
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Critical</CardTitle>
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{criticalAlerts.length}</div>
            <p className="text-muted-foreground text-xs">Requires immediate action</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Warnings</CardTitle>
            <AlertCircle className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{warningAlerts.length}</div>
            <p className="text-muted-foreground text-xs">Monitor closely</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Info</CardTitle>
            <Info className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{infoAlerts.length}</div>
            <p className="text-muted-foreground text-xs">Scheduled events</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Resolved</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{resolvedAlerts.length}</div>
            <p className="text-muted-foreground text-xs">Last 24 hours</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="all" className="w-full">
        <TabsList>
          <TabsTrigger value="all">All Alerts</TabsTrigger>
          <TabsTrigger value="critical">Critical</TabsTrigger>
          <TabsTrigger value="warning">Warning</TabsTrigger>
          <TabsTrigger value="resolved">Resolved</TabsTrigger>
        </TabsList>
        <TabsContent value="all" className="space-y-4">
          {alerts.map((alert) => (
            <Card key={alert.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    {getAlertIcon(alert.type)}
                    <div className="space-y-1">
                      <CardTitle className="text-lg">{alert.title}</CardTitle>
                      <CardDescription>
                        {alert.equipment} • {alert.location}
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={getAlertVariant(alert.type)}>{alert.type}</Badge>
                    <Badge variant={getStatusVariant(alert.status)}>{alert.status}</Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm">{alert.description}</p>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-1">
                    <p className="text-muted-foreground text-xs">Alert ID</p>
                    <p className="text-sm font-mono">{alert.id}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-muted-foreground text-xs">Timestamp</p>
                    <p className="text-sm">
                      {new Date(alert.timestamp).toLocaleString("en-US", {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
                {alert.temperature && (
                  <div className="rounded-lg border p-3">
                    <p className="text-muted-foreground text-sm">Temperature Reading</p>
                    <p className="text-lg font-semibold">
                      {alert.temperature}°C (Threshold: {alert.threshold}°C)
                    </p>
                  </div>
                )}
                {alert.vibration && (
                  <div className="rounded-lg border p-3">
                    <p className="text-muted-foreground text-sm">Vibration Level</p>
                    <p className="text-lg font-semibold">
                      {alert.vibration} mm/s (Threshold: {alert.threshold} mm/s)
                    </p>
                  </div>
                )}
                {alert.power && (
                  <div className="rounded-lg border p-3">
                    <p className="text-muted-foreground text-sm">Power Consumption</p>
                    <p className="text-lg font-semibold">
                      {alert.power} kW (Normal: {alert.threshold} kW)
                    </p>
                  </div>
                )}
                <div className="rounded-lg bg-muted p-3">
                  <p className="text-sm font-medium">Recommendation</p>
                  <p className="text-muted-foreground text-sm">{alert.recommendation}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>
        <TabsContent value="critical" className="space-y-4">
          {criticalAlerts.map((alert) => (
            <Card key={alert.id} className="border-red-200 dark:border-red-900">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    {getAlertIcon(alert.type)}
                    <div className="space-y-1">
                      <CardTitle className="text-lg">{alert.title}</CardTitle>
                      <CardDescription>
                        {alert.equipment} • {alert.location}
                      </CardDescription>
                    </div>
                  </div>
                  <Badge variant={getStatusVariant(alert.status)}>{alert.status}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm">{alert.description}</p>
                {alert.temperature && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-3 dark:border-red-900 dark:bg-red-950">
                    <p className="text-sm font-medium text-red-900 dark:text-red-100">
                      Temperature: {alert.temperature}°C (Critical threshold: {alert.threshold}°C)
                    </p>
                  </div>
                )}
                <div className="rounded-lg bg-muted p-3">
                  <p className="text-sm font-medium">Immediate Action Required</p>
                  <p className="text-muted-foreground text-sm">{alert.recommendation}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>
        <TabsContent value="warning" className="space-y-4">
          {warningAlerts.map((alert) => (
            <Card key={alert.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    {getAlertIcon(alert.type)}
                    <div className="space-y-1">
                      <CardTitle className="text-lg">{alert.title}</CardTitle>
                      <CardDescription>
                        {alert.equipment} • {alert.location}
                      </CardDescription>
                    </div>
                  </div>
                  <Badge variant={getStatusVariant(alert.status)}>{alert.status}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm">{alert.description}</p>
                <div className="rounded-lg bg-muted p-3">
                  <p className="text-sm font-medium">Recommendation</p>
                  <p className="text-muted-foreground text-sm">{alert.recommendation}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>
        <TabsContent value="resolved" className="space-y-4">
          {resolvedAlerts.map((alert) => (
            <Card key={alert.id} className="opacity-75">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    {getAlertIcon(alert.type)}
                    <div className="space-y-1">
                      <CardTitle className="text-lg">{alert.title}</CardTitle>
                      <CardDescription>
                        {alert.equipment} • {alert.location}
                      </CardDescription>
                    </div>
                  </div>
                  <Badge variant="outline">Resolved</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm">{alert.description}</p>
                <div className="rounded-lg bg-muted p-3">
                  <p className="text-sm font-medium">Resolution</p>
                  <p className="text-muted-foreground text-sm">{alert.recommendation}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  )
}
