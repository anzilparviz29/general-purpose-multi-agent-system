"use client"

import { useState } from "react"
import { Bot, Plus, X, Loader2, ChevronRight, ChevronLeft } from "lucide-react"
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { roboticArmService } from "@/lib/api/robotic-arm.service"
import { toast } from "sonner"

interface ServoMotorFormData {
  id: string
  motorId: string
  motorName: string
  jointPosition: string
  model: string
  manufacturer: string
  maxTorque: string
  maxSpeed: string
  ratedVoltage: string
  ratedCurrent: string
  encoderResolution: string
  gearRatio: string
  serialNumber: string
  notes: string
}

interface RoboticArmFormData {
  name: string
  model: string
  manufacturer: string
  serialNumber: string
  status: string
  installationDate: string
  lastMaintenanceAt: string
  operationalHours: string
  maxReach: string
  payload: string
  repeatability: string
  ipRating: string
  voltage: string
  powerConsumption: string
  location: string
  description: string
}

interface CreateRoboticArmDialogProps {
  onArmCreated: () => void
}

const jointPositions = ["J1", "J2", "J3", "J4", "J5", "J6"]

export function CreateRoboticArmDialog({ onArmCreated }: CreateRoboticArmDialogProps) {
  const [open, setOpen] = useState(false)
  const [currentStep, setCurrentStep] = useState(1)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [armData, setArmData] = useState<RoboticArmFormData>({
    name: "",
    model: "",
    manufacturer: "",
    serialNumber: "",
    status: "OFFLINE",
    installationDate: new Date().toISOString().split("T")[0],
    lastMaintenanceAt: "",
    operationalHours: "0",
    maxReach: "",
    payload: "",
    repeatability: "",
    ipRating: "",
    voltage: "",
    powerConsumption: "",
    location: "",
    description: "",
  })

  const [servoMotors, setServoMotors] = useState<ServoMotorFormData[]>([])

  const handleReset = () => {
    setArmData({
      name: "",
      model: "",
      manufacturer: "",
      serialNumber: "",
      status: "OFFLINE",
      installationDate: new Date().toISOString().split("T")[0],
      lastMaintenanceAt: "",
      operationalHours: "0",
      maxReach: "",
      payload: "",
      repeatability: "",
      ipRating: "",
      voltage: "",
      powerConsumption: "",
      location: "",
      description: "",
    })
    setServoMotors([])
    setCurrentStep(1)
  }

  const handleClose = () => {
    setOpen(false)
    setTimeout(() => handleReset(), 200)
  }

  const addServoMotor = () => {
    const newServo: ServoMotorFormData = {
      id: `servo-${Date.now()}`,
      motorId: "",
      motorName: "",
      jointPosition: "",
      model: "",
      manufacturer: armData.manufacturer,
      maxTorque: "",
      maxSpeed: "",
      ratedVoltage: "24V DC",
      ratedCurrent: "",
      encoderResolution: "4096 ppr",
      gearRatio: "",
      serialNumber: "",
      notes: "",
    }
    setServoMotors([...servoMotors, newServo])
  }

  const removeServoMotor = (id: string) => {
    setServoMotors(servoMotors.filter(servo => servo.id !== id))
  }

  const updateServoMotor = (id: string, field: keyof ServoMotorFormData, value: string) => {
    setServoMotors(
      servoMotors.map(servo =>
        servo.id === id ? { ...servo, [field]: value } : servo
      )
    )
  }

  const validateStep1 = () => {
    if (!armData.name || !armData.model || !armData.manufacturer || !armData.serialNumber) {
      toast.error("Required fields missing", {
        description: "Please fill in name, model, manufacturer, and serial number"
      })
      return false
    }
    if (!armData.maxReach || !armData.payload || !armData.repeatability) {
      toast.error("Specification fields required", {
        description: "Please fill in max reach, payload, and repeatability"
      })
      return false
    }
    if (!armData.voltage || !armData.powerConsumption || !armData.location) {
      toast.error("Technical fields required", {
        description: "Please fill in voltage, power consumption, and location"
      })
      return false
    }
    return true
  }

  const validateStep2 = () => {
    if (servoMotors.length === 0) {
      toast.error("No servo motors added", {
        description: "Please add at least one servo motor"
      })
      return false
    }

    for (const servo of servoMotors) {
      if (!servo.motorId || !servo.motorName || !servo.jointPosition || !servo.model) {
        toast.error("Servo motor incomplete", {
          description: "Each servo must have motor ID, name, joint position, and model"
        })
        return false
      }
    }

    // Check for duplicate joint positions
    const positions = servoMotors.map(s => s.jointPosition)
    const uniquePositions = new Set(positions)
    if (positions.length !== uniquePositions.size) {
      toast.error("Duplicate joint positions", {
        description: "Each servo motor must have a unique joint position"
      })
      return false
    }

    return true
  }

  const handleNext = () => {
    if (currentStep === 1 && validateStep1()) {
      setCurrentStep(2)
    }
  }

  const handleBack = () => {
    setCurrentStep(1)
  }

  const handleSubmit = async () => {
    if (!validateStep2()) return

    setIsSubmitting(true)
    try {
      const response = await roboticArmService.createWithServoMotors({
        name: armData.name,
        model: armData.model,
        manufacturer: armData.manufacturer,
        serialNumber: armData.serialNumber,
        status: armData.status,
        installationDate: armData.installationDate,
        lastMaintenanceAt: armData.lastMaintenanceAt || undefined,
        operationalHours: parseFloat(armData.operationalHours) || 0,
        maxReach: parseFloat(armData.maxReach),
        payload: parseFloat(armData.payload),
        repeatability: parseFloat(armData.repeatability),
        ipRating: armData.ipRating || undefined,
        voltage: parseFloat(armData.voltage),
        powerConsumption: parseFloat(armData.powerConsumption),
        location: armData.location,
        description: armData.description || undefined,
        servoMotors: servoMotors.map(servo => ({
          motorId: servo.motorId,
          motorName: servo.motorName,
          jointPosition: servo.jointPosition,
          model: servo.model,
          manufacturer: servo.manufacturer || undefined,
          maxTorque: servo.maxTorque ? parseFloat(servo.maxTorque) : undefined,
          maxSpeed: servo.maxSpeed ? parseInt(servo.maxSpeed) : undefined,
          ratedVoltage: servo.ratedVoltage || undefined,
          ratedCurrent: servo.ratedCurrent || undefined,
          encoderResolution: servo.encoderResolution || undefined,
          gearRatio: servo.gearRatio || undefined,
          serialNumber: servo.serialNumber || undefined,
          installationDate: armData.installationDate,
          notes: servo.notes || undefined,
        }))
      })

      if (response.success && response.data) {
        toast.success("Robotic arm created", {
          description: `${response.data.name} with ${servoMotors.length} servo motors has been created successfully`
        })
        handleClose()
        onArmCreated()
      } else {
        const errorMsg = Array.isArray(response.error?.message)
          ? response.error.message.join(", ")
          : response.error?.message || "Failed to create robotic arm"
        throw new Error(errorMsg)
      }
    } catch (error) {
      toast.error("Failed to create robotic arm", {
        description: error instanceof Error ? error.message : "An unexpected error occurred"
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="default" size="sm">
          <Plus className="mr-2 h-4 w-4" />
          Create Robotic Arm
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>
            Create New Robotic Arm
            <Badge variant="outline" className="ml-3">
              Step {currentStep} of 2
            </Badge>
          </DialogTitle>
          <DialogDescription>
            {currentStep === 1
              ? "Enter the details of the robotic arm"
              : "Add servo motors for each joint"}
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="h-[500px] pr-4">
          {currentStep === 1 && (
            <div className="space-y-6">
              {/* Basic Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Basic Information</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">
                      Name <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="name"
                      value={armData.name}
                      onChange={(e) => setArmData({ ...armData, name: e.target.value })}
                      placeholder="ARM-001"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="model">
                      Model <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="model"
                      value={armData.model}
                      onChange={(e) => setArmData({ ...armData, model: e.target.value })}
                      placeholder="FANUC M-20iA"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="manufacturer">
                      Manufacturer <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="manufacturer"
                      value={armData.manufacturer}
                      onChange={(e) => setArmData({ ...armData, manufacturer: e.target.value })}
                      placeholder="FANUC"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="serialNumber">
                      Serial Number <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="serialNumber"
                      value={armData.serialNumber}
                      onChange={(e) => setArmData({ ...armData, serialNumber: e.target.value })}
                      placeholder="FNC-2024-001"
                    />
                  </div>
                </div>
              </div>

              <Separator />

              {/* Status & Dates */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Status & Maintenance</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="status">Status</Label>
                    <Select value={armData.status} onValueChange={(value) => setArmData({ ...armData, status: value })}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ONLINE">Online</SelectItem>
                        <SelectItem value="OFFLINE">Offline</SelectItem>
                        <SelectItem value="MAINTENANCE">Maintenance</SelectItem>
                        <SelectItem value="ERROR">Error</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="operationalHours">Operational Hours</Label>
                    <Input
                      id="operationalHours"
                      type="number"
                      value={armData.operationalHours}
                      onChange={(e) => setArmData({ ...armData, operationalHours: e.target.value })}
                      placeholder="0"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="installationDate">Installation Date</Label>
                    <Input
                      id="installationDate"
                      type="date"
                      value={armData.installationDate}
                      onChange={(e) => setArmData({ ...armData, installationDate: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lastMaintenanceAt">Last Maintenance</Label>
                    <Input
                      id="lastMaintenanceAt"
                      type="date"
                      value={armData.lastMaintenanceAt}
                      onChange={(e) => setArmData({ ...armData, lastMaintenanceAt: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <Separator />

              {/* Specifications */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Technical Specifications</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="maxReach">
                      Max Reach (mm) <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="maxReach"
                      type="number"
                      value={armData.maxReach}
                      onChange={(e) => setArmData({ ...armData, maxReach: e.target.value })}
                      placeholder="1813"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="payload">
                      Payload (kg) <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="payload"
                      type="number"
                      value={armData.payload}
                      onChange={(e) => setArmData({ ...armData, payload: e.target.value })}
                      placeholder="20"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="repeatability">
                      Repeatability (mm) <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="repeatability"
                      type="number"
                      step="0.01"
                      value={armData.repeatability}
                      onChange={(e) => setArmData({ ...armData, repeatability: e.target.value })}
                      placeholder="0.08"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="ipRating">IP Rating</Label>
                    <Input
                      id="ipRating"
                      value={armData.ipRating}
                      onChange={(e) => setArmData({ ...armData, ipRating: e.target.value })}
                      placeholder="IP67"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="voltage">
                      Voltage (V) <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="voltage"
                      type="number"
                      value={armData.voltage}
                      onChange={(e) => setArmData({ ...armData, voltage: e.target.value })}
                      placeholder="220"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="powerConsumption">
                      Power Consumption (W) <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="powerConsumption"
                      type="number"
                      value={armData.powerConsumption}
                      onChange={(e) => setArmData({ ...armData, powerConsumption: e.target.value })}
                      placeholder="3500"
                    />
                  </div>
                </div>
              </div>

              <Separator />

              {/* Location & Description */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Location & Notes</h3>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="location">
                      Location <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="location"
                      value={armData.location}
                      onChange={(e) => setArmData({ ...armData, location: e.target.value })}
                      placeholder="Floor 1, Cell A"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      value={armData.description}
                      onChange={(e) => setArmData({ ...armData, description: e.target.value })}
                      placeholder="High-payload robotic arm for welding operations"
                      rows={3}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold">Servo Motors</h3>
                  <p className="text-sm text-muted-foreground">
                    {servoMotors.length} servo motor{servoMotors.length !== 1 ? "s" : ""} added
                  </p>
                </div>
                <Button onClick={addServoMotor} variant="outline" size="sm">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Servo Motor
                </Button>
              </div>

              {servoMotors.length === 0 ? (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-8 text-center">
                    <Bot className="h-12 w-12 mb-4 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      No servo motors added yet. Click "Add Servo Motor" to get started.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {servoMotors.map((servo, index) => (
                    <Card key={servo.id}>
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-base">
                            Servo Motor {index + 1}
                          </CardTitle>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => removeServoMotor(servo.id)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label>
                              Motor ID <span className="text-red-500">*</span>
                            </Label>
                            <Input
                              value={servo.motorId}
                              onChange={(e) => updateServoMotor(servo.id, "motorId", e.target.value)}
                              placeholder={`${armData.serialNumber}-J1`}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>
                              Motor Name <span className="text-red-500">*</span>
                            </Label>
                            <Input
                              value={servo.motorName}
                              onChange={(e) => updateServoMotor(servo.id, "motorName", e.target.value)}
                              placeholder={`${armData.name} Joint 1`}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>
                              Joint Position <span className="text-red-500">*</span>
                            </Label>
                            <Select
                              value={servo.jointPosition}
                              onValueChange={(value) => updateServoMotor(servo.id, "jointPosition", value)}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select joint" />
                              </SelectTrigger>
                              <SelectContent>
                                {jointPositions.map((pos) => (
                                  <SelectItem key={pos} value={pos}>
                                    {pos}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-2">
                            <Label>
                              Model <span className="text-red-500">*</span>
                            </Label>
                            <Input
                              value={servo.model}
                              onChange={(e) => updateServoMotor(servo.id, "model", e.target.value)}
                              placeholder="Servo-1000"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Manufacturer</Label>
                            <Input
                              value={servo.manufacturer}
                              onChange={(e) => updateServoMotor(servo.id, "manufacturer", e.target.value)}
                              placeholder={armData.manufacturer}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Max Torque (Nm)</Label>
                            <Input
                              type="number"
                              step="0.1"
                              value={servo.maxTorque}
                              onChange={(e) => updateServoMotor(servo.id, "maxTorque", e.target.value)}
                              placeholder="15.5"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Max Speed (RPM)</Label>
                            <Input
                              type="number"
                              value={servo.maxSpeed}
                              onChange={(e) => updateServoMotor(servo.id, "maxSpeed", e.target.value)}
                              placeholder="3000"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Rated Voltage</Label>
                            <Input
                              value={servo.ratedVoltage}
                              onChange={(e) => updateServoMotor(servo.id, "ratedVoltage", e.target.value)}
                              placeholder="24V DC"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Rated Current</Label>
                            <Input
                              value={servo.ratedCurrent}
                              onChange={(e) => updateServoMotor(servo.id, "ratedCurrent", e.target.value)}
                              placeholder="3.5A"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Encoder Resolution</Label>
                            <Input
                              value={servo.encoderResolution}
                              onChange={(e) => updateServoMotor(servo.id, "encoderResolution", e.target.value)}
                              placeholder="4096 ppr"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Gear Ratio</Label>
                            <Input
                              value={servo.gearRatio}
                              onChange={(e) => updateServoMotor(servo.id, "gearRatio", e.target.value)}
                              placeholder="100:1"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Serial Number</Label>
                            <Input
                              value={servo.serialNumber}
                              onChange={(e) => updateServoMotor(servo.id, "serialNumber", e.target.value)}
                              placeholder={`${armData.serialNumber}-J1-SN`}
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label>Notes</Label>
                          <Textarea
                            value={servo.notes}
                            onChange={(e) => updateServoMotor(servo.id, "notes", e.target.value)}
                            placeholder="Additional notes about this servo motor"
                            rows={2}
                          />
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}
        </ScrollArea>

        <DialogFooter>
          {currentStep === 1 ? (
            <>
              <Button variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button onClick={handleNext}>
                Next
                <ChevronRight className="ml-2 h-4 w-4" />
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={handleBack}>
                <ChevronLeft className="mr-2 h-4 w-4" />
                Back
              </Button>
              <Button onClick={handleSubmit} disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  "Create Robotic Arm"
                )}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
