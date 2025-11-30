"use client"

import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Factory, TrendingUp, Activity, Clock, Zap, AlertTriangle, Gauge, Bot } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"

export default function ProductionLineDetailPage() {
  const params = useParams()
  const router = useRouter()
  const lineId = params.id as string

  // Mock data - in real app, fetch based on lineId
  const productionLines = {
    "line-a": {
      id: "line-a",
      name: "Line A - Assembly",
      status: "Active",
      description: "5 of 6 robotic arms operational",
      efficiency: 96,
      arms: 6,
      armsOperational: 5,
      output: 245,
      target: 250,
      defectRate: 0.8,
      uptime: 98.5,
      avgCycleTime: 45,
      energyConsumption: 125,
      location: "Building A, Floor 2",
      shift: "Day Shift",
      supervisor: "John Smith",
      roboticArms: [
        { id: "RA-01", name: "Assembly Arm Alpha", status: "Healthy", efficiency: 98 },
        { id: "RA-02", name: "Assembly Arm Beta", status: "Healthy", efficiency: 96 },
        { id: "RA-03", name: "Assembly Arm Gamma", status: "Warning", efficiency: 92 },
        { id: "RA-04", name: "Assembly Arm Delta", status: "Healthy", efficiency: 97 },
        { id: "RA-05", name: "Assembly Arm Epsilon", status: "Healthy", efficiency: 95 },
        { id: "RA-06", name: "Assembly Arm Zeta", status: "Offline", efficiency: 0 },
      ],
    },
    "line-b": {
      id: "line-b",
      name: "Line B - Welding",
      status: "Active",
      description: "4 of 4 robotic arms operational",
      efficiency: 88,
      arms: 4,
      armsOperational: 4,
      output: 180,
      target: 200,
      defectRate: 1.2,
      uptime: 95.2,
      avgCycleTime: 62,
      energyConsumption: 210,
      location: "Building A, Floor 3",
      shift: "Day Shift",
      supervisor: "Sarah Johnson",
      roboticArms: [
        { id: "WA-01", name: "Welding Arm Alpha", status: "Healthy", efficiency: 89 },
        { id: "WA-02", name: "Welding Arm Beta", status: "Healthy", efficiency: 88 },
        { id: "WA-03", name: "Welding Arm Gamma", status: "Warning", efficiency: 85 },
        { id: "WA-04", name: "Welding Arm Delta", status: "Healthy", efficiency: 90 },
      ],
    },
    "line-c": {
      id: "line-c",
      name: "Line C - Packaging",
      status: "Active",
      description: "8 of 8 robotic arms operational",
      efficiency: 92,
      arms: 8,
      armsOperational: 8,
      output: 420,
      target: 450,
      defectRate: 0.5,
      uptime: 99.1,
      avgCycleTime: 28,
      energyConsumption: 95,
      location: "Building B, Floor 1",
      shift: "Day Shift",
      supervisor: "Mike Davis",
      roboticArms: [
        { id: "PA-01", name: "Packaging Arm Alpha", status: "Healthy", efficiency: 93 },
        { id: "PA-02", name: "Packaging Arm Beta", status: "Healthy", efficiency: 92 },
        { id: "PA-03", name: "Packaging Arm Gamma", status: "Healthy", efficiency: 91 },
        { id: "PA-04", name: "Packaging Arm Delta", status: "Healthy", efficiency: 94 },
        { id: "PA-05", name: "Packaging Arm Epsilon", status: "Healthy", efficiency: 92 },
        { id: "PA-06", name: "Packaging Arm Zeta", status: "Healthy", efficiency: 93 },
        { id: "PA-07", name: "Packaging Arm Eta", status: "Healthy", efficiency: 91 },
        { id: "PA-08", name: "Packaging Arm Theta", status: "Healthy", efficiency: 90 },
      ],
    },
    "line-d": {
      id: "line-d",
      name: "Line D - Quality Check",
      status: "Maintenance",
      description: "4 of 6 robotic arms operational",
      efficiency: 75,
      arms: 6,
      armsOperational: 4,
      output: 310,
      target: 400,
      defectRate: 0.3,
      uptime: 87.3,
      avgCycleTime: 38,
      energyConsumption: 85,
      location: "Building B, Floor 2",
      shift: "Day Shift",
      supervisor: "Lisa Chen",
      roboticArms: [
        { id: "QA-01", name: "Quality Arm Alpha", status: "Healthy", efficiency: 88 },
        { id: "QA-02", name: "Quality Arm Beta", status: "Warning", efficiency: 78 },
        { id: "QA-03", name: "Quality Arm Gamma", status: "Healthy", efficiency: 85 },
        { id: "QA-04", name: "Quality Arm Delta", status: "Healthy", efficiency: 82 },
        { id: "QA-05", name: "Quality Arm Epsilon", status: "Maintenance", efficiency: 0 },
        { id: "QA-06", name: "Quality Arm Zeta", status: "Offline", efficiency: 0 },
      ],
    },
  }

  const line = productionLines[lineId as keyof typeof productionLines]

  if (!line) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Card className="w-96">
          <CardHeader>
            <CardTitle>Production Line Not Found</CardTitle>
            <CardDescription>The requested production line could not be found.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => router.push("/dashboard/production-lines")} className="w-full">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Production Lines
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const getStatusVariant = (status: string) => {
    switch (status) {
      case "Active":
        return "default"
      case "Maintenance":
        return "secondary"
      case "Offline":
        return "destructive"
      default:
        return "outline"
    }
  }

  const getEfficiencyColor = (efficiency: number) => {
    if (efficiency >= 90) return "[&>*]:bg-green-500"
    if (efficiency >= 75) return "[&>*]:bg-yellow-500"
    return "[&>*]:bg-red-500"
  }

  const getArmStatusBadge = (status: string) => {
    switch (status) {
      case "Healthy":
        return <Badge variant="outline" className="text-green-500 border-green-500">Healthy</Badge>
      case "Warning":
        return <Badge variant="default" className="bg-yellow-500 text-white hover:bg-yellow-600">Warning</Badge>
      case "Critical":
        return <Badge variant="destructive">Critical</Badge>
      case "Maintenance":
        return <Badge variant="secondary">Maintenance</Badge>
      case "Offline":
        return <Badge variant="destructive">Offline</Badge>
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push("/dashboard/production-lines")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
              <Factory className="h-8 w-8" />
              {line.name}
            </h1>
            <p className="text-muted-foreground mt-1">{line.description}</p>
          </div>
        </div>
        <Badge variant={getStatusVariant(line.status)} className="text-base px-4 py-2">
          {line.status}
        </Badge>
      </div>

      {/* Key Metrics Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Efficiency</CardTitle>
            <TrendingUp className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{line.efficiency}%</div>
            <Progress value={line.efficiency} className={`mt-2 h-2 ${getEfficiencyColor(line.efficiency)}`} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Output / Target</CardTitle>
            <Gauge className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {line.output} / {line.target}
            </div>
            <Progress value={(line.output / line.target) * 100} className="mt-2 h-2" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Uptime</CardTitle>
            <Activity className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{line.uptime}%</div>
            <Progress value={line.uptime} className="mt-2 h-2" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Defect Rate</CardTitle>
            <AlertTriangle className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{line.defectRate}%</div>
            <p className="text-muted-foreground text-xs mt-2">
              {line.defectRate <= 1 ? "Below target" : "Above target"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Additional Metrics */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Cycle Time</CardTitle>
            <Clock className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{line.avgCycleTime}s</div>
            <p className="text-muted-foreground text-xs mt-2">Per unit production</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Energy Usage</CardTitle>
            <Zap className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{line.energyConsumption} kWh</div>
            <p className="text-muted-foreground text-xs mt-2">Current consumption</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Arms</CardTitle>
            <Bot className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {line.armsOperational}/{line.arms}
            </div>
            <p className="text-muted-foreground text-xs mt-2">Operational robotic arms</p>
          </CardContent>
        </Card>
      </div>

      {/* Line Information */}
      <Card>
        <CardHeader>
          <CardTitle>Line Information</CardTitle>
          <CardDescription>Details about this production line</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Location</p>
              <p className="font-medium">{line.location}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Current Shift</p>
              <p className="font-medium">{line.shift}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Supervisor</p>
              <p className="font-medium">{line.supervisor}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Robotic Arms Status */}
      <Card>
        <CardHeader>
          <CardTitle>Robotic Arms Status</CardTitle>
          <CardDescription>Performance metrics for all robotic arms on this line</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {line.roboticArms.map((arm, index) => (
              <div key={arm.id}>
                {index > 0 && <Separator className="my-4" />}
                <div 
                  className="grid gap-4 md:grid-cols-3 cursor-pointer rounded-lg p-3 -m-3 transition-all hover:bg-accent"
                  onClick={() => router.push(`/dashboard/robotic-arms/${arm.id}`)}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold">{arm.id}</p>
                        <p className="text-sm text-muted-foreground">{arm.name}</p>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">Status</p>
                    {getArmStatusBadge(arm.status)}
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">Efficiency</p>
                    <div className="flex items-center gap-2">
                      <Progress 
                        value={arm.efficiency} 
                        className={`h-2 flex-1 ${getEfficiencyColor(arm.efficiency)}`}
                      />
                      <span className="text-sm font-medium w-12 text-right">{arm.efficiency}%</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
