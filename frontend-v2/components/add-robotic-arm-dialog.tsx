"use client"

import { useState } from "react"
import { Bot, Plus } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"

interface AddRoboticArmDialogProps {
  trigger?: React.ReactNode
  onAdd?: (armData: RoboticArmFormData) => void
}

export interface RoboticArmFormData {
  name: string
  armId: string
  line: string
  model: string
  manufacturer: string
  serialNumber: string
  installationDate: string
  specifications: string
}

export function AddRoboticArmDialog({ trigger, onAdd }: AddRoboticArmDialogProps) {
  const [open, setOpen] = useState(false)
  const [formData, setFormData] = useState<RoboticArmFormData>({
    name: "",
    armId: "",
    line: "",
    model: "",
    manufacturer: "",
    serialNumber: "",
    installationDate: "",
    specifications: "",
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    // Call the onAdd callback if provided
    if (onAdd) {
      onAdd(formData)
    }
    
    // Log the data (in real app, this would be an API call)
    console.log("Adding new robotic arm:", formData)
    
    // Reset form and close dialog
    setFormData({
      name: "",
      armId: "",
      line: "",
      model: "",
      manufacturer: "",
      serialNumber: "",
      installationDate: "",
      specifications: "",
    })
    setOpen(false)
  }

  const handleChange = (field: keyof RoboticArmFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const isFormValid = formData.name && formData.armId && formData.line && formData.model

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button size="lg" className="gap-2">
            <Plus className="h-5 w-5" />
            Add Robotic Arm
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <Bot className="h-5 w-5 text-primary" />
            </div>
            <div>
              <DialogTitle>Add New Robotic Arm</DialogTitle>
              <DialogDescription>
                Enter the details for the new robotic arm to add it to your production line
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6 py-4">
          <div className="grid gap-6 md:grid-cols-2">
            {/* Arm Name */}
            <div className="space-y-2">
              <Label htmlFor="name">Arm Name *</Label>
              <Input
                id="name"
                placeholder="e.g., Assembly Arm Alpha"
                value={formData.name}
                onChange={(e) => handleChange("name", e.target.value)}
                required
              />
            </div>

            {/* Arm ID */}
            <div className="space-y-2">
              <Label htmlFor="armId">Arm ID *</Label>
              <Input
                id="armId"
                placeholder="e.g., RA-01"
                value={formData.armId}
                onChange={(e) => handleChange("armId", e.target.value)}
                required
              />
            </div>

            {/* Production Line */}
            <div className="space-y-2">
              <Label htmlFor="line">Production Line *</Label>
              <Select
                value={formData.line}
                onValueChange={(value) => handleChange("line", value)}
                required
              >
                <SelectTrigger id="line">
                  <SelectValue placeholder="Select a production line" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Line A - Assembly">Line A - Assembly</SelectItem>
                  <SelectItem value="Line B - Welding">Line B - Welding</SelectItem>
                  <SelectItem value="Line C - Packaging">Line C - Packaging</SelectItem>
                  <SelectItem value="Line D - Quality Check">Line D - Quality Check</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Model */}
            <div className="space-y-2">
              <Label htmlFor="model">Model *</Label>
              <Input
                id="model"
                placeholder="e.g., ABB IRB 6700"
                value={formData.model}
                onChange={(e) => handleChange("model", e.target.value)}
                required
              />
            </div>

            {/* Manufacturer */}
            <div className="space-y-2">
              <Label htmlFor="manufacturer">Manufacturer</Label>
              <Input
                id="manufacturer"
                placeholder="e.g., ABB Robotics"
                value={formData.manufacturer}
                onChange={(e) => handleChange("manufacturer", e.target.value)}
              />
            </div>

            {/* Serial Number */}
            <div className="space-y-2">
              <Label htmlFor="serialNumber">Serial Number</Label>
              <Input
                id="serialNumber"
                placeholder="e.g., SN-2025-001234"
                value={formData.serialNumber}
                onChange={(e) => handleChange("serialNumber", e.target.value)}
              />
            </div>

            {/* Installation Date */}
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="installationDate">Installation Date</Label>
              <Input
                id="installationDate"
                type="date"
                value={formData.installationDate}
                onChange={(e) => handleChange("installationDate", e.target.value)}
              />
            </div>

            {/* Specifications */}
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="specifications">Specifications / Notes</Label>
              <Textarea
                id="specifications"
                placeholder="Enter technical specifications, operating conditions, or any additional notes..."
                value={formData.specifications}
                onChange={(e) => handleChange("specifications", e.target.value)}
                rows={4}
                className="resize-none"
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={!isFormValid}>
              <Plus className="mr-2 h-4 w-4" />
              Add Robotic Arm
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
