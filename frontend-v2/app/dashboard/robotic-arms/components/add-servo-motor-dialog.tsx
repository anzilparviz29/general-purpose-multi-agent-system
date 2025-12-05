"use client"

import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Settings, CheckCircle2, Wrench, Cpu, ChevronLeft, ChevronRight } from "lucide-react"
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
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { toast } from "sonner"
import { servoMotorService } from "@/lib/api/servo-motor.service"
import { roboticArmService } from "@/lib/api/robotic-arm.service"
import type { RoboticArm } from "@/lib/types/robotic-arm"

// Comprehensive Zod schema with all fields - frontend validation only
const servoMotorSchema = z.object({
  // Step 1: Basic Information - Required fields
  roboticArmId: z.string().min(1, "Please select a robotic arm"),
  motorId: z.string().min(3, "Motor ID must be at least 3 characters").max(50, "Motor ID cannot exceed 50 characters"),
  motorName: z.string().min(3, "Motor name must be at least 3 characters").max(100, "Motor name cannot exceed 100 characters"),
  jointPosition: z.enum(["J1", "J2", "J3", "J4", "J5", "J6"], {
    message: "Please select a joint position",
  }),
  model: z.string().min(2, "Model must be at least 2 characters").max(100, "Model cannot exceed 100 characters"),
  
  // Optional string fields
  manufacturer: z.string().max(100, "Manufacturer cannot exceed 100 characters").optional().or(z.literal("")),
  serialNumber: z.string().max(100, "Serial number cannot exceed 100 characters").optional().or(z.literal("")),
  installationDate: z.string().optional().or(z.literal("")),

  // Step 2: Specifications - Optional numeric fields with validation
  maxTorque: z.union([z.number().min(0, "Max torque must be 0 or greater").max(1000, "Max torque cannot exceed 1000 Nm"), z.undefined()]).optional(),
  maxSpeed: z.union([z.number().int("Max speed must be a whole number").min(0, "Max speed must be 0 or greater").max(10000, "Max speed cannot exceed 10000 RPM"), z.undefined()]).optional(),
  ratedVoltage: z.string().max(50, "Rated voltage cannot exceed 50 characters").optional().or(z.literal("")),
  ratedCurrent: z.string().max(50, "Rated current cannot exceed 50 characters").optional().or(z.literal("")),
  encoderResolution: z.string().max(50, "Encoder resolution cannot exceed 50 characters").optional().or(z.literal("")),
  gearRatio: z.string().max(50, "Gear ratio cannot exceed 50 characters").optional().or(z.literal("")),
  operatingTempMin: z.union([z.number().min(-50, "Min temp must be at least -50°C").max(200, "Min temp cannot exceed 200°C"), z.undefined()]).optional(),
  operatingTempMax: z.union([z.number().min(-50, "Max temp must be at least -50°C").max(200, "Max temp cannot exceed 200°C"), z.undefined()]).optional(),
  dutyCycle: z.enum(["S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8", "S9"]).optional(),
  maxContinuousLoad: z.union([z.number().min(0, "Load must be 0% or greater").max(100, "Load cannot exceed 100%"), z.undefined()]).optional(),

  // Step 3: Maintenance & Lifecycle - Optional integer fields
  expectedLifespanHours: z.union([z.number().int("Lifespan must be a whole number").min(1, "Lifespan must be at least 1 hour").max(300000, "Lifespan cannot exceed 300000 hours"), z.undefined()]).optional(),
  maintenanceIntervalHours: z.union([z.number().int("Interval must be a whole number").min(1, "Interval must be at least 1 hour").max(50000, "Interval cannot exceed 50000 hours"), z.undefined()]).optional(),
  lastMaintenanceDate: z.string().optional().or(z.literal("")),
  lubricationIntervalHours: z.union([z.number().int("Interval must be a whole number").min(1, "Interval must be at least 1 hour").max(20000, "Interval cannot exceed 20000 hours"), z.undefined()]).optional(),
  warrantyExpiryDate: z.string().optional().or(z.literal("")),
  vibrationThreshold: z.union([z.number().min(0, "Threshold must be 0 or greater").max(1000, "Threshold cannot exceed 1000 mm/s"), z.undefined()]).optional(),

  // Step 4: Advanced Features - Optional fields
  sensorPackageType: z.string().max(100, "Sensor package type cannot exceed 100 characters").optional().or(z.literal("")),
  firmwareVersion: z.string().max(50, "Firmware version cannot exceed 50 characters").optional().or(z.literal("")),
  digitalTwinId: z.string().max(100, "Digital twin ID cannot exceed 100 characters").optional().or(z.literal("")),
  environmentalProfile: z.string().max(200, "Environmental profile cannot exceed 200 characters").optional().or(z.literal("")),
  criticalityLevel: z.enum(["CRITICAL", "HIGH", "MEDIUM", "LOW"]).optional(),
  notes: z.string().max(1000, "Notes cannot exceed 1000 characters").optional().or(z.literal("")),
})

type ServoMotorFormData = z.infer<typeof servoMotorSchema>

interface AddServoMotorDialogProps {
  roboticArmId?: string
  servoMotorId?: string
  initialData?: any
  isEditMode?: boolean
  onServoMotorAdded?: () => void
  trigger?: React.ReactNode | null
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export function AddServoMotorDialog({ 
  roboticArmId, 
  servoMotorId,
  initialData,
  isEditMode = false,
  onServoMotorAdded, 
  trigger,
  open: controlledOpen,
  onOpenChange
}: AddServoMotorDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false)
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen
  const setOpen = onOpenChange || setInternalOpen
  const [currentStep, setCurrentStep] = useState(0)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [roboticArms, setRoboticArms] = useState<RoboticArm[]>([])
  const [loadingArms, setLoadingArms] = useState(false)

  const steps = [
    { id: 0, title: "Basic Info", icon: Settings, description: "Motor identification and basic details" },
    { id: 1, title: "Specifications", icon: Cpu, description: "Technical specifications and operating parameters" },
    { id: 2, title: "Maintenance", icon: Wrench, description: "Lifecycle and maintenance information" },
    { id: 3, title: "Advanced", icon: CheckCircle2, description: "Advanced features and criticality" },
  ]

  // Fetch robotic arms and reset step when dialog opens
  useEffect(() => {
    if (open) {
      fetchRoboticArms()
      setCurrentStep(0) // Reset to first step when opening dialog
    }
  }, [open])

  const fetchRoboticArms = async () => {
    setLoadingArms(true)
    try {
      const response = await roboticArmService.getAll()
      if (response.success && response.data) {
        setRoboticArms(response.data)
      }
    } catch (error) {
      console.error("Failed to fetch robotic arms:", error)
      toast.error("Failed to load robotic arms")
    } finally {
      setLoadingArms(false)
    }
  }

  // Helper to format date for input
  const formatDateForInput = (date: string | Date | null | undefined) => {
    if (!date) return ""
    try {
      const d = new Date(date)
      return d.toISOString().split('T')[0]
    } catch {
      return ""
    }
  }

  const form = useForm<ServoMotorFormData>({
    resolver: zodResolver(servoMotorSchema),
    defaultValues: isEditMode && initialData ? {
      roboticArmId: initialData.roboticArmId || roboticArmId || "",
      motorId: initialData.motorId || "",
      motorName: initialData.motorName || "",
      jointPosition: initialData.jointPosition || "",
      model: initialData.model || "",
      manufacturer: initialData.manufacturer || "",
      maxTorque: initialData.maxTorque?.toString() || "",
      maxSpeed: initialData.maxSpeed?.toString() || "",
      serialNumber: initialData.serialNumber || "",
      installationDate: formatDateForInput(initialData.installationDate),
      ratedVoltage: initialData.ratedVoltage || "",
      ratedCurrent: initialData.ratedCurrent || "",
      encoderResolution: initialData.encoderResolution || "",
      gearRatio: initialData.gearRatio || "",
      dutyCycle: initialData.dutyCycle || undefined,
      expectedLifespanHours: initialData.expectedLifespanHours?.toString() || "",
      maintenanceIntervalHours: initialData.maintenanceIntervalHours?.toString() || "",
      lastMaintenanceDate: formatDateForInput(initialData.lastMaintenanceDate),
      operatingTempMin: initialData.operatingTempMin?.toString() || "",
      operatingTempMax: initialData.operatingTempMax?.toString() || "",
      maxContinuousLoad: initialData.maxContinuousLoad?.toString() || "",
      vibrationThreshold: initialData.vibrationThreshold?.toString() || "",
      lubricationIntervalHours: initialData.lubricationIntervalHours?.toString() || "",
      warrantyExpiryDate: formatDateForInput(initialData.warrantyExpiryDate),
      sensorPackageType: initialData.sensorPackageType || "",
      firmwareVersion: initialData.firmwareVersion || "",
      digitalTwinId: initialData.digitalTwinId || "",
      environmentalProfile: initialData.environmentalProfile || "",
      criticalityLevel: initialData.criticalityLevel || undefined,
      notes: initialData.notes || "",
    } : {
      roboticArmId: roboticArmId || "",
      motorId: "",
      motorName: "",
      model: "",
      manufacturer: "",
      serialNumber: "",
      installationDate: "",
      ratedVoltage: "",
      ratedCurrent: "",
      encoderResolution: "",
      gearRatio: "",
      dutyCycle: undefined,
      lastMaintenanceDate: "",
      warrantyExpiryDate: "",
      sensorPackageType: "",
      firmwareVersion: "",
      digitalTwinId: "",
      environmentalProfile: "",
      criticalityLevel: undefined,
      notes: "",
    },
    mode: "onChange",
  })

  const progress = ((currentStep + 1) / steps.length) * 100

  const handleNext = async () => {
    const fields = getStepFields(currentStep)
    const isValid = await form.trigger(fields as any)
    
    if (isValid) {
      setCurrentStep((prev) => Math.min(prev + 1, steps.length - 1))
    }
  }

  const handleBack = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 0))
  }

  const getStepFields = (step: number): (keyof ServoMotorFormData)[] => {
    switch (step) {
      case 0:
        return ["roboticArmId", "motorId", "motorName", "jointPosition", "model", "manufacturer", "serialNumber", "installationDate"]
      case 1:
        return ["maxTorque", "maxSpeed", "ratedVoltage", "ratedCurrent", "encoderResolution", "gearRatio", "operatingTempMin", "operatingTempMax", "dutyCycle", "maxContinuousLoad"]
      case 2:
        return ["expectedLifespanHours", "maintenanceIntervalHours", "lastMaintenanceDate", "lubricationIntervalHours", "warrantyExpiryDate", "vibrationThreshold"]
      case 3:
        return ["sensorPackageType", "firmwareVersion", "digitalTwinId", "environmentalProfile", "criticalityLevel", "notes"]
      default:
        return []
    }
  }

  const onSubmit = async (data: ServoMotorFormData) => {
    setIsSubmitting(true)
    try {
      console.log("=== FORM DATA BEFORE CLEANING ===")
      console.log(JSON.stringify(data, null, 2))

      // Filter out null and empty string values, convert empty strings to undefined
      const cleanPayload = Object.entries(data).reduce((acc, [key, value]) => {
        if (value === null || value === "") {
          return acc
        }
        acc[key] = value
        return acc
      }, {} as any)

      const payload = {
        ...cleanPayload,
        roboticArmId: data.roboticArmId,
      }

      console.log("=== PAYLOAD TO BE SENT ===")
      console.log(JSON.stringify(payload, null, 2))

      let response
      if (isEditMode && servoMotorId) {
        response = await servoMotorService.update(servoMotorId, payload)
      } else {
        response = await servoMotorService.create(payload)
      }

      console.log("=== API RESPONSE ===")
      console.log(JSON.stringify(response, null, 2))

      if (response.success) {
        toast.success(isEditMode ? "Servo motor updated successfully!" : "Servo motor added successfully!", {
          description: `${data.motorName} has been ${isEditMode ? 'updated' : 'registered'}`
        })
        setOpen(false)
        if (!isEditMode) {
          form.reset()
          setCurrentStep(0)
        }
        onServoMotorAdded?.()
      } else {
        const errorMsg = Array.isArray(response.error?.message)
          ? response.error.message.join(", ")
          : response.error?.message || `Failed to ${isEditMode ? 'update' : 'add'} servo motor`
        toast.error(`Failed to ${isEditMode ? 'update' : 'add'} servo motor`, {
          description: errorMsg
        })
        console.error("API Error:", response.error)
      }
    } catch (error) {
      console.error(`Error ${isEditMode ? 'updating' : 'adding'} servo motor:`, error)
      toast.error("An unexpected error occurred", {
        description: error instanceof Error ? error.message : "Unknown error"
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return <BasicInfoStep form={form} roboticArms={roboticArms} loadingArms={loadingArms} />
      case 1:
        return <SpecificationsStep form={form} />
      case 2:
        return <MaintenanceStep form={form} />
      case 3:
        return <AdvancedStep form={form} />
      default:
        return null
    }
  }

  const CurrentStepIcon = steps[currentStep].icon

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger !== null && (
        <DialogTrigger asChild>
          {trigger || (
            <Button variant="outline" className="gap-2">
              <Settings className="h-4 w-4" />
              Add Servo Motor
            </Button>
          )}
        </DialogTrigger>
      )}
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <CurrentStepIcon className="h-6 w-6 text-primary" />
            </div>
            <div className="flex-1">
              <DialogTitle className="text-2xl">
                {isEditMode ? "Edit Servo Motor" : "Add New Servo Motor"}
              </DialogTitle>
              <DialogDescription className="text-base mt-1">
                {steps[currentStep].description}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Progress Indicator */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            {steps.map((step, index) => {
              const StepIcon = step.icon
              const isActive = index === currentStep
              const isCompleted = index < currentStep
              
              return (
                <div key={step.id} className="flex items-center flex-1">
                  <div className="flex flex-col items-center gap-2">
                    <div
                      className={`p-2 rounded-full transition-all ${
                        isActive
                          ? "bg-primary text-primary-foreground"
                          : isCompleted
                          ? "bg-green-500 text-white"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      <StepIcon className="h-4 w-4" />
                    </div>
                    <span
                      className={`text-xs font-medium ${
                        isActive ? "text-primary" : isCompleted ? "text-green-500" : "text-muted-foreground"
                      }`}
                    >
                      {step.title}
                    </span>
                  </div>
                  {index < steps.length - 1 && (
                    <Separator className="flex-1 mx-2" />
                  )}
                </div>
              )
            })}
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {renderStepContent()}

            <DialogFooter className="gap-2">
              {currentStep > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleBack}
                  className="gap-2"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Back
                </Button>
              )}
              {currentStep < steps.length - 1 ? (
                <Button type="button" onClick={handleNext} className="gap-2">
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button type="submit" disabled={isSubmitting} className="gap-2">
                  {isSubmitting 
                    ? (isEditMode ? "Updating..." : "Adding...") 
                    : (isEditMode ? "Update Servo Motor" : "Add Servo Motor")
                  }
                  <CheckCircle2 className="h-4 w-4" />
                </Button>
              )}
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

// Step 1: Basic Information
function BasicInfoStep({ form, roboticArms, loadingArms }: { form: any, roboticArms: RoboticArm[], loadingArms: boolean }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <FormField
        control={form.control}
        name="roboticArmId"
        render={({ field }) => (
          <FormItem className="md:col-span-2">
            <FormLabel>Robotic Arm *</FormLabel>
            <Select 
              value={field.value} 
              onValueChange={field.onChange}
              disabled={loadingArms}
            >
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder={loadingArms ? "Loading robotic arms..." : "Select robotic arm"} />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {roboticArms.map((arm) => (
                  <SelectItem key={arm.id} value={arm.id}>
                    {arm.name} - {arm.model} ({arm.location})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormDescription>Select the robotic arm this motor belongs to</FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="motorId"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Motor ID *</FormLabel>
            <FormControl>
              <Input placeholder="e.g., SM-001" {...field} />
            </FormControl>
            <FormDescription>Unique identifier for the motor (min 3 chars)</FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="motorName"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Motor Name *</FormLabel>
            <FormControl>
              <Input placeholder="e.g., Joint 1 Servo" {...field} />
            </FormControl>
            <FormDescription>Descriptive name for the motor</FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="jointPosition"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Joint Position *</FormLabel>
            <Select onValueChange={field.onChange} value={field.value}>
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Select joint position" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="J1">J1 - Base Rotation</SelectItem>
                <SelectItem value="J2">J2 - Shoulder</SelectItem>
                <SelectItem value="J3">J3 - Elbow</SelectItem>
                <SelectItem value="J4">J4 - Wrist Roll</SelectItem>
                <SelectItem value="J5">J5 - Wrist Pitch</SelectItem>
                <SelectItem value="J6">J6 - Wrist Yaw</SelectItem>
              </SelectContent>
            </Select>
            <FormDescription>Select the joint this motor controls</FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="model"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Motor Model *</FormLabel>
            <FormControl>
              <Input placeholder="e.g., Yaskawa SGM7G" {...field} />
            </FormControl>
            <FormDescription>Model number of the servo motor</FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="manufacturer"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Manufacturer</FormLabel>
            <FormControl>
              <Input placeholder="e.g., Yaskawa" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="serialNumber"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Serial Number</FormLabel>
            <FormControl>
              <Input placeholder="e.g., YSK-2025-5678" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="installationDate"
        render={({ field }) => (
          <FormItem className="md:col-span-2">
            <FormLabel>Installation Date</FormLabel>
            <FormControl>
              <Input type="date" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  )
}

// Step 2: Specifications
function SpecificationsStep({ form }: { form: any }) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-4">Performance Specifications</h3>
        <div className="grid gap-4 md:grid-cols-2">
          <FormField
            control={form.control}
            name="maxTorque"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Max Torque (Nm)</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    step="0.1"
                    placeholder="e.g., 20"
                    {...field}
                    onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : undefined)}
                  />
                </FormControl>
                <FormDescription>Maximum torque in Newton-meters</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="maxSpeed"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Max Speed (RPM)</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    placeholder="e.g., 180"
                    {...field}
                    onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                  />
                </FormControl>
                <FormDescription>Maximum speed in RPM</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="ratedVoltage"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Rated Voltage</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., 24V DC" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="ratedCurrent"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Rated Current</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., 3.5A" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="encoderResolution"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Encoder Resolution</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., 4096 ppr" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="gearRatio"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Gear Ratio</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., 100:1" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </div>

      <Separator />

      <div>
        <h3 className="text-lg font-semibold mb-4">Operating Parameters</h3>
        <div className="grid gap-4 md:grid-cols-2">
          <FormField
            control={form.control}
            name="operatingTempMin"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Min Operating Temp (°C)</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    placeholder="e.g., -10"
                    {...field}
                    onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : undefined)}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="operatingTempMax"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Max Operating Temp (°C)</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    placeholder="e.g., 60"
                    {...field}
                    onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : undefined)}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="dutyCycle"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Duty Cycle</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select duty cycle" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="S1">S1 - Continuous</SelectItem>
                    <SelectItem value="S2">S2 - Short-time</SelectItem>
                    <SelectItem value="S3">S3 - Intermittent</SelectItem>
                    <SelectItem value="S4">S4 - Intermittent periodic</SelectItem>
                    <SelectItem value="S5">S5 - Intermittent periodic with braking</SelectItem>
                    <SelectItem value="S6">S6 - Continuous operation periodic</SelectItem>
                    <SelectItem value="S7">S7 - Continuous periodic with braking</SelectItem>
                    <SelectItem value="S8">S8 - Continuous periodic with load/speed</SelectItem>
                    <SelectItem value="S9">S9 - Non-periodic variable load/speed</SelectItem>
                  </SelectContent>
                </Select>
                <FormDescription>Standard IEC duty cycle classification</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="maxContinuousLoad"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Max Continuous Load (%)</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    placeholder="e.g., 80"
                    {...field}
                    onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : undefined)}
                  />
                </FormControl>
                <FormDescription>Maximum continuous load percentage</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </div>
    </div>
  )
}

// Step 3: Maintenance & Lifecycle
function MaintenanceStep({ form }: { form: any }) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-4">Lifecycle Information</h3>
        <div className="grid gap-4 md:grid-cols-2">
          <FormField
            control={form.control}
            name="expectedLifespanHours"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Expected Lifespan (Hours)</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    placeholder="e.g., 87600 (10 years)"
                    {...field}
                    onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                  />
                </FormControl>
                <FormDescription>Total expected operational hours</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="warrantyExpiryDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Warranty Expiry Date</FormLabel>
                <FormControl>
                  <Input type="date" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </div>

      <Separator />

      <div>
        <h3 className="text-lg font-semibold mb-4">Maintenance Schedule</h3>
        <div className="grid gap-4 md:grid-cols-2">
          <FormField
            control={form.control}
            name="maintenanceIntervalHours"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Maintenance Interval (Hours)</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    placeholder="e.g., 2000"
                    {...field}
                    onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                  />
                </FormControl>
                <FormDescription>Hours between maintenance checks</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="lubricationIntervalHours"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Lubrication Interval (Hours)</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    placeholder="e.g., 4000"
                    {...field}
                    onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                  />
                </FormControl>
                <FormDescription>Hours between lubrication cycles</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="lastMaintenanceDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Last Maintenance Date</FormLabel>
                <FormControl>
                  <Input type="date" {...field} />
                </FormControl>
                <FormDescription>Date of most recent maintenance</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="vibrationThreshold"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Vibration Threshold (mm/s)</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    step="0.1"
                    placeholder="e.g., 2.5"
                    {...field}
                    onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : undefined)}
                  />
                </FormControl>
                <FormDescription>Maximum acceptable vibration level</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </div>
    </div>
  )
}

// Step 4: Advanced Features
function AdvancedStep({ form }: { form: any }) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-4">Advanced Features</h3>
        <div className="grid gap-4 md:grid-cols-2">
          <FormField
            control={form.control}
            name="sensorPackageType"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Sensor Package Type</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., Temperature + Vibration" {...field} />
                </FormControl>
                <FormDescription>Type of integrated sensors</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="firmwareVersion"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Firmware Version</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., v2.5.1" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="digitalTwinId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Digital Twin ID</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., DT-SM-001" {...field} />
                </FormControl>
                <FormDescription>Simulation model identifier</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="environmentalProfile"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Environmental Profile</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., Indoor, Climate Controlled" {...field} />
                </FormControl>
                <FormDescription>Operating environment conditions</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="criticalityLevel"
            render={({ field }) => (
              <FormItem className="md:col-span-2">
                <FormLabel>Criticality Level</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select criticality level" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="CRITICAL">
                      <div className="flex items-center gap-2">
                        <Badge variant="destructive" className="w-20">Critical</Badge>
                        <span className="text-sm">Failure causes production stop</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="HIGH">
                      <div className="flex items-center gap-2">
                        <Badge className="w-20 bg-orange-500">High</Badge>
                        <span className="text-sm">Significant impact on operations</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="MEDIUM">
                      <div className="flex items-center gap-2">
                        <Badge className="w-20 bg-yellow-500">Medium</Badge>
                        <span className="text-sm">Moderate impact</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="LOW">
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="w-20">Low</Badge>
                        <span className="text-sm">Minimal impact</span>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
                <FormDescription>Importance of this motor to overall operations</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </div>

      <Separator />

      <FormField
        control={form.control}
        name="notes"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Additional Notes</FormLabel>
            <FormControl>
              <Textarea
                placeholder="Enter any additional information about the servo motor..."
                className="min-h-[100px]"
                {...field}
              />
            </FormControl>
            <FormDescription>Any additional information or special considerations</FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  )
}
