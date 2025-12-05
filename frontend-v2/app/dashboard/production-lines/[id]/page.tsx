"use client"

import { useParams, useRouter } from "next/navigation"
import { useEffect, useState, useCallback } from "react"
import { Factory, TrendingUp, Activity, AlertTriangle, Bot, ArrowLeft, Gauge, Clock, Zap } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { productionLineService } from "@/lib/api/production-line.service"
import { ProductionLine, LineStatus } from "@/lib/types/production-line"
import { RoboticArmSelector } from "../components/robotic-arm-selector"
import { CreateRoboticArmDialog } from "../components/create-robotic-arm-dialog"

export default function ProductionLineDetailPage() {
  const params = useParams()
  const router = useRouter()
  const lineId = params.id as string

  const [line, setLine] = useState<ProductionLine | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Fetch production line data
  const fetchProductionLine = useCallback(async () => {
    try {
      setIsLoading(true)
      setError(null)
      // Use getByLineId instead of getById since the route param is the lineId, not the database UUID
      const response = await productionLineService.getByLineId(lineId)

      if (response.success && response.data) {
        setLine(response.data)
      } else if (response.error) {
        const errorMsg = Array.isArray(response.error.message)
          ? response.error.message.join(", ")
          : response.error.message
        setError(errorMsg)
        console.error("Failed to fetch production line:", response.error)
      }
    } catch (err) {
      setError("An unexpected error occurred while fetching production line")
      console.error("Error fetching production line:", err)
    } finally {
      setIsLoading(false)
    }
  }, [lineId])

  useEffect(() => {
    fetchProductionLine()
  }, [fetchProductionLine])

  // Mock robotic arms data - in real app, fetch from robotic-arms API filtered by production line
  const mockRoboticArms: Record<string, Array<{ id: string; name: string; status: string; efficiency: number }>> = {
    "line-a": [
      { id: "RA-01", name: "Assembly Arm Alpha", status: "Healthy", efficiency: 98 },
      { id: "RA-02", name: "Assembly Arm Beta", status: "Healthy", efficiency: 96 },
      { id: "RA-03", name: "Assembly Arm Gamma", status: "Warning", efficiency: 92 },
      { id: "RA-04", name: "Assembly Arm Delta", status: "Healthy", efficiency: 97 },
      { id: "RA-05", name: "Assembly Arm Epsilon", status: "Healthy", efficiency: 95 },
      { id: "RA-06", name: "Assembly Arm Zeta", status: "Offline", efficiency: 0 },
    ],
    "line-b": [
      { id: "WA-01", name: "Welding Arm Alpha", status: "Healthy", efficiency: 89 },
      { id: "WA-02", name: "Welding Arm Beta", status: "Healthy", efficiency: 88 },
      { id: "WA-03", name: "Welding Arm Gamma", status: "Warning", efficiency: 85 },
      { id: "WA-04", name: "Welding Arm Delta", status: "Healthy", efficiency: 90 },
    ],
    "line-c": [
      { id: "PA-01", name: "Packaging Arm Alpha", status: "Healthy", efficiency: 93 },
      { id: "PA-02", name: "Packaging Arm Beta", status: "Healthy", efficiency: 92 },
      { id: "PA-03", name: "Packaging Arm Gamma", status: "Healthy", efficiency: 91 },
      { id: "PA-04", name: "Packaging Arm Delta", status: "Healthy", efficiency: 94 },
      { id: "PA-05", name: "Packaging Arm Epsilon", status: "Healthy", efficiency: 92 },
      { id: "PA-06", name: "Packaging Arm Zeta", status: "Healthy", efficiency: 93 },
      { id: "PA-07", name: "Packaging Arm Eta", status: "Healthy", efficiency: 91 },
      { id: "PA-08", name: "Packaging Arm Theta", status: "Healthy", efficiency: 90 },
    ],
    "line-d": [
      { id: "QA-01", name: "Quality Arm Alpha", status: "Healthy", efficiency: 88 },
      { id: "QA-02", name: "Quality Arm Beta", status: "Warning", efficiency: 78 },
      { id: "QA-03", name: "Quality Arm Gamma", status: "Healthy", efficiency: 85 },
      { id: "QA-04", name: "Quality Arm Delta", status: "Healthy", efficiency: 82 },
      { id: "QA-05", name: "Quality Arm Epsilon", status: "Maintenance", efficiency: 0 },
      { id: "QA-06", name: "Quality Arm Zeta", status: "Offline", efficiency: 0 },
    ],
  }

  // Get robotic arms from the production line data
  const roboticArms = line?.roboticArms || []

  // Calculate metrics from real data
  const arms = roboticArms.length
  const armsOperational = roboticArms.filter(arm => arm.status === "ONLINE").length
  const defectRate = 0.8 // Mock - would come from quality control system
  const uptime = line ? Math.min(99, line.efficiency + 2) : 0 // Mock calculation
  const avgCycleTime = line ? Math.round(100 / (line.efficiency / 10)) : 0 // Mock calculation
  const energyConsumption = line ? Math.round(line.currentOutput * 0.5) : 0 // Mock calculation

  // Loading state
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]" />
          <p className="mt-4 text-muted-foreground">Loading production line...</p>
        </div>
      </div>
    )
  }

  // Error state
  if (error || !line) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Card className="w-96">
          <CardHeader>
            <CardTitle>Production Line Not Found</CardTitle>
            <CardDescription>
              {error || "The requested production line could not be found."}
            </CardDescription>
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

  const getStatusVariant = (status: LineStatus) => {
    switch (status) {
      case LineStatus.ACTIVE:
        return "default"
      case LineStatus.MAINTENANCE:
        return "secondary"
      case LineStatus.OFFLINE:
      case LineStatus.IDLE:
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
      case "ONLINE":
        return <Badge variant="outline" className="text-green-500 border-green-500">Online</Badge>
      case "OFFLINE":
        return <Badge variant="destructive">Offline</Badge>
      case "MAINTENANCE":
        return <Badge variant="secondary">Maintenance</Badge>
      case "ERROR":
        return <Badge variant="destructive">Error</Badge>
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
              {line.lineName}
            </h1>
            <p className="text-muted-foreground mt-1">
              {armsOperational} of {arms} robotic arms operational
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <CreateRoboticArmDialog onArmCreated={fetchProductionLine} />
          <RoboticArmSelector
            productionLineId={line.id}
            productionLineName={line.lineName}
            currentArms={roboticArms as any}
            numberOfStations={line.numberOfStations}
            onAssignmentChange={fetchProductionLine}
          />
          <Badge variant={getStatusVariant(line.status)} className="text-base px-4 py-2">
            {line.status}
          </Badge>
        </div>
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
              {line.currentOutput} / {line.targetOutput}
            </div>
            <Progress value={(line.currentOutput / line.targetOutput) * 100} className="mt-2 h-2" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Uptime</CardTitle>
            <Activity className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{uptime}%</div>
            <Progress value={uptime} className="mt-2 h-2" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Defect Rate</CardTitle>
            <AlertTriangle className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{defectRate}%</div>
            <p className="text-muted-foreground text-xs mt-2">
              {defectRate <= 1 ? "Below target" : "Above target"}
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
            <div className="text-2xl font-bold">{avgCycleTime}s</div>
            <p className="text-muted-foreground text-xs mt-2">Per unit production</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Energy Usage</CardTitle>
            <Zap className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{energyConsumption} kWh</div>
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
              {armsOperational}/{arms}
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
              <p className="font-medium">{line.shiftSchedule || "Not set"}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Supervisor</p>
              <p className="font-medium">{line.supervisor || "Not assigned"}</p>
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
            {roboticArms.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Bot className="mx-auto h-12 w-12 mb-4" />
                <p>No robotic arms assigned to this production line yet</p>
              </div>
            ) : (
              roboticArms.map((arm, index) => (
              <div key={arm.id}>
                {index > 0 && <Separator className="my-4" />}
                <div 
                  className="grid gap-4 md:grid-cols-3 cursor-pointer rounded-lg p-3 -m-3 transition-all hover:bg-accent"
                  onClick={() => router.push(`/dashboard/robotic-arms/${arm.id}`)}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold">{arm.name}</p>
                        <p className="text-sm text-muted-foreground">{arm.model}</p>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">Status</p>
                    {getArmStatusBadge(arm.status)}
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">Location</p>
                    <p className="text-sm font-medium">{arm.location}</p>
                  </div>
                </div>
              </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
