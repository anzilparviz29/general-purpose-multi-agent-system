"use client"

import { useState, useEffect, forwardRef } from "react"
import { Bot, Loader2, Settings } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { roboticArmService } from "@/lib/api/robotic-arm.service"
import { RoboticArm } from "@/lib/types/robotic-arm"
import { toast } from "sonner"

interface RoboticArmSelectorProps {
  productionLineId: string
  productionLineName: string
  currentArms: RoboticArm[]
  numberOfStations: number | null
  onAssignmentChange: () => void
}

export const RoboticArmSelector = forwardRef<HTMLButtonElement, RoboticArmSelectorProps>(function RoboticArmSelector({
  productionLineId,
  productionLineName,
  currentArms,
  numberOfStations,
  onAssignmentChange,
}, ref) {
  const [open, setOpen] = useState(false)
  const [availableArms, setAvailableArms] = useState<RoboticArm[]>([])
  const [selectedArmIds, setSelectedArmIds] = useState<Set<string>>(new Set())
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  // Fetch available robotic arms when dialog opens
  useEffect(() => {
    if (open) {
      fetchAvailableArms()
      // Initialize selected arms with currently assigned arms
      setSelectedArmIds(new Set(currentArms.map(arm => arm.id)))
    }
  }, [open, currentArms])

  const fetchAvailableArms = async () => {
    setIsLoading(true)
    try {
      const response = await roboticArmService.getAll()
      if (response.success && response.data) {
        setAvailableArms(response.data)
      } else if (response.error) {
        toast.error('Failed to load robotic arms', {
          description: response.error.message
        })
      }
    } catch (error) {
      toast.error('Error loading robotic arms', {
        description: 'An unexpected error occurred'
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleToggleArm = (armId: string) => {
    setSelectedArmIds(prev => {
      const newSet = new Set(prev)
      if (newSet.has(armId)) {
        newSet.delete(armId)
      } else {
        // Check station limit before adding
        if (numberOfStations !== null && newSet.size >= numberOfStations) {
          toast.error('Station limit reached', {
            description: `Production line has only ${numberOfStations} stations. Cannot assign more arms.`
          })
          return prev
        }
        newSet.add(armId)
      }
      return newSet
    })
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      const currentArmIds = new Set(currentArms.map(arm => arm.id))
      const armsToAssign = Array.from(selectedArmIds).filter(id => !currentArmIds.has(id))
      const armsToUnassign = Array.from(currentArmIds).filter(id => !selectedArmIds.has(id))

      // Assign new arms
      if (armsToAssign.length > 0) {
        const { productionLineService } = await import('@/lib/api/production-line.service')
        const response = await productionLineService.assignRoboticArms(
          productionLineId,
          armsToAssign
        )
        
        if (!response.success) {
          const errorMsg = Array.isArray(response.error?.message)
            ? response.error.message.join(', ')
            : response.error?.message || 'Failed to assign robotic arms'
          throw new Error(errorMsg)
        }
      }

      // Unassign removed arms
      if (armsToUnassign.length > 0) {
        const { productionLineService } = await import('@/lib/api/production-line.service')
        const response = await productionLineService.unassignRoboticArms(
          productionLineId,
          armsToUnassign
        )
        
        if (!response.success) {
          const errorMsg = Array.isArray(response.error?.message)
            ? response.error.message.join(', ')
            : response.error?.message || 'Failed to unassign robotic arms'
          throw new Error(errorMsg)
        }
      }

      toast.success('Robotic arms updated', {
        description: `Successfully updated robotic arms for ${productionLineName}`
      })
      
      setOpen(false)
      onAssignmentChange()
    } catch (error) {
      toast.error('Failed to update robotic arms', {
        description: error instanceof Error ? error.message : 'An unexpected error occurred'
      })
    } finally {
      setIsSaving(false)
    }
  }

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'ONLINE':
        return 'default'
      case 'OFFLINE':
        return 'destructive'
      case 'MAINTENANCE':
        return 'secondary'
      case 'ERROR':
        return 'destructive'
      default:
        return 'outline'
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button ref={ref} variant="outline" size="default" className="gap-2">
          <Settings className="h-4 w-4" />
          <span className="hidden sm:inline">Manage Robotic Arms</span>
          <span className="sm:hidden">Manage</span>
          {currentArms.length > 0 && (
            <Badge variant="secondary" className="ml-1 px-1.5 py-0.5 text-xs">
              {currentArms.length}
            </Badge>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Select Robotic Arms</DialogTitle>
          <DialogDescription>
            Choose which robotic arms should be assigned to {productionLineName}
            {numberOfStations !== null && (
              <span className="block mt-1 text-sm font-medium">
                Station Limit: {selectedArmIds.size} / {numberOfStations}
              </span>
            )}
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <ScrollArea className="h-[400px] pr-4">
            <div className="space-y-2">
              {availableArms.length === 0 ? (
                <p className="text-center text-sm text-muted-foreground py-8">
                  No robotic arms available
                </p>
              ) : (
                availableArms.map((arm) => {
                  const isSelected = selectedArmIds.has(arm.id)
                  const isAssignedToOther = Boolean(arm.productionLineId && arm.productionLineId !== productionLineId)
                  const isLimitReached = numberOfStations !== null && 
                                         selectedArmIds.size >= numberOfStations && 
                                         !isSelected
                  
                  return (
                    <div
                      key={arm.id}
                      className={`flex items-start space-x-3 rounded-lg border p-3 ${
                        isAssignedToOther || isLimitReached ? 'opacity-50' : ''
                      }`}
                    >
                      <Checkbox
                        id={arm.id}
                        checked={isSelected}
                        onCheckedChange={() => handleToggleArm(arm.id)}
                        disabled={isAssignedToOther || isLimitReached}
                      />
                      <div className="flex-1 space-y-1">
                        <label
                          htmlFor={arm.id}
                          className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                        >
                          {arm.name}
                        </label>
                        <div className="flex items-center gap-2">
                          <Badge variant={getStatusBadgeVariant(arm.status)}>
                            {arm.status}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {arm.model} • {arm.location}
                          </span>
                        </div>
                        {isAssignedToOther && (
                          <p className="text-xs text-muted-foreground">
                            Assigned to another production line
                          </p>
                        )}
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </ScrollArea>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={isSaving}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSaving || isLoading}>
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              'Save Changes'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
})
