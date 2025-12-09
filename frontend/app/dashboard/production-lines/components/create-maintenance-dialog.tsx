"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { maintenanceService } from "@/lib/api/maintenance.service"
import { MaintenanceType, MaintenancePriority, MaintenanceStatus, CreateMaintenanceRecordDto } from "@/lib/types/maintenance"
import { toast } from "sonner"

interface CreateMaintenanceDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  roboticArmId: string
  roboticArmName: string
  roboticArmModel: string
  onSuccess?: () => void
}

interface MaintenanceFormData {
  type: MaintenanceType
  priority: MaintenancePriority
  scheduledDate: string
  dueDate: string
  description: string
  notes: string
  technician: string
  estimatedDowntimeHours: number
  issueReported: string
}

export function CreateMaintenanceDialog({
  open,
  onOpenChange,
  roboticArmId,
  roboticArmName,
  roboticArmModel,
  onSuccess,
}: CreateMaintenanceDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [selectedType, setSelectedType] = useState<MaintenanceType>(MaintenanceType.PREVENTIVE)
  const [selectedPriority, setSelectedPriority] = useState<MaintenancePriority>(MaintenancePriority.MEDIUM)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<MaintenanceFormData>({
    defaultValues: {
      type: MaintenanceType.PREVENTIVE,
      priority: MaintenancePriority.MEDIUM,
      scheduledDate: new Date().toISOString().split('T')[0],
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 7 days from now
    },
  })

  const onSubmit = async (data: MaintenanceFormData) => {
    try {
      setIsSubmitting(true)

      // Generate a unique activity ID
      const timestamp = Date.now()
      const random = Math.floor(Math.random() * 1000)
      const activityId = `MA-${new Date().getFullYear()}-${String(timestamp).slice(-6)}-${random}`

      const maintenanceData: CreateMaintenanceRecordDto = {
        activityId,
        roboticArmId,
        equipmentName: `${roboticArmName} (${roboticArmModel})`,
        type: selectedType,
        priority: selectedPriority,
        status: MaintenanceStatus.SCHEDULED,
        scheduledDate: new Date(data.scheduledDate).toISOString(),
        dueDate: data.dueDate ? new Date(data.dueDate).toISOString() : undefined,
        description: data.description,
        notes: data.notes || undefined,
        technician: data.technician || undefined,
        estimatedDowntimeHours: data.estimatedDowntimeHours || undefined,
        issueReported: data.issueReported || undefined,
        failureOccurred: false,
        checklistCompleted: false,
      }

      // Create the maintenance record
      await maintenanceService.create(maintenanceData)

      // Update the robotic arm status to MAINTENANCE
      const { roboticArmService } = await import("@/lib/api/robotic-arm.service")
      await roboticArmService.update(roboticArmId, {
        status: 'MAINTENANCE' as any
      })

      toast.success("Maintenance record created successfully", {
        description: `Activity ID: ${activityId} - Robotic arm set to maintenance mode`,
      })

      reset()
      onOpenChange(false)
      onSuccess?.()
    } catch (error) {
      console.error("Failed to create maintenance record:", error)
      toast.error("Failed to create maintenance record", {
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

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Maintenance Record</DialogTitle>
          <DialogDescription>
            Schedule maintenance for {roboticArmName} ({roboticArmModel})
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {/* Maintenance Type */}
            <div className="space-y-2">
              <Label htmlFor="type">Maintenance Type *</Label>
              <Select
                value={selectedType}
                onValueChange={(value) => setSelectedType(value as MaintenanceType)}
              >
                <SelectTrigger id="type">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={MaintenanceType.PREVENTIVE}>Preventive</SelectItem>
                  <SelectItem value={MaintenanceType.CORRECTIVE}>Corrective</SelectItem>
                  <SelectItem value={MaintenanceType.EMERGENCY}>Emergency</SelectItem>
                  <SelectItem value={MaintenanceType.PREDICTIVE}>Predictive</SelectItem>
                  <SelectItem value={MaintenanceType.INSPECTION}>Inspection</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Priority */}
            <div className="space-y-2">
              <Label htmlFor="priority">Priority *</Label>
              <Select
                value={selectedPriority}
                onValueChange={(value) => setSelectedPriority(value as MaintenancePriority)}
              >
                <SelectTrigger id="priority">
                  <SelectValue placeholder="Select priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={MaintenancePriority.CRITICAL}>Critical</SelectItem>
                  <SelectItem value={MaintenancePriority.HIGH}>High</SelectItem>
                  <SelectItem value={MaintenancePriority.MEDIUM}>Medium</SelectItem>
                  <SelectItem value={MaintenancePriority.LOW}>Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Scheduled Date */}
            <div className="space-y-2">
              <Label htmlFor="scheduledDate">Scheduled Date *</Label>
              <Input
                id="scheduledDate"
                type="date"
                {...register("scheduledDate", { required: "Scheduled date is required" })}
              />
              {errors.scheduledDate && (
                <p className="text-sm text-destructive">{errors.scheduledDate.message}</p>
              )}
            </div>

            {/* Due Date */}
            <div className="space-y-2">
              <Label htmlFor="dueDate">Due Date</Label>
              <Input
                id="dueDate"
                type="date"
                {...register("dueDate")}
              />
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description *</Label>
            <Textarea
              id="description"
              placeholder="Describe the maintenance work to be performed..."
              {...register("description", { required: "Description is required" })}
              rows={3}
            />
            {errors.description && (
              <p className="text-sm text-destructive">{errors.description.message}</p>
            )}
          </div>

          {/* Issue Reported */}
          <div className="space-y-2">
            <Label htmlFor="issueReported">Issue Reported</Label>
            <Textarea
              id="issueReported"
              placeholder="Describe any issues or symptoms observed..."
              {...register("issueReported")}
              rows={2}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Technician */}
            <div className="space-y-2">
              <Label htmlFor="technician">Technician</Label>
              <Input
                id="technician"
                placeholder="John Doe"
                {...register("technician")}
              />
            </div>

            {/* Estimated Downtime */}
            <div className="space-y-2">
              <Label htmlFor="estimatedDowntimeHours">Estimated Downtime (hours)</Label>
              <Input
                id="estimatedDowntimeHours"
                type="number"
                step="0.5"
                placeholder="2.5"
                {...register("estimatedDowntimeHours", { valueAsNumber: true })}
              />
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Additional Notes</Label>
            <Textarea
              id="notes"
              placeholder="Any additional information or special instructions..."
              {...register("notes")}
              rows={2}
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
                  Creating...
                </>
              ) : (
                "Create Maintenance Record"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
