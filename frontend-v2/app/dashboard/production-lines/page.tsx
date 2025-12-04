"use client"

import { useRouter } from "next/navigation"
import { useEffect, useState, useCallback } from "react"
import { Factory, TrendingUp, Activity, AlertTriangle } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { DynamicFormDialog } from "@/components/dynamic-form-dialog"
import { productionLineFormConfig } from "@/components/form-configs"
import { productionLineSchema } from "@/lib/validations/production-line.schema"
import { productionLineService } from "@/lib/api/production-line.service"
import { CreateProductionLineDto, LineStatus } from "@/lib/types/production-line"

export default function ProductionLinesPage() {
  const router = useRouter()
  const [productionLines, setProductionLines] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Fetch production lines from API
  const fetchProductionLines = useCallback(async () => {
    try {
      setIsLoading(true)
      setError(null)
      const response = await productionLineService.getAll()

      if (response.success && response.data) {
        setProductionLines(response.data)
      } else if (response.error) {
        const errorMsg = Array.isArray(response.error.message)
          ? response.error.message.join(", ")
          : response.error.message
        setError(errorMsg)
        console.error("Failed to fetch production lines:", response.error)
      }
    } catch (err) {
      setError("An unexpected error occurred while fetching production lines")
      console.error("Error fetching production lines:", err)
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Load data on mount
  useEffect(() => {
    fetchProductionLines()
  }, [fetchProductionLines])
  
  const handleAddProductionLine = async (formData: Record<string, string>) => {
    try {
      // Convert form data to CreateProductionLineDto
      const dto: CreateProductionLineDto = {
        lineId: formData.lineId,
        lineName: formData.lineName,
        lineType: formData.lineType,
        status: formData.status as LineStatus | undefined,
        location: formData.location,
        targetOutput: Number(formData.targetOutput),
        currentOutput: formData.currentOutput ? Number(formData.currentOutput) : undefined,
        efficiency: formData.efficiency ? Number(formData.efficiency) : undefined,
        numberOfStations: formData.numberOfStations ? Number(formData.numberOfStations) : undefined,
        shiftSchedule: formData.shiftSchedule || undefined,
        supervisor: formData.supervisor || undefined,
        commissionDate: formData.commissionDate || undefined,
        specifications: formData.specifications || undefined,
      }

      // Call API to create production line
      const response = await productionLineService.create(dto)

      if (response.success && response.data) {
        // Success: refresh the list
        await fetchProductionLines()
        console.log("Production line created successfully:", response.data)
      } else if (response.error) {
        // Handle validation errors
        const errorMsg = Array.isArray(response.error.message)
          ? response.error.message.join(', ')
          : response.error.message
        
        alert(`Failed to create production line: ${errorMsg}`)
        console.error("Failed to create production line:", response.error)
        throw new Error(errorMsg)
      }
    } catch (err) {
      console.error("Error creating production line:", err)
      throw err
    }
  }
  
  // Mock display data for lines without real data
  const mockLineData = {
    arms: 6,
    armsOperational: 5,
    output: 245,
    target: 250,
    defectRate: 0.8,
    uptime: 98.5,
    avgCycleTime: 45,
    energyConsumption: 125,
  }

  const getStatusVariant = (status: string) => {
    switch (status) {
      case "ACTIVE":
        return "default"
      case "MAINTENANCE":
        return "secondary"
      case "OFFLINE":
      case "IDLE":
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

  // Calculate statistics from real data
  const totalLines = productionLines.length
  const activeLines = productionLines.filter(line => line.status === LineStatus.ACTIVE).length
  const avgEfficiency = productionLines.length > 0
    ? Math.round(productionLines.reduce((sum, line) => sum + line.efficiency, 0) / productionLines.length * 10) / 10
    : 0
  const totalOutput = productionLines.reduce((sum, line) => sum + line.currentOutput, 0)
  const avgDefectRate = 0.7 // Mock data - would come from telemetry in real app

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
          validationSchema={productionLineSchema}
        />
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]" />
            <p className="mt-4 text-muted-foreground">Loading production lines...</p>
          </div>
        </div>
      )}

      {/* Error State */}
      {error && !isLoading && (
        <Card className="border-destructive">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              <div>
                <p className="font-semibold">Failed to load production lines</p>
                <p className="text-sm">{error}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stats Cards */}
      {!isLoading && !error && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Lines</CardTitle>
              <Factory className="text-muted-foreground h-4 w-4" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalLines}</div>
              <p className="text-muted-foreground text-xs">Manufacturing facility</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Lines</CardTitle>
              <TrendingUp className="text-muted-foreground h-4 w-4" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{activeLines}</div>
              <p className="text-muted-foreground text-xs">
                {totalLines > 0 ? Math.round((activeLines / totalLines) * 100) : 0}% operational
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Output</CardTitle>
              <Activity className="text-muted-foreground h-4 w-4" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalOutput.toLocaleString()}</div>
              <p className="text-muted-foreground text-xs">Units today</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avg Efficiency</CardTitle>
              <AlertTriangle className="text-muted-foreground h-4 w-4" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{avgEfficiency}%</div>
              <p className="text-muted-foreground text-xs">Across all lines</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Production Lines List */}
      {!isLoading && !error && (
        <div className="grid gap-4">
          {productionLines.length === 0 ? (
            <Card>
              <CardContent className="pt-6 text-center">
                <Factory className="mx-auto h-12 w-12 text-muted-foreground" />
                <h3 className="mt-4 text-lg font-semibold">No production lines yet</h3>
                <p className="text-muted-foreground">
                  Get started by creating your first production line
                </p>
              </CardContent>
            </Card>
          ) : (
            productionLines.map((line) => (
              <Card 
                key={line.id}
                className="cursor-pointer transition-all hover:shadow-lg hover:border-primary/50"
                onClick={() => router.push(`/dashboard/production-lines/${line.lineId}`)}
              >
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <CardTitle className="flex items-center gap-2">
                        <Factory className="h-5 w-5" />
                        {line.lineName}
                      </CardTitle>
                      <CardDescription>
                        {line.lineType} • {line.location}
                        {line.supervisor && ` • Supervisor: ${line.supervisor}`}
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
                        {line.currentOutput} / {line.targetOutput}
                      </p>
                      <Progress value={(line.currentOutput / line.targetOutput) * 100} />
                    </div>
                    <div className="space-y-2">
                      <p className="text-muted-foreground text-sm">Stations</p>
                      <p className="text-2xl font-bold">{line.numberOfStations || 'N/A'}</p>
                    </div>
                    <div className="space-y-2">
                      <p className="text-muted-foreground text-sm">Shift Schedule</p>
                      <p className="text-xl font-semibold">{line.shiftSchedule || 'Not set'}</p>
                    </div>
                  </div>

                  {line.specifications && (
                    <div className="rounded-lg border p-3">
                      <p className="text-muted-foreground text-sm">Specifications</p>
                      <p className="text-sm mt-1">{line.specifications}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}
    </div>
  )
}
