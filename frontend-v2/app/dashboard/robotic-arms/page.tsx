"use client"

import { useRouter } from "next/navigation"
import { useState, useEffect, useCallback } from "react"
import { Bot, Thermometer, Activity, Clock, AlertCircle, CheckCircle, AlertTriangle, Settings, MoreVertical, Eye, Pencil, Trash2 } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import { DynamicFormDialog } from "@/components/dynamic-form-dialog"
import { roboticArmFormConfig } from "@/components/form-configs"
import { roboticArmService } from "@/lib/api/robotic-arm.service"
import { RoboticArm, CreateRoboticArmDto, UpdateRoboticArmDto, ArmStatus } from "@/lib/types/robotic-arm"
import { roboticArmSchema } from "@/lib/validations/robotic-arm.schema"

export default function RoboticArmsPage() {
  const router = useRouter()
  const [roboticArms, setRoboticArms] = useState<RoboticArm[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editingArm, setEditingArm] = useState<RoboticArm | null>(null)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  
  // Fetch robotic arms from backend
  const fetchRoboticArms = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    
    try {
      const response = await roboticArmService.getAll()
      
      if (response.success && response.data) {
        setRoboticArms(response.data)
      } else if (response.error) {
        const errorMsg = Array.isArray(response.error.message) 
          ? response.error.message[0] 
          : response.error.message
        setError(errorMsg)
        console.error("Failed to fetch robotic arms:", response.error)
      }
    } catch (err) {
      setError("Failed to connect to the server. Please check if the backend is running.")
      console.error("Error fetching robotic arms:", err)
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Load data on mount
  useEffect(() => {
    fetchRoboticArms()
  }, [fetchRoboticArms])
  
  const handleAddRoboticArm = async (formData: Record<string, string>) => {
    try {
      // Convert form data to CreateRoboticArmDto
      const dto: CreateRoboticArmDto = {
        name: formData.name,
        model: formData.model,
        manufacturer: formData.manufacturer,
        serialNumber: formData.serialNumber.toUpperCase(),
        status: formData.status as ArmStatus | undefined,
        installationDate: formData.installationDate,
        lastMaintenanceAt: formData.lastMaintenanceAt || undefined,
        operationalHours: formData.operationalHours ? Number(formData.operationalHours) : undefined,
        maxReach: Number(formData.maxReach),
        payload: Number(formData.payload),
        repeatability: Number(formData.repeatability),
        ipRating: formData.ipRating?.toUpperCase() || undefined,
        voltage: Number(formData.voltage),
        powerConsumption: Number(formData.powerConsumption),
        location: formData.location,
        description: formData.description || undefined,
      }

      // Call API to create robotic arm
      const response = await roboticArmService.create(dto)

      if (response.success && response.data) {
        // Success: refresh the list
        await fetchRoboticArms()
        
        // Show success message (you can add a toast notification here)
        console.log("Robotic arm created successfully:", response.data)
      } else if (response.error) {
        // Handle validation errors
        const errorMsg = Array.isArray(response.error.message)
          ? response.error.message.join(', ')
          : response.error.message
        
        // Show error to user (you can add a toast notification here)
        alert(`Failed to create robotic arm: ${errorMsg}`)
        console.error("Failed to create robotic arm:", response.error)
        
        // Re-throw to prevent dialog from closing
        throw new Error(errorMsg)
      }
    } catch (err) {
      console.error("Error creating robotic arm:", err)
      throw err // Re-throw to prevent dialog from closing
    }
  }

  const handleEditRoboticArm = async (formData: Record<string, string>) => {
    if (!editingArm) return

    try {
      // Convert form data to UpdateRoboticArmDto
      const dto: UpdateRoboticArmDto = {
        name: formData.name,
        model: formData.model,
        manufacturer: formData.manufacturer,
        serialNumber: formData.serialNumber,
        status: formData.status as ArmStatus,
        location: formData.location,
        installationDate: formData.installationDate,
        lastMaintenanceAt: formData.lastMaintenanceAt,
        operationalHours: parseFloat(formData.operationalHours),
        maxReach: parseFloat(formData.maxReach),
        payload: parseFloat(formData.payload),
        repeatability: parseFloat(formData.repeatability),
        voltage: parseFloat(formData.voltage),
        powerConsumption: parseFloat(formData.powerConsumption),
        ipRating: formData.ipRating,
        description: formData.description,
      }

      // Call API to update robotic arm
      const response = await roboticArmService.update(editingArm.id, dto)

      if (response.success && response.data) {
        // Success: refresh the list and close dialog
        await fetchRoboticArms()
        setIsEditDialogOpen(false)
        setEditingArm(null)
        console.log("Robotic arm updated successfully:", response.data)
      } else if (response.error) {
        const errorMsg = Array.isArray(response.error.message)
          ? response.error.message.join(", ")
          : response.error.message
        alert(`Failed to update robotic arm: ${errorMsg}`)
        console.error("Failed to update robotic arm:", response.error)
        throw new Error(errorMsg)
      }
    } catch (err) {
      console.error("Error updating robotic arm:", err)
      throw err
    }
  }

  const handleEditClick = (arm: RoboticArm, e: React.MouseEvent) => {
    e.stopPropagation() // Prevent card click navigation
    setEditingArm(arm)
    setIsEditDialogOpen(true)
  }

  const handleViewClick = (armId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    router.push(`/dashboard/robotic-arms/${armId}`)
  }

  const handleDeleteClick = async (arm: RoboticArm, e: React.MouseEvent) => {
    e.stopPropagation()
    
    // Confirm deletion
    if (!confirm(`Are you sure you want to delete "${arm.name}"? This action cannot be undone.`)) {
      return
    }

    try {
      const response = await roboticArmService.delete(arm.id)

      if (response.success) {
        // Success: refresh the list
        await fetchRoboticArms()
        console.log("Robotic arm deleted successfully")
      } else if (response.error) {
        const errorMsg = Array.isArray(response.error.message)
          ? response.error.message.join(", ")
          : response.error.message
        alert(`Failed to delete robotic arm: ${errorMsg}`)
        console.error("Failed to delete robotic arm:", response.error)
      }
    } catch (err) {
      console.error("Error deleting robotic arm:", err)
      alert("An unexpected error occurred while deleting the robotic arm")
    }
  }

  const getRoboticArmFormData = (arm: RoboticArm): Record<string, string> => {
    // Helper to convert Date/string to YYYY-MM-DD format
    const formatDate = (date: Date | string | null | undefined): string => {
      if (!date) return ""
      const dateObj = typeof date === "string" ? new Date(date) : date
      return dateObj.toISOString().split("T")[0]
    }

    return {
      name: arm.name,
      model: arm.model,
      manufacturer: arm.manufacturer,
      serialNumber: arm.serialNumber,
      status: arm.status,
      location: arm.location,
      installationDate: formatDate(arm.installationDate),
      lastMaintenanceAt: formatDate(arm.lastMaintenanceAt),
      operationalHours: arm.operationalHours.toString(),
      maxReach: arm.maxReach.toString(),
      payload: arm.payload.toString(),
      repeatability: arm.repeatability.toString(),
      voltage: arm.voltage.toString(),
      powerConsumption: arm.powerConsumption.toString(),
      ipRating: arm.ipRating || "",
      description: arm.description || "",
    }
  }

  const getStatusVariant = (status: ArmStatus) => {
    switch (status) {
      case ArmStatus.ERROR:
        return "destructive"
      case ArmStatus.MAINTENANCE:
        return "default"
      case ArmStatus.OFFLINE:
        return "secondary"
      case ArmStatus.ONLINE:
        return "outline"
      default:
        return "outline"
    }
  }

  // Calculate statistics
  const totalArms = roboticArms.length
  const operationalArms = roboticArms.filter(arm => 
    arm.status === ArmStatus.ONLINE || arm.status === ArmStatus.MAINTENANCE
  ).length
  const criticalAlerts = roboticArms.filter(arm => arm.status === ArmStatus.ERROR).length
  
  // Calculate average power consumption as a metric
  const avgPowerConsumption = roboticArms.length > 0
    ? Math.round(roboticArms.reduce((sum, arm) => sum + arm.powerConsumption, 0) / roboticArms.length)
    : 0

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
          validationSchema={roboticArmSchema}
        />
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]" />
            <p className="mt-4 text-muted-foreground">Loading robotic arms...</p>
          </div>
        </div>
      )}

      {/* Error State */}
      {error && !isLoading && (
        <Card className="border-destructive">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 text-destructive">
              <AlertCircle className="h-5 w-5" />
              <div>
                <p className="font-semibold">Failed to load robotic arms</p>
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
              <CardTitle className="text-sm font-medium">Total Arms</CardTitle>
              <Bot className="text-muted-foreground h-4 w-4" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalArms}</div>
              <p className="text-muted-foreground text-xs">Across production lines</p>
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
                {totalArms > 0 ? Math.round((operationalArms / totalArms) * 100) : 0}% uptime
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
              <CardTitle className="text-sm font-medium">Avg Power</CardTitle>
              <Activity className="text-muted-foreground h-4 w-4" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{avgPowerConsumption}W</div>
              <p className="text-muted-foreground text-xs">Power consumption</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Robotic Arms Grid */}
      {!isLoading && !error && roboticArms.length === 0 && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-12">
              <Bot className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No robotic arms found</h3>
              <p className="text-muted-foreground mb-4">
                Get started by adding your first robotic arm to the system.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {!isLoading && !error && roboticArms.length > 0 && (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {roboticArms.map((arm) => (
            <Card 
              key={arm.id} 
              className="flex flex-col cursor-pointer transition-all hover:shadow-lg hover:border-primary/50"
              onClick={() => router.push(`/dashboard/robotic-arms/${arm.id}`)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                      <Bot className="h-5 w-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-base truncate">
                        {arm.name}
                      </CardTitle>
                      <CardDescription className="text-xs mt-0.5">{arm.location}</CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                        >
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuItem onClick={(e) => handleViewClick(arm.id, e)}>
                          <Eye className="mr-2 h-4 w-4" />
                          <span>View Details</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={(e) => handleEditClick(arm, e)}>
                          <Pencil className="mr-2 h-4 w-4" />
                          <span>Edit</span>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem 
                          onClick={(e) => handleDeleteClick(arm, e)}
                          className="text-destructive focus:text-destructive"
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          <span>Delete</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                    <Badge variant={getStatusVariant(arm.status)}>
                      {arm.status}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex-1 space-y-4">
                {/* Key Specifications */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Model</span>
                    <span className="font-semibold">{arm.model}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Manufacturer</span>
                    <span className="font-semibold">{arm.manufacturer}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Serial Number</span>
                    <span className="font-mono text-xs">{arm.serialNumber}</span>
                  </div>
                </div>

                {/* Technical Specs Grid */}
                <div className="grid grid-cols-2 gap-3 pt-2 border-t">
                  <div className="space-y-1">
                    <span className="text-[10px] text-muted-foreground font-medium">Max Reach</span>
                    <p className="text-sm font-bold">{arm.maxReach} mm</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] text-muted-foreground font-medium">Payload</span>
                    <p className="text-sm font-bold">{arm.payload} kg</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] text-muted-foreground font-medium">Repeatability</span>
                    <p className="text-sm font-bold">{arm.repeatability} mm</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] text-muted-foreground font-medium">Voltage</span>
                    <p className="text-sm font-bold">{arm.voltage} V</p>
                  </div>
                </div>

                {/* Operational Info */}
                <div className="pt-2 border-t space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Operational Hours</span>
                    <span className="font-semibold">{arm.operationalHours.toLocaleString()} hrs</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Power Consumption</span>
                    <span className="font-semibold">{arm.powerConsumption} W</span>
                  </div>
                  {arm.ipRating && (
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">IP Rating</span>
                      <span className="font-semibold">{arm.ipRating}</span>
                    </div>
                  )}
                </div>

                {/* Status Alert for ERROR */}
                {arm.status === ArmStatus.ERROR && (
                  <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
                    <AlertCircle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-xs font-medium text-destructive">
                        System Error Detected
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        Immediate attention required
                      </p>
                    </div>
                  </div>
                )}

                {/* Maintenance Alert */}
                {arm.status === ArmStatus.MAINTENANCE && (
                  <div className="flex items-start gap-2 rounded-lg border border-yellow-500/30 bg-yellow-500/5 p-3">
                    <AlertTriangle className="h-4 w-4 text-yellow-600 shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-xs font-medium text-yellow-600">
                        Under Maintenance
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        Last maintained: {new Date(arm.lastMaintenanceAt || arm.installationDate).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Edit Dialog */}
      {editingArm && (
        <DynamicFormDialog
          config={{
            ...roboticArmFormConfig,
            title: "Edit Robotic Arm",
            description: `Update details for ${editingArm.name}`,
            submitLabel: "Update Robotic Arm",
          }}
          onSubmit={handleEditRoboticArm}
          open={isEditDialogOpen}
          onOpenChange={setIsEditDialogOpen}
          initialValues={getRoboticArmFormData(editingArm)}
          validationSchema={roboticArmSchema}
        />
      )}
    </div>
  )
}
