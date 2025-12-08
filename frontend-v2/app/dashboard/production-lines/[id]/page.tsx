"use client"

import { useParams, useRouter } from "next/navigation"
import { useEffect, useState, useCallback, useRef } from "react"
import { Factory, TrendingUp, Activity, AlertTriangle, Bot, ArrowLeft, Gauge, Clock, Zap, GripVertical, Cpu, Plus, Eye, Wrench } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area"
import { productionLineService } from "@/lib/api/production-line.service"
import { ProductionLine, LineStatus } from "@/lib/types/production-line"
import { RoboticArmSelector } from "../components/robotic-arm-selector"
import { CreateRoboticArmDialog } from "../components/create-robotic-arm-dialog"
import { CreateMaintenanceDialog } from "../components/create-maintenance-dialog"
import { UpdateMaintenanceDialog } from "../components/update-maintenance-dialog"
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { toast } from 'sonner'

// Sortable Arm Item Component
interface SortableArmItemProps {
  arm: any
  router: any
}

function SortableArmItem({ arm, router }: SortableArmItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: arm.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  const getArmStatusBadge = (status: string) => {
    const statusConfig = {
      ONLINE: { label: "Online", variant: "default" as const, className: "bg-green-500 hover:bg-green-600" },
      OFFLINE: { label: "Offline", variant: "secondary" as const, className: undefined },
      MAINTENANCE: { label: "Maintenance", variant: "default" as const, className: "bg-yellow-500 hover:bg-yellow-600" },
      ERROR: { label: "Error", variant: "destructive" as const, className: undefined },
    }

    const config = statusConfig[status as keyof typeof statusConfig] || {
      label: status,
      variant: "secondary" as const,
      className: undefined,
    }

    return (
      <Badge variant={config.variant} className={config.className}>
        {config.label}
      </Badge>
    )
  }

  return (
    <div ref={setNodeRef} style={style}>
      <div className="grid gap-4 md:grid-cols-[auto_1fr_auto_auto] items-center rounded-lg p-3 -m-3 transition-all hover:bg-accent group">
        {/* Drag Handle */}
        <button
          className="cursor-grab active:cursor-grabbing p-1 hover:bg-muted rounded"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-5 w-5 text-muted-foreground" />
        </button>

        {/* Arm Info */}
        <div
          className="space-y-2 cursor-pointer"
          onClick={() => router.push(`/dashboard/robotic-arms/${arm.id}`)}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold">{arm.name}</p>
              <p className="text-sm text-muted-foreground">{arm.model}</p>
            </div>
          </div>
        </div>

        {/* Status */}
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">Status</p>
          {getArmStatusBadge(arm.status)}
        </div>

        {/* Location */}
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">Location</p>
          <p className="text-sm font-medium">{arm.location}</p>
        </div>
      </div>
    </div>
  )
}

export default function ProductionLineDetailPage() {
  const params = useParams()
  const router = useRouter()
  const lineId = params.id as string

  const [line, setLine] = useState<ProductionLine | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [sortedArms, setSortedArms] = useState<any[]>([])
  const armSelectorRef = useRef<HTMLButtonElement>(null)
  const [maintenanceDialogOpen, setMaintenanceDialogOpen] = useState(false)
  const [updateMaintenanceDialogOpen, setUpdateMaintenanceDialogOpen] = useState(false)
  const [selectedArmForMaintenance, setSelectedArmForMaintenance] = useState<any>(null)

  // Setup drag and drop sensors
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  // Fetch production line data
  const fetchProductionLine = useCallback(async () => {
    try {
      setIsLoading(true)
      setError(null)
      // Use getByLineId instead of getById since the route param is the lineId, not the database UUID
      const response = await productionLineService.getByLineId(lineId)

      if (response.success && response.data) {
        setLine(response.data)
        // Initialize sorted arms with the production line's robotic arms
        setSortedArms(response.data.roboticArms || [])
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

  // Handle drag end event
  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event

    if (!over || active.id === over.id) {
      return
    }

    const oldIndex = sortedArms.findIndex((arm) => arm.id === active.id)
    const newIndex = sortedArms.findIndex((arm) => arm.id === over.id)

    if (oldIndex === -1 || newIndex === -1) {
      return
    }

    // Optimistically update the UI
    const newArms = arrayMove(sortedArms, oldIndex, newIndex)
    setSortedArms(newArms)

    // Prepare the update payload with new sort orders
    const updatedArms = newArms.map((arm, index) => ({
      id: arm.id,
      sortOrder: index,
    }))

    try {
      // Call the API to update the order
      const response = await productionLineService.updateRoboticArmsOrder(
        line!.id,
        updatedArms
      )

      if (response.success) {
        toast.success('Robotic arms order updated successfully')
      } else {
        // Revert on error
        setSortedArms(sortedArms)
        toast.error('Failed to update robotic arms order')
      }
    } catch (error) {
      // Revert on error
      setSortedArms(sortedArms)
      toast.error('An error occurred while updating the order')
      console.error('Error updating robotic arms order:', error)
    }
  }

  // Handle maintenance button click - open dialog to create maintenance record
  const handleMaintenanceClick = (armId: string, currentStatus: string) => {
    const arm = sortedArms.find(a => a.id === armId)
    if (arm) {
      setSelectedArmForMaintenance(arm)
      setMaintenanceDialogOpen(true)
    }
  }

  // Handle update maintenance button click - open dialog to update existing maintenance record
  const handleUpdateMaintenanceClick = (armId: string) => {
    const arm = sortedArms.find(a => a.id === armId)
    if (arm) {
      setSelectedArmForMaintenance(arm)
      setUpdateMaintenanceDialogOpen(true)
    }
  }

  // Calculate metrics from real data
  const arms = sortedArms.length
  const armsOperational = sortedArms.filter(arm => arm.status === "ONLINE").length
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
            ref={armSelectorRef}
            productionLineId={line.id}
            productionLineName={line.lineName}
            currentArms={sortedArms as any}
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

      {/* Production Line Visualization */}
      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Factory className="h-5 w-5" />
            Production Line Visualization
          </CardTitle>
          <CardDescription>Live view of robotic arms on this production line</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <>
            {/* Conveyor Belt Representation */}
            <div className="relative bg-gradient-to-b from-muted/30 to-muted/50 py-12 px-8">
              {/* Conveyor Belt Track */}
              <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-16 bg-gradient-to-b from-zinc-700 to-zinc-800 dark:from-zinc-800 dark:to-zinc-900 shadow-lg">
                {/* Belt Segments for Animation Effect */}
                <div className="absolute inset-0 flex items-center opacity-30">
                  {Array.from({ length: 40 }).map((_, i) => (
                    <div key={i} className="h-full w-8 border-r border-zinc-600" />
                  ))}
                </div>
              </div>

              {/* Robotic Arms Visualization */}
              <ScrollArea className="w-full">
                <div className="flex gap-8 pb-6 px-4 min-w-max">
                  {/* Show stations based on numberOfStations or show all assigned arms */}
                  {Array.from({ length: Math.max(line.numberOfStations || 0, sortedArms.length) }).map((_, index) => {
                    const arm = sortedArms[index]
                    
                    return (
                      <div key={arm?.id || `empty-${index}`} className="relative flex flex-col items-center z-10">
                        {/* Connection Line to Belt */}
                        <div className="absolute top-[130px] left-1/2 -translate-x-1/2 w-1.5 h-12 bg-gradient-to-b from-zinc-400 to-zinc-600 dark:from-zinc-600 dark:to-zinc-800 shadow-sm" />
                        
                        {arm ? (
                          /* Robotic Arm Card */
                          <Card 
                            className="w-72 h-[280px] group relative overflow-hidden cursor-pointer hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 bg-card border-2 hover:border-primary/50"
                          >
                            <CardHeader className="pb-3">
                              <div className="flex items-center gap-3 mb-2">
                                <div className={`p-2.5 rounded-xl ${
                                  arm.status === 'ONLINE' ? 'bg-green-500/15 text-green-500 ring-2 ring-green-500/20' :
                                  arm.status === 'MAINTENANCE' ? 'bg-yellow-500/15 text-yellow-500 ring-2 ring-yellow-500/20' :
                                  arm.status === 'ERROR' ? 'bg-red-500/15 text-red-500 ring-2 ring-red-500/20' :
                                  'bg-gray-500/15 text-gray-500 ring-2 ring-gray-500/20'
                                }`}>
                                  <Cpu className="h-5 w-5" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="font-bold text-base truncate">{arm.name}</p>
                                  <p className="text-xs text-muted-foreground font-medium">Station {index + 1}</p>
                                </div>
                              </div>
                            </CardHeader>
                            <CardContent className="space-y-3 pb-4">
                              <div className="flex items-center justify-between py-2 px-3 rounded-lg bg-muted/50">
                                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Status</span>
                                <Badge 
                                  variant={arm.status === 'ONLINE' ? 'default' : arm.status === 'ERROR' ? 'destructive' : 'secondary'}
                                  className={`text-xs font-semibold px-3 ${
                                    arm.status === 'ONLINE' ? 'bg-green-500 hover:bg-green-600 text-white' :
                                    arm.status === 'MAINTENANCE' ? 'bg-yellow-500 hover:bg-yellow-600 text-white' : ''
                                  }`}
                                >
                                  {arm.status === 'ONLINE' ? 'Online' :
                                   arm.status === 'OFFLINE' ? 'Offline' :
                                   arm.status === 'MAINTENANCE' ? 'Maintenance' : 'Error'}
                                </Badge>
                              </div>
                              <Separator className="my-3" />
                              <div className="space-y-2.5">
                                <div className="flex justify-between items-center text-sm py-1">
                                  <span className="text-muted-foreground font-medium">Model</span>
                                  <span className="font-semibold truncate ml-2 max-w-[140px]" title={arm.model}>{arm.model}</span>
                                </div>
                                <div className="flex justify-between items-center text-sm py-1">
                                  <span className="text-muted-foreground font-medium">Location</span>
                                  <span className="font-semibold truncate ml-2 max-w-[140px]" title={arm.location}>{arm.location}</span>
                                </div>
                                <div className="flex justify-between items-center text-sm py-1">
                                  <span className="text-muted-foreground font-medium">Operational</span>
                                  <span className="font-semibold">{arm.operationalHours.toFixed(1)}h</span>
                                </div>
                              </div>
                            </CardContent>
                            
                            {/* Hover Overlay with Action Buttons */}
                            <div className="absolute inset-0 bg-background/98 backdrop-blur-md opacity-0 group-hover:opacity-100 transition-all duration-300 flex flex-col items-center justify-center gap-3 p-6">
                              <Button
                                size="default"
                                variant="default"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  router.push(`/dashboard/robotic-arms/${arm.id}`)
                                }}
                                className="gap-2 w-full shadow-lg"
                              >
                                <Eye className="h-4 w-4" />
                                View Details
                              </Button>
                              {arm.status === 'MAINTENANCE' ? (
                                <Button
                                  size="default"
                                  variant="outline"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    handleUpdateMaintenanceClick(arm.id)
                                  }}
                                  className="gap-2 w-full shadow-lg border-2 border-yellow-500 text-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-950"
                                >
                                  <Wrench className="h-4 w-4" />
                                  Update Maintenance
                                </Button>
                              ) : (
                                <Button
                                  size="default"
                                  variant="outline"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    handleMaintenanceClick(arm.id, arm.status)
                                  }}
                                  className="gap-2 w-full shadow-lg border-2"
                                >
                                  <Wrench className="h-4 w-4" />
                                  Schedule Maintenance
                                </Button>
                              )}
                            </div>
                          </Card>
                        ) : (
                          /* Empty Station Placeholder */
                          <Card className="w-72 h-[280px] border-dashed border-2 border-muted-foreground/30 bg-muted/10 hover:border-muted-foreground/50 hover:bg-muted/20 transition-all duration-300">
                            <CardContent className="flex flex-col items-center justify-center h-full p-8 space-y-4">
                              <div className="rounded-full bg-muted p-4">
                                <Bot className="h-8 w-8 text-muted-foreground" />
                              </div>
                              <p className="text-sm font-medium text-muted-foreground text-center">Empty Station</p>
                              <Button 
                                size="sm" 
                                variant="outline"
                                onClick={() => armSelectorRef.current?.click()}
                                className="w-full"
                              >
                                <Plus className="h-4 w-4 mr-2" />
                                Add Arm
                              </Button>
                            </CardContent>
                          </Card>
                        )}

                        {/* Station Number Badge */}
                        <div className="mt-4 px-4 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-semibold shadow-sm">
                          Station {index + 1}
                        </div>
                      </div>
                    )
                  })}
                </div>
                <ScrollBar orientation="horizontal" />
              </ScrollArea>
            </div>

            {/* Production Line Stats */}
            <div className="grid grid-cols-4 border-t bg-muted/20">
              <div className="p-6 text-center border-r">
                <p className="text-3xl font-bold text-green-500">{armsOperational}</p>
                <p className="text-xs font-medium text-muted-foreground mt-2">Online</p>
              </div>
              <div className="p-6 text-center border-r">
                <p className="text-3xl font-bold text-yellow-500">
                  {sortedArms.filter(arm => arm.status === 'MAINTENANCE').length}
                </p>
                <p className="text-xs font-medium text-muted-foreground mt-2">Maintenance</p>
              </div>
              <div className="p-6 text-center border-r">
                <p className="text-3xl font-bold text-gray-500">
                  {sortedArms.filter(arm => arm.status === 'OFFLINE').length}
                </p>
                <p className="text-xs font-medium text-muted-foreground mt-2">Offline</p>
              </div>
              <div className="p-6 text-center">
                <p className="text-3xl font-bold text-red-500">
                  {sortedArms.filter(arm => arm.status === 'ERROR').length}
                </p>
                <p className="text-xs font-medium text-muted-foreground mt-2">Error</p>
              </div>
            </div>
          </>
        </CardContent>
      </Card>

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
          <CardDescription>Drag and drop to reorder robotic arms on this line</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {sortedArms.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Bot className="mx-auto h-12 w-12 mb-4" />
                <p>No robotic arms assigned to this production line yet</p>
              </div>
            ) : (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={sortedArms.map((arm) => arm.id)}
                  strategy={verticalListSortingStrategy}
                >
                  {sortedArms.map((arm, index) => (
                    <div key={arm.id}>
                      {index > 0 && <Separator className="my-4" />}
                      <SortableArmItem arm={arm} router={router} />
                    </div>
                  ))}
                </SortableContext>
              </DndContext>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Maintenance Dialog */}
      {selectedArmForMaintenance && (
        <>
          <CreateMaintenanceDialog
            open={maintenanceDialogOpen}
            onOpenChange={setMaintenanceDialogOpen}
            roboticArmId={selectedArmForMaintenance.id}
            roboticArmName={selectedArmForMaintenance.name}
            roboticArmModel={selectedArmForMaintenance.model}
            onSuccess={() => {
              fetchProductionLine()
              toast.success("Maintenance record created successfully")
            }}
          />
          <UpdateMaintenanceDialog
            open={updateMaintenanceDialogOpen}
            onOpenChange={setUpdateMaintenanceDialogOpen}
            roboticArmId={selectedArmForMaintenance.id}
            roboticArmName={selectedArmForMaintenance.name}
            onSuccess={() => {
              fetchProductionLine()
            }}
          />
        </>
      )}
    </div>
  )
}
