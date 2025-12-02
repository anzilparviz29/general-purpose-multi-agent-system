"use client"

import { useRouter } from "next/navigation"
import { Factory, TrendingUp, Activity, AlertTriangle } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { DynamicFormDialog } from "@/components/dynamic-form-dialog"
import { productionLineFormConfig } from "@/components/form-configs"

export default function ProductionLinesPage() {
  const router = useRouter()
  
  const handleAddProductionLine = async (formData: Record<string, string>) => {
    console.log("Adding new production line:", formData)
    // In real app, make API call to create production line
    // await fetch('/api/production-lines', {
    //   method: 'POST',
    //   body: JSON.stringify(formData)
    // })
  }
  
  const productionLines = [
    {
      id: "line-a",
      name: "Line A - Assembly",
      status: "Active",
      efficiency: 96,
      arms: 6,
      armsOperational: 5,
      output: 245,
      target: 250,
      defectRate: 0.8,
      uptime: 98.5,
      avgCycleTime: 45,
      energyConsumption: 125,
    },
    {
      id: "line-b",
      name: "Line B - Welding",
      status: "Active",
      efficiency: 88,
      arms: 4,
      armsOperational: 4,
      output: 180,
      target: 200,
      defectRate: 1.2,
      uptime: 95.2,
      avgCycleTime: 62,
      energyConsumption: 210,
    },
    {
      id: "line-c",
      name: "Line C - Packaging",
      status: "Active",
      efficiency: 92,
      arms: 8,
      armsOperational: 8,
      output: 420,
      target: 450,
      defectRate: 0.5,
      uptime: 99.1,
      avgCycleTime: 28,
      energyConsumption: 95,
    },
    {
      id: "line-d",
      name: "Line D - Quality Check",
      status: "Maintenance",
      efficiency: 75,
      arms: 6,
      armsOperational: 4,
      output: 310,
      target: 400,
      defectRate: 0.3,
      uptime: 87.3,
      avgCycleTime: 38,
      energyConsumption: 85,
    },
  ]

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
    if (efficiency >= 90) return "bg-green-500"
    if (efficiency >= 75) return "bg-yellow-500"
    return "bg-red-500"
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Production Lines</h1>
          <p className="text-muted-foreground">
            Monitor real-time production line performance and efficiency
          </p>
        </div>
        <DynamicFormDialog 
          config={productionLineFormConfig} 
          onSubmit={handleAddProductionLine}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Lines</CardTitle>
            <Factory className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">4</div>
            <p className="text-muted-foreground text-xs">Manufacturing facility</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Efficiency</CardTitle>
            <TrendingUp className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">87.8%</div>
            <p className="text-muted-foreground text-xs">+2.3% from last week</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Output</CardTitle>
            <Activity className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">1,155</div>
            <p className="text-muted-foreground text-xs">Units today</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Defect Rate</CardTitle>
            <AlertTriangle className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">0.7%</div>
            <p className="text-muted-foreground text-xs">Below target of 1%</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4">
        {productionLines.map((line) => (
          <Card 
            key={line.id}
            className="cursor-pointer transition-all hover:shadow-lg hover:border-primary/50"
            onClick={() => router.push(`/dashboard/production-lines/${line.id}`)}
          >
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <CardTitle className="flex items-center gap-2">
                    <Factory className="h-5 w-5" />
                    {line.name}
                  </CardTitle>
                  <CardDescription>
                    {line.armsOperational} of {line.arms} robotic arms operational
                  </CardDescription>
                </div>
                <Badge variant={getStatusVariant(line.status)}>{line.status}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-2">
                  <p className="text-muted-foreground text-sm">Efficiency</p>
                  <p className="text-2xl font-bold">{line.efficiency}%</p>
                  <Progress
                    value={line.efficiency}
                    className={getEfficiencyColor(line.efficiency)}
                  />
                </div>
                <div className="space-y-2">
                  <p className="text-muted-foreground text-sm">Output / Target</p>
                  <p className="text-2xl font-bold">
                    {line.output} / {line.target}
                  </p>
                  <Progress value={(line.output / line.target) * 100} />
                </div>
                <div className="space-y-2">
                  <p className="text-muted-foreground text-sm">Uptime</p>
                  <p className="text-2xl font-bold">{line.uptime}%</p>
                  <Progress value={line.uptime} />
                </div>
                <div className="space-y-2">
                  <p className="text-muted-foreground text-sm">Defect Rate</p>
                  <p className="text-2xl font-bold">{line.defectRate}%</p>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <div className="rounded-lg border p-3">
                  <p className="text-muted-foreground text-sm">Avg Cycle Time</p>
                  <p className="text-xl font-semibold">{line.avgCycleTime}s</p>
                </div>
                <div className="rounded-lg border p-3">
                  <p className="text-muted-foreground text-sm">Energy Usage</p>
                  <p className="text-xl font-semibold">{line.energyConsumption} kWh</p>
                </div>
                <div className="rounded-lg border p-3">
                  <p className="text-muted-foreground text-sm">Active Arms</p>
                  <p className="text-xl font-semibold">
                    {line.armsOperational}/{line.arms}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
