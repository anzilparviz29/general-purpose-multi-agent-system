"use client"

import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { maintenanceService } from "@/lib/api/maintenance.service"
import { MaintenanceStatus, MaintenanceRecord } from "@/lib/types/maintenance"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"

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
