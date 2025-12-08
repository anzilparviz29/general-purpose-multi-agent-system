"use client"

import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { maintenanceService } from "@/lib/api/maintenance.service"
import { MaintenanceRecord, MaintenanceStatus } from "@/lib/types/maintenance"
import { 
  Calendar, 
  Clock, 
  User, 
  DollarSign, 
  Wrench, 
  FileText, 
  CheckCircle,
  AlertCircle,
  Activity
} from "lucide-react"

interface MaintenanceDetailsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  roboticArmId: string
  roboticArmName: string
}

export function MaintenanceDetailsDialog({
  open,
  onOpenChange,
  roboticArmId,
  roboticArmName,
}: MaintenanceDetailsDialogProps) {
  const [isLoading, setIsLoading] = useState(true)
  const [maintenanceRecord, setMaintenanceRecord] = useState<MaintenanceRecord | null>(null)

  useEffect(() => {
    if (open && roboticArmId) {
      fetchMaintenanceDetails()
    }
  }, [open, roboticArmId])

  const fetchMaintenanceDetails = async () => {
    try {
      setIsLoading(true)
      const records = await maintenanceService.getAll({ roboticArmId })
      
      // Get the latest active maintenance record
      const activeRecord = records.find(
        (record: MaintenanceRecord) =>
          record.status === MaintenanceStatus.SCHEDULED ||
          record.status === MaintenanceStatus.IN_PROGRESS ||
          record.status === MaintenanceStatus.ON_HOLD
      )
      
      setMaintenanceRecord(activeRecord || records[0] || null)
    } catch (error) {
      console.error("Failed to fetch maintenance details:", error)
      setMaintenanceRecord(null)
    } finally {
      setIsLoading(false)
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

  const getPriorityBadgeColor = (priority: string) => {
    switch (priority) {
      case "CRITICAL":
        return "bg-red-600"
      case "HIGH":
        return "bg-orange-500"
      case "MEDIUM":
        return "bg-yellow-500"
      case "LOW":
        return "bg-green-500"
      default:
        return "bg-gray-500"
    }
  }

  if (isLoading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Loading Maintenance Details</DialogTitle>
            <DialogDescription>
              Please wait while we load the maintenance details for {roboticArmName}
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </DialogContent>
      </Dialog>
    )
  }

  if (!maintenanceRecord) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>No Maintenance Records Found</DialogTitle>
            <DialogDescription>
              No active maintenance records found for {roboticArmName}
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wrench className="h-5 w-5 text-yellow-600" />
            Maintenance Details
          </DialogTitle>
          <DialogDescription>
            Detailed information for {roboticArmName}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Overdue Warning */}
          {maintenanceRecord.status === MaintenanceStatus.OVERDUE && (
            <div className="rounded-lg border-2 border-red-500 bg-red-50 dark:bg-red-950/20 p-4">
              <div className="flex items-center gap-2 text-red-700 dark:text-red-400">
                <AlertCircle className="h-5 w-5" />
                <div>
                  <p className="font-semibold">Maintenance Overdue</p>
                  <p className="text-sm">
                    This maintenance was due on {maintenanceRecord.dueDate ? new Date(maintenanceRecord.dueDate).toLocaleDateString() : 'N/A'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Activity ID and Status */}
          <div className="rounded-lg border p-4 bg-muted/50">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-sm text-muted-foreground">Activity ID</p>
                <p className="text-lg font-mono font-bold">{maintenanceRecord.activityId}</p>
              </div>
              <div className="flex gap-2">
                <Badge className={getStatusBadgeColor(maintenanceRecord.status)}>
                  {maintenanceRecord.status}
                </Badge>
                <Badge className={getPriorityBadgeColor(maintenanceRecord.priority)}>
                  {maintenanceRecord.priority}
                </Badge>
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Activity className="h-4 w-4 text-muted-foreground" />
              <span className="font-medium">{maintenanceRecord.type}</span>
            </div>
          </div>

          {/* Schedule Information */}
          <div className="space-y-3">
            <h3 className="font-semibold flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Schedule Information
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Scheduled Date</p>
                <p className="text-sm font-medium">
                  {new Date(maintenanceRecord.scheduledDate).toLocaleString()}
                </p>
              </div>
              {maintenanceRecord.startedAt && (
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Started At</p>
                  <p className="text-sm font-medium">
                    {new Date(maintenanceRecord.startedAt).toLocaleString()}
                  </p>
                </div>
              )}
              {maintenanceRecord.completedAt && (
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Completed At</p>
                  <p className="text-sm font-medium">
                    {new Date(maintenanceRecord.completedAt).toLocaleString()}
                  </p>
                </div>
              )}
              {maintenanceRecord.dueDate && (
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Due Date</p>
                  <p className="text-sm font-medium">
                    {new Date(maintenanceRecord.dueDate).toLocaleString()}
                  </p>
                </div>
              )}
            </div>
          </div>

          <Separator />

          {/* Description */}
          {maintenanceRecord.description && (
            <div className="space-y-2">
              <h3 className="font-semibold flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Description
              </h3>
              <p className="text-sm text-muted-foreground">{maintenanceRecord.description}</p>
            </div>
          )}

          {/* Issue & Root Cause */}
          {(maintenanceRecord.issueReported || maintenanceRecord.rootCause) && (
            <>
              <Separator />
              <div className="space-y-3">
                <h3 className="font-semibold flex items-center gap-2">
                  <AlertCircle className="h-4 w-4" />
                  Issue Details
                </h3>
                {maintenanceRecord.issueReported && (
                  <div className="space-y-1">
                    <p className="text-sm font-medium">Issue Reported</p>
                    <p className="text-sm text-muted-foreground">{maintenanceRecord.issueReported}</p>
                  </div>
                )}
                {maintenanceRecord.rootCause && (
                  <div className="space-y-1">
                    <p className="text-sm font-medium">Root Cause</p>
                    <p className="text-sm text-muted-foreground">{maintenanceRecord.rootCause}</p>
                  </div>
                )}
              </div>
            </>
          )}

          {/* Actions Taken */}
          {maintenanceRecord.actionsTaken && (
            <>
              <Separator />
              <div className="space-y-2">
                <h3 className="font-semibold flex items-center gap-2">
                  <CheckCircle className="h-4 w-4" />
                  Actions Taken
                </h3>
                <p className="text-sm text-muted-foreground">{maintenanceRecord.actionsTaken}</p>
              </div>
            </>
          )}

          {/* Personnel & Downtime */}
          <Separator />
          <div className="grid grid-cols-2 gap-4">
            {maintenanceRecord.technician && (
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Technician
                </p>
                <p className="text-sm font-medium">{maintenanceRecord.technician}</p>
              </div>
            )}
            {maintenanceRecord.downtimeHours !== null && maintenanceRecord.downtimeHours !== undefined && (
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Downtime
                </p>
                <p className="text-sm font-medium">{maintenanceRecord.downtimeHours.toFixed(1)} hours</p>
              </div>
            )}
            {maintenanceRecord.estimatedDowntimeHours !== null && maintenanceRecord.estimatedDowntimeHours !== undefined && (
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Estimated Downtime
                </p>
                <p className="text-sm font-medium">{maintenanceRecord.estimatedDowntimeHours.toFixed(1)} hours</p>
              </div>
            )}
            {maintenanceRecord.timeToRepairHours !== null && maintenanceRecord.timeToRepairHours !== undefined && (
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Time to Repair
                </p>
                <p className="text-sm font-medium">{maintenanceRecord.timeToRepairHours.toFixed(1)} hours</p>
              </div>
            )}
          </div>

          {/* Cost Breakdown */}
          {(maintenanceRecord.laborCost || maintenanceRecord.partsCost || maintenanceRecord.totalCost) && (
            <>
              <Separator />
              <div className="space-y-3">
                <h3 className="font-semibold flex items-center gap-2">
                  <DollarSign className="h-4 w-4" />
                  Cost Breakdown
                </h3>
                <div className="grid grid-cols-3 gap-4">
                  {maintenanceRecord.laborCost !== null && maintenanceRecord.laborCost !== undefined && (
                    <div className="space-y-1">
                      <p className="text-sm text-muted-foreground">Labor Cost</p>
                      <p className="text-sm font-medium">${maintenanceRecord.laborCost.toFixed(2)}</p>
                    </div>
                  )}
                  {maintenanceRecord.partsCost !== null && maintenanceRecord.partsCost !== undefined && (
                    <div className="space-y-1">
                      <p className="text-sm text-muted-foreground">Parts Cost</p>
                      <p className="text-sm font-medium">${maintenanceRecord.partsCost.toFixed(2)}</p>
                    </div>
                  )}
                  {maintenanceRecord.totalCost !== null && maintenanceRecord.totalCost !== undefined && (
                    <div className="space-y-1">
                      <p className="text-sm text-muted-foreground">Total Cost</p>
                      <p className="text-sm font-bold text-lg">${maintenanceRecord.totalCost.toFixed(2)}</p>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* Parts Replaced */}
          {maintenanceRecord.partsReplaced && (
            <>
              <Separator />
              <div className="space-y-2">
                <h3 className="font-semibold flex items-center gap-2">
                  <Wrench className="h-4 w-4" />
                  Parts Replaced
                </h3>
                <p className="text-sm text-muted-foreground">{maintenanceRecord.partsReplaced}</p>
              </div>
            </>
          )}

          {/* Next Maintenance */}
          {maintenanceRecord.nextMaintenanceDate && (
            <>
              <Separator />
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Next Scheduled Maintenance</p>
                <p className="text-sm font-medium">
                  {new Date(maintenanceRecord.nextMaintenanceDate).toLocaleDateString()}
                </p>
              </div>
            </>
          )}

          {/* Compliance */}
          {(maintenanceRecord.checklistCompleted || maintenanceRecord.documentationUrl) && (
            <>
              <Separator />
              <div className="space-y-3">
                <h3 className="font-semibold">Compliance & Documentation</h3>
                {maintenanceRecord.checklistCompleted && (
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <span className="text-sm">Maintenance checklist completed</span>
                  </div>
                )}
                {maintenanceRecord.documentationUrl && (
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Documentation</p>
                    <a 
                      href={maintenanceRecord.documentationUrl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-sm text-blue-600 hover:underline"
                    >
                      {maintenanceRecord.documentationUrl}
                    </a>
                  </div>
                )}
              </div>
            </>
          )}

          {/* Notes */}
          {maintenanceRecord.notes && (
            <>
              <Separator />
              <div className="space-y-2">
                <h3 className="font-semibold">Additional Notes</h3>
                <p className="text-sm text-muted-foreground">{maintenanceRecord.notes}</p>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
