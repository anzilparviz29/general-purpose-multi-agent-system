"use client"

import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { maintenanceService } from "@/lib/api/maintenance.service"
import { MaintenanceStatus, MaintenanceRecord } from "@/lib/types/maintenance"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { CheckCircle } from "lucide-react"

interface UpdateMaintenanceDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  roboticArmId: string
  roboticArmName: string
  onSuccess?: () => void
}

interface UpdateMaintenanceFormData {
  status: MaintenanceStatus
  notes: string
  actionsTaken: string
  rootCause: string
  downtimeHours: number
  technician: string
  partsReplaced: string
  laborCost: number
  partsCost: number
  totalCost: number
  timeToRepairHours: number
  nextMaintenanceDate: string
  checklistCompleted: boolean
  documentationUrl: string
}

export function UpdateMaintenanceDialog({
  open,
  onOpenChange,
  roboticArmId,
  roboticArmName,
  onSuccess,
}: UpdateMaintenanceDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [maintenanceRecord, setMaintenanceRecord] = useState<MaintenanceRecord | null>(null)
  const [selectedStatus, setSelectedStatus] = useState<MaintenanceStatus>(MaintenanceStatus.IN_PROGRESS)

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<UpdateMaintenanceFormData>()

  // Fetch the latest maintenance record for this robotic arm
  useEffect(() => {
    if (open && roboticArmId) {
      fetchLatestMaintenanceRecord()
    }
  }, [open, roboticArmId])

  const fetchLatestMaintenanceRecord = async () => {
    try {
      setIsLoading(true)
      const records = await maintenanceService.getAll({ roboticArmId })
      
      // Find the most recent non-completed maintenance record
      const activeRecord = records.find(
        (record) => 
          record.status === MaintenanceStatus.SCHEDULED || 
          record.status === MaintenanceStatus.IN_PROGRESS ||
          record.status === MaintenanceStatus.ON_HOLD
      )

      if (activeRecord) {
        setMaintenanceRecord(activeRecord)
        setSelectedStatus(activeRecord.status as MaintenanceStatus)
        reset({
          status: activeRecord.status as MaintenanceStatus,
          notes: activeRecord.notes || '',
          actionsTaken: activeRecord.actionsTaken || '',
          rootCause: activeRecord.rootCause || '',
        })
      } else {
        toast.error("No active maintenance record found for this robotic arm")
        onOpenChange(false)
      }
    } catch (error) {
      console.error("Failed to fetch maintenance record:", error)
      toast.error("Failed to fetch maintenance record")
      onOpenChange(false)
    } finally {
      setIsLoading(false)
    }
  }

  const onSubmit = async (data: UpdateMaintenanceFormData) => {
    if (!maintenanceRecord) return

    try {
      setIsSubmitting(true)

      const updateData: any = {
        status: selectedStatus,
        notes: data.notes || undefined,
        actionsTaken: data.actionsTaken || undefined,
        rootCause: data.rootCause || undefined,
      }

      // Add timestamps based on status
      if (selectedStatus === MaintenanceStatus.IN_PROGRESS && maintenanceRecord.status === MaintenanceStatus.SCHEDULED) {
        updateData.startedAt = new Date().toISOString()
      }

      if (selectedStatus === MaintenanceStatus.COMPLETED) {
        updateData.completedAt = new Date().toISOString()
        if (!maintenanceRecord.startedAt) {
          updateData.startedAt = new Date().toISOString()
        }
        
        // Add all required completion fields
        updateData.downtimeHours = data.downtimeHours
        updateData.technician = data.technician
        updateData.partsReplaced = data.partsReplaced || undefined
        updateData.laborCost = data.laborCost || 0
        updateData.partsCost = data.partsCost || 0
        updateData.totalCost = data.totalCost || (data.laborCost || 0) + (data.partsCost || 0)
        updateData.timeToRepairHours = data.timeToRepairHours
        updateData.nextMaintenanceDate = data.nextMaintenanceDate ? new Date(data.nextMaintenanceDate).toISOString() : undefined
        updateData.checklistCompleted = data.checklistCompleted || false
        updateData.documentationUrl = data.documentationUrl || undefined
      }

      // Update the maintenance record
      await maintenanceService.update(maintenanceRecord.id, updateData)

      // Update the robotic arm status based on maintenance status
      const { roboticArmService } = await import("@/lib/api/robotic-arm.service")
      
      if (selectedStatus === MaintenanceStatus.COMPLETED || selectedStatus === MaintenanceStatus.CANCELLED) {
        // Set arm back to ONLINE when maintenance is completed or cancelled
        await roboticArmService.update(roboticArmId, {
          status: 'ONLINE' as any,
          lastMaintenanceAt: new Date().toISOString() as any
        })
        toast.success("Maintenance completed", {
          description: `${roboticArmName} is now back online`,
        })
      } else {
        toast.success("Maintenance record updated", {
          description: `Status: ${selectedStatus}`,
        })
      }

      reset()
      onOpenChange(false)
      onSuccess?.()
    } catch (error) {
      console.error("Failed to update maintenance record:", error)
      toast.error("Failed to update maintenance record", {
        description: error instanceof Error ? error.message : "An unexpected error occurred",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleClose = () => {
    if (!isSubmitting) {
      reset()
      onOpenChange(false)
    }
  }

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case MaintenanceStatus.SCHEDULED:
        return "bg-blue-500"
      case MaintenanceStatus.IN_PROGRESS:
        return "bg-yellow-500"
      case MaintenanceStatus.COMPLETED:
        return "bg-green-500"
      case MaintenanceStatus.CANCELLED:
        return "bg-gray-500"
      case MaintenanceStatus.OVERDUE:
        return "bg-red-500"
      case MaintenanceStatus.ON_HOLD:
        return "bg-orange-500"
      default:
        return "bg-gray-500"
    }
  }

  if (isLoading) {
    return (
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Loading Maintenance Record</DialogTitle>
            <DialogDescription>Please wait while we load the maintenance details...</DialogDescription>
          </DialogHeader>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </DialogContent>
      </Dialog>
    )
  }

  if (!maintenanceRecord) {
    return null
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Update Maintenance Record</DialogTitle>
          <DialogDescription>
            Update maintenance status and details for {roboticArmName}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Current Maintenance Info */}
          <div className="rounded-lg border p-4 bg-muted/50 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Activity ID:</span>
              <span className="text-sm font-mono">{maintenanceRecord.activityId}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Type:</span>
              <Badge variant="outline">{maintenanceRecord.type}</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Priority:</span>
              <Badge variant="outline">{maintenanceRecord.priority}</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Current Status:</span>
              <Badge className={getStatusBadgeColor(maintenanceRecord.status)}>
                {maintenanceRecord.status}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Scheduled:</span>
              <span className="text-sm">
                {new Date(maintenanceRecord.scheduledDate).toLocaleDateString()}
              </span>
            </div>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Status Update */}
            <div className="space-y-2">
              <Label htmlFor="status">Update Status *</Label>
              <Select
                value={selectedStatus}
                onValueChange={(value) => setSelectedStatus(value as MaintenanceStatus)}
              >
                <SelectTrigger id="status">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={MaintenanceStatus.SCHEDULED}>Scheduled</SelectItem>
                  <SelectItem value={MaintenanceStatus.IN_PROGRESS}>In Progress</SelectItem>
                  <SelectItem value={MaintenanceStatus.ON_HOLD}>On Hold</SelectItem>
                  <SelectItem value={MaintenanceStatus.COMPLETED}>Completed</SelectItem>
                  <SelectItem value={MaintenanceStatus.CANCELLED}>Cancelled</SelectItem>
                </SelectContent>
              </Select>
              {selectedStatus === MaintenanceStatus.COMPLETED && (
                <p className="text-sm text-muted-foreground">
                  ⚠️ Completing this maintenance will set the robotic arm back to ONLINE status
                </p>
              )}
              {selectedStatus === MaintenanceStatus.CANCELLED && (
                <p className="text-sm text-muted-foreground">
                  ⚠️ Cancelling this maintenance will set the robotic arm back to ONLINE status
                </p>
              )}
            </div>

            {/* Actions Taken */}
            <div className="space-y-2">
              <Label htmlFor="actionsTaken">Actions Taken</Label>
              <Textarea
                id="actionsTaken"
                placeholder="Describe the actions performed during maintenance..."
                {...register("actionsTaken")}
                rows={3}
              />
            </div>

            {/* Root Cause */}
            {(selectedStatus === MaintenanceStatus.COMPLETED || selectedStatus === MaintenanceStatus.IN_PROGRESS) && (
              <div className="space-y-2">
                <Label htmlFor="rootCause">Root Cause (if applicable)</Label>
                <Textarea
                  id="rootCause"
                  placeholder="Describe the root cause of the issue..."
                  {...register("rootCause")}
                  rows={2}
                />
              </div>
            )}

            {/* Completion Fields - Only shown when status is COMPLETED */}
            {selectedStatus === MaintenanceStatus.COMPLETED && (
              <div className="space-y-4 border rounded-lg p-4 bg-muted/30">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                  <h3 className="font-semibold">Completion Details (Required)</h3>
                </div>
                <p className="text-sm text-muted-foreground mb-4">
                  Please provide the following information to complete this maintenance record.
                </p>

                {/* Technician */}
                <div className="space-y-2">
                  <Label htmlFor="technician">Technician Name *</Label>
                  <Input
                    id="technician"
                    placeholder="Enter technician name"
                    {...register("technician", {
                      required: selectedStatus === MaintenanceStatus.COMPLETED ? "Technician name is required" : false,
                    })}
                  />
                  {errors.technician && (
                    <p className="text-sm text-red-500">{errors.technician.message}</p>
                  )}
                </div>

                {/* Downtime and Repair Time */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="downtimeHours">Actual Downtime (hours) *</Label>
                    <Input
                      id="downtimeHours"
                      type="number"
                      step="0.1"
                      min="0"
                      placeholder="0.0"
                      {...register("downtimeHours", {
                        required: selectedStatus === MaintenanceStatus.COMPLETED ? "Downtime is required" : false,
                        min: { value: 0, message: "Downtime must be positive" },
                        valueAsNumber: true,
                      })}
                    />
                    {errors.downtimeHours && (
                      <p className="text-sm text-red-500">{errors.downtimeHours.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="timeToRepairHours">Time to Repair (hours) *</Label>
                    <Input
                      id="timeToRepairHours"
                      type="number"
                      step="0.1"
                      min="0"
                      placeholder="0.0"
                      {...register("timeToRepairHours", {
                        required: selectedStatus === MaintenanceStatus.COMPLETED ? "Repair time is required" : false,
                        min: { value: 0, message: "Repair time must be positive" },
                        valueAsNumber: true,
                      })}
                    />
                    {errors.timeToRepairHours && (
                      <p className="text-sm text-red-500">{errors.timeToRepairHours.message}</p>
                    )}
                  </div>
                </div>

                {/* Parts Replaced */}
                <div className="space-y-2">
                  <Label htmlFor="partsReplaced">Parts Replaced</Label>
                  <Textarea
                    id="partsReplaced"
                    placeholder="List all parts that were replaced..."
                    {...register("partsReplaced")}
                    rows={2}
                  />
                </div>

                {/* Costs */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="laborCost">Labor Cost ($)</Label>
                    <Input
                      id="laborCost"
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      {...register("laborCost", {
                        min: { value: 0, message: "Cost must be positive" },
                        valueAsNumber: true,
                      })}
                    />
                    {errors.laborCost && (
                      <p className="text-sm text-red-500">{errors.laborCost.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="partsCost">Parts Cost ($)</Label>
                    <Input
                      id="partsCost"
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      {...register("partsCost", {
                        min: { value: 0, message: "Cost must be positive" },
                        valueAsNumber: true,
                      })}
                    />
                    {errors.partsCost && (
                      <p className="text-sm text-red-500">{errors.partsCost.message}</p>
                    )}
                  </div>
                </div>

                {/* Total Cost (calculated) */}
                <div className="space-y-2">
                  <Label htmlFor="totalCost">Total Cost ($)</Label>
                  <Input
                    id="totalCost"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    {...register("totalCost", {
                      min: { value: 0, message: "Cost must be positive" },
                      valueAsNumber: true,
                    })}
                    value={((watch("laborCost") || 0) + (watch("partsCost") || 0)).toFixed(2)}
                    readOnly
                    className="bg-muted"
                  />
                  <p className="text-xs text-muted-foreground">Auto-calculated from labor and parts cost</p>
                </div>

                {/* Next Maintenance Date */}
                <div className="space-y-2">
                  <Label htmlFor="nextMaintenanceDate">Next Maintenance Date</Label>
                  <Input
                    id="nextMaintenanceDate"
                    type="date"
                    {...register("nextMaintenanceDate")}
                  />
                </div>

                {/* Checklist and Documentation */}
                <div className="space-y-4">
                  <div className="flex items-center space-x-2">
                    <input
                      id="checklistCompleted"
                      type="checkbox"
                      {...register("checklistCompleted")}
                      className="h-4 w-4 rounded border-gray-300"
                    />
                    <Label htmlFor="checklistCompleted" className="text-sm font-normal cursor-pointer">
                      Maintenance checklist completed
                    </Label>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="documentationUrl">Documentation URL</Label>
                    <Input
                      id="documentationUrl"
                      type="url"
                      placeholder="https://..."
                      {...register("documentationUrl")}
                    />
                    <p className="text-xs text-muted-foreground">Link to maintenance report or documentation</p>
                  </div>
                </div>
              </div>
            )}

            {/* Additional Notes */}
            <div className="space-y-2">
              <Label htmlFor="notes">Additional Notes</Label>
              <Textarea
                id="notes"
                placeholder="Add any additional notes or observations..."
                {...register("notes")}
                rows={3}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <div className="h-4 w-4 mr-2 animate-spin rounded-full border-2 border-current border-t-transparent" />
                    Updating...
                  </>
                ) : (
                  "Update Maintenance"
                )}
              </Button>
            </DialogFooter>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  )
}
