"use client"

import { useEffect, useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft, TrendingUp, Thermometer, Activity, Clock, Wrench, AlertTriangle, Info, Settings, MoreVertical, Eye, Edit, Trash2, CheckCircle } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { roboticArmService } from "@/lib/api/robotic-arm.service"
import { maintenanceService } from "@/lib/api/maintenance.service"
import { RoboticArm, ArmStatus } from "@/lib/types/robotic-arm"
import { MaintenanceRecord } from "@/lib/types/maintenance"
import { DynamicFormDialog } from "@/components/dynamic-form-dialog"
import { servoMotorFormConfig, roboticArmFormConfig } from "@/components/form-configs"
import { servoMotorSchema } from "@/lib/validations/servo-motor.schema"
import { roboticArmSchema } from "@/lib/validations/robotic-arm.schema"
import { AddServoMotorDialog } from "../components/add-servo-motor-dialog"
import { DigitalTwinDialog } from "../components/digital-twin-dialog"

interface PageProps {
  params: Promise<{ id: string }>
}

// Mock servo motor data
const mockServoMotors = [
  { id: "J1", joint: "J1 - Base Rotation", temp: 41, status: "Healthy", position: 45.2, load: 68, cycles: 45231 },
  { id: "J2", joint: "J2 - Shoulder", temp: 43, status: "Healthy", position: 32.8, load: 72, cycles: 45231 },
  { id: "J3", joint: "J3 - Elbow", temp: 42, status: "Healthy", position: 28.5, load: 65, cycles: 45231 },
  { id: "J4", joint: "J4 - Wrist Roll", temp: 40, status: "Healthy", position: 90.0, load: 45, cycles: 45231 },
  { id: "J5", joint: "J5 - Wrist Pitch", temp: 42, status: "Healthy", position: 15.3, load: 50, cycles: 45231 },
  { id: "J6", joint: "J6 - Wrist Yaw", temp: 39, status: "Healthy", position: 0.0, load: 38, cycles: 45231 },
]

export default function RoboticArmDetailPage({ params }: PageProps) {
  const router = useRouter()
  const [roboticArm, setRoboticArm] = useState<RoboticArm | null>(null)
  const [servoMotors, setServoMotors] = useState<any[]>([])
  const [maintenanceHistory, setMaintenanceHistory] = useState<MaintenanceRecord[]>([])
  const [alerts, setAlerts] = useState<Array<{
    id: string
    type: 'info' | 'warning' | 'error'
    title: string
    timestamp: Date
  }>>([])
  const [isLoadingServos, setIsLoadingServos] = useState(false)
  const [isLoadingMaintenance, setIsLoadingMaintenance] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [armId, setArmId] = useState<string>("")
  const [isServoDialogOpen, setIsServoDialogOpen] = useState(false)
  const [isEditArmDialogOpen, setIsEditArmDialogOpen] = useState(false)
  const [editingServo, setEditingServo] = useState<any>(null)
  const [isEditServoDialogOpen, setIsEditServoDialogOpen] = useState(false)

  // Fetch robotic arm data
  const fetchRoboticArm = useCallback(async (id: string) => {
    setIsLoading(true)
    setError(null)

    try {
      const response = await roboticArmService.getById(id)

      if (response.success && response.data) {
        setRoboticArm(response.data)
      } else if (response.error) {
        const errorMsg = Array.isArray(response.error.message)
          ? response.error.message[0]
          : response.error.message
        setError(errorMsg)
        console.error("Failed to fetch robotic arm:", response.error)
      }
    } catch (err) {
      setError("Failed to connect to the server. Please check if the backend is running.")
      console.error("Error fetching robotic arm:", err)
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Generate alerts based on arm status and maintenance data
  const generateAlerts = useCallback((arm: RoboticArm | null, maintenance: MaintenanceRecord[]) => {
    const generatedAlerts: Array<{
      id: string
      type: 'info' | 'warning' | 'error'
      title: string
      timestamp: Date
    }> = []

    if (!arm) return generatedAlerts

    // Alert for arm status
    if (arm.status === 'ERROR') {
      generatedAlerts.push({
        id: 'status-error',
        type: 'error',
        title: `Robotic arm is in ERROR state - immediate attention required`,
        timestamp: new Date(),
      })
    } else if (arm.status === 'MAINTENANCE') {
      generatedAlerts.push({
        id: 'status-maintenance',
        type: 'warning',
        title: `Robotic arm is currently under maintenance`,
        timestamp: new Date(),
      })
    } else if (arm.status === 'OFFLINE') {
      generatedAlerts.push({
        id: 'status-offline',
        type: 'warning',
        title: `Robotic arm is offline`,
        timestamp: new Date(),
      })
    }

    // Check for overdue maintenance
    const overdueMaintenance = maintenance.filter(m => m.status === 'OVERDUE')
    if (overdueMaintenance.length > 0) {
      overdueMaintenance.forEach(m => {
        generatedAlerts.push({
          id: `overdue-${m.id}`,
          type: 'error',
          title: `Maintenance overdue: ${m.description || m.type} (Due: ${new Date(m.dueDate || m.scheduledDate).toLocaleDateString()})`,
          timestamp: new Date(m.dueDate || m.scheduledDate),
        })
      })
    }

    // Check for upcoming maintenance
    const now = new Date()
    const upcomingMaintenance = maintenance.filter(m => {
      if (m.status !== 'SCHEDULED') return false
      const scheduledDate = new Date(m.scheduledDate)
      const daysUntil = Math.ceil((scheduledDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
      return daysUntil > 0 && daysUntil <= 30
    })

    if (upcomingMaintenance.length > 0) {
      upcomingMaintenance.forEach(m => {
        const scheduledDate = new Date(m.scheduledDate)
        const daysUntil = Math.ceil((scheduledDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
        const type = daysUntil <= 7 ? 'warning' : 'info'
        generatedAlerts.push({
          id: `upcoming-${m.id}`,
          type,
          title: `Scheduled maintenance ${m.type.toLowerCase()} in ${daysUntil} day${daysUntil !== 1 ? 's' : ''}: ${m.description || m.type}`,
          timestamp: scheduledDate,
        })
      })
    }

    // Check operational hours
    if (arm.operationalHours > 8000) {
      generatedAlerts.push({
        id: 'high-hours',
        type: 'warning',
        title: `High operational hours (${arm.operationalHours.toFixed(0)}h) - consider preventive maintenance`,
        timestamp: new Date(),
      })
    }

    // Sort by priority (error > warning > info) and then by timestamp
    const priorityOrder = { error: 0, warning: 1, info: 2 }
    return generatedAlerts.sort((a, b) => {
      if (a.type !== b.type) {
        return priorityOrder[a.type] - priorityOrder[b.type]
      }
      return b.timestamp.getTime() - a.timestamp.getTime()
    })
  }, [])

  // Fetch maintenance history for this robotic arm
  const fetchMaintenanceHistory = useCallback(async (roboticArmId: string) => {
    setIsLoadingMaintenance(true)
    try {
      const records = await maintenanceService.getAll({ roboticArmId })
      // Sort by scheduled date, most recent first
      const sortedRecords = records.sort((a, b) => 
        new Date(b.scheduledDate).getTime() - new Date(a.scheduledDate).getTime()
      )
      setMaintenanceHistory(sortedRecords)
    } catch (err) {
      console.error("Error fetching maintenance history:", err)
      setMaintenanceHistory([])
    } finally {
      setIsLoadingMaintenance(false)
    }
  }, [])

  // Fetch servo motors for this robotic arm
  const fetchServoMotors = useCallback(async (roboticArmId: string) => {
    setIsLoadingServos(true)
    try {
      const { servoMotorService } = await import("@/lib/api/servo-motor.service")
      const response = await servoMotorService.getAll(roboticArmId)
      
      if (response.success && response.data) {
        setServoMotors(response.data)
      } else {
        console.error("Failed to fetch servo motors:", response.error)
        setServoMotors([]) // Use empty array as fallback
      }
    } catch (err) {
      console.error("Error fetching servo motors:", err)
      setServoMotors([]) // Use empty array as fallback
    } finally {
      setIsLoadingServos(false)
    }
  }, [])

  // Load params and fetch data
  useEffect(() => {
    async function loadParams() {
      const resolvedParams = await params
      setArmId(resolvedParams.id)
      fetchRoboticArm(resolvedParams.id)
      fetchServoMotors(resolvedParams.id)
      fetchMaintenanceHistory(resolvedParams.id)
    }
    loadParams()
  }, [params, fetchRoboticArm, fetchServoMotors, fetchMaintenanceHistory])

  // Generate alerts when data changes
  useEffect(() => {
    if (roboticArm || maintenanceHistory.length > 0) {
      const generatedAlerts = generateAlerts(roboticArm, maintenanceHistory)
      setAlerts(generatedAlerts)
    }
  }, [roboticArm, maintenanceHistory, generateAlerts])

  // Calculate health and efficiency based on operational data
  const calculateHealth = (arm: RoboticArm) => {
    const maxHours = 10000
    return Math.max(0, Math.round(100 - (arm.operationalHours / maxHours) * 20))
  }

  const calculateEfficiency = (arm: RoboticArm) => {
    // Mock efficiency based on status and hours
    if (arm.status === 'ERROR') return 62
    if (arm.status === 'MAINTENANCE') return 75
    if (arm.status === 'OFFLINE') return 0
    return 96
  }

  // Mock temperature based on power consumption
  const getMockTemperature = (powerConsumption: number) => {
    return Math.round(35 + (powerConsumption / 100))
  }

  // Mock vibration
  const getMockVibration = () => {
    return 0.5
  }

  // Fetch all robotic arms for the dropdown
  const [roboticArms, setRoboticArms] = useState<Array<{ value: string; label: string }>>([])
  
  useEffect(() => {
    const fetchRoboticArms = async () => {
      const { roboticArmService } = await import("@/lib/api/robotic-arm.service")
      const response = await roboticArmService.getAll()
      if (response.success && response.data) {
        const options = response.data.map(arm => ({
          value: arm.id,
          label: `${arm.name} (${arm.serialNumber})`,
        }))
        setRoboticArms(options)
      }
    }
    fetchRoboticArms()
  }, [])

  // Customize servo motor form configuration with custom trigger button and dynamic robotic arms
  const customServoConfig = {
    ...servoMotorFormConfig,
    // Update the roboticArmId field with actual robotic arms from the database
    fields: servoMotorFormConfig.fields.map(field => {
      if (field.name === 'roboticArmId') {
        return {
          ...field,
          options: roboticArms.length > 0 ? roboticArms : field.options
        }
      }
      return field
    }),
    trigger: (
      <Button size="lg" className="gap-2 rounded">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 12h14" />
          <path d="M12 5v14" />
        </svg>
        Add Servo Motor
      </Button>
    ),
  }

  // Handle servo motor form submission
  const handleServoSubmit = async (formData: Record<string, string>) => {
    try {
      console.log('=== FORM DATA RECEIVED ===')
      console.log(JSON.stringify(formData, null, 2))
      
      const { servoMotorService } = await import("@/lib/api/servo-motor.service")
      
      // Helper to convert empty strings to undefined
      const toOptionalString = (value: string | undefined) => 
        value && value.trim() !== '' ? value.trim() : undefined
      
      const toOptionalNumber = (value: string | undefined, parser: (s: string) => number) =>
        value && value.trim() !== '' ? parser(value) : undefined
      
      const servoData = {
        motorId: formData.motorId?.trim(),
        motorName: formData.motorName?.trim(),
        roboticArmId: formData.roboticArmId || armId,
        jointPosition: formData.jointPosition,
        model: formData.model?.trim(),
        manufacturer: toOptionalString(formData.manufacturer),
        maxTorque: toOptionalNumber(formData.maxTorque, parseFloat),
        maxSpeed: toOptionalNumber(formData.maxSpeed, parseInt),
        ratedVoltage: toOptionalString(formData.ratedVoltage),
        ratedCurrent: toOptionalString(formData.ratedCurrent),
        encoderResolution: toOptionalString(formData.encoderResolution),
        gearRatio: toOptionalString(formData.gearRatio),
        serialNumber: toOptionalString(formData.serialNumber),
        installationDate: toOptionalString(formData.installationDate),
        notes: toOptionalString(formData.notes),
      }

      console.log('=== SERVO DATA BEFORE API CALL ===')
      console.log(JSON.stringify(servoData, null, 2))

      const response = await servoMotorService.create(servoData)

      console.log('=== API RESPONSE ===')
      console.log(JSON.stringify(response, null, 2))

      if (!response.success) {
        console.error('=== API ERROR ===')
        console.error(JSON.stringify(response.error, null, 2))
        throw new Error(response.error?.message || "Failed to create servo motor")
      }

      // Refresh the servo motor list after successful creation
      console.log("Servo motor created successfully:", response.data)
      await fetchServoMotors(armId)
      
    } catch (err) {
      console.error("Error submitting servo motor:", err)
      throw err // Re-throw to let DynamicFormDialog handle it
    }
  }

  // Handle robotic arm edit
  const handleEditRoboticArm = async (formData: Record<string, string>) => {
    try {
      const { toast } = await import('sonner')
      
      const updateData = {
        name: formData.name?.trim(),
        model: formData.model?.trim(),
        manufacturer: formData.manufacturer?.trim(),
        serialNumber: formData.serialNumber?.trim(),
        status: formData.status as ArmStatus | undefined,
        installationDate: formData.installationDate,
        lastMaintenanceAt: formData.lastMaintenanceAt || undefined,
        operationalHours: formData.operationalHours ? parseFloat(formData.operationalHours) : undefined,
        maxReach: formData.maxReach ? parseFloat(formData.maxReach) : undefined,
        payload: formData.payload ? parseFloat(formData.payload) : undefined,
        repeatability: formData.repeatability ? parseFloat(formData.repeatability) : undefined,
        ipRating: formData.ipRating || undefined,
        voltage: formData.voltage ? parseFloat(formData.voltage) : undefined,
        powerConsumption: formData.powerConsumption ? parseFloat(formData.powerConsumption) : undefined,
        location: formData.location?.trim(),
        description: formData.description || undefined,
      }
      
      const response = await roboticArmService.update(armId, updateData)
      
      if (response.success && response.data) {
        toast.success('Robotic arm updated', {
          description: `"${response.data.name}" has been updated successfully`
        })
        fetchRoboticArm(armId)
        setIsEditArmDialogOpen(false)
      } else if (response.error) {
        const errorMsg = Array.isArray(response.error.message)
          ? response.error.message.join(', ')
          : response.error.message
        toast.error('Failed to update robotic arm', {
          description: errorMsg
        })
        throw new Error(errorMsg)
      }
    } catch (error) {
      console.error('Error updating robotic arm:', error)
      throw error
    }
  }

  // Handle servo motor delete
  const handleDeleteServo = async (servoId: string, servoName: string) => {
    try {
      const { toast } = await import('sonner')
      const { servoMotorService } = await import("@/lib/api/servo-motor.service")
      
      const response = await servoMotorService.delete(servoId)
      
      if (response.success) {
        toast.success('Servo motor deleted', {
          description: `"${servoName}" has been removed successfully`
        })
        await fetchServoMotors(armId)
      } else {
        toast.error('Failed to delete servo motor', {
          description: response.error?.message || 'An error occurred'
        })
      }
    } catch (error) {
      console.error('Error deleting servo motor:', error)
      const { toast } = await import('sonner')
      toast.error('Error', {
        description: 'Failed to delete servo motor'
      })
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6 p-6">
        <div className="h-8 w-64 bg-muted animate-pulse rounded" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 bg-muted animate-pulse rounded" />
          ))}
        </div>
      </div>
    )
  }

  if (error || !roboticArm) {
    return (
      <div className="flex flex-col gap-6 p-6">
        <h1 className="text-2xl font-bold">Robotic Arm Not Found</h1>
        <p className="text-muted-foreground">{error || "The requested robotic arm could not be found."}</p>
        <Button onClick={() => router.back()}>Go Back</Button>
      </div>
    )
  }

  const health = calculateHealth(roboticArm)
  const efficiency = calculateEfficiency(roboticArm)
  const temperature = getMockTemperature(roboticArm.powerConsumption)
  const vibration = getMockVibration()

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{roboticArm.name}</h1>
            <p className="text-sm text-muted-foreground">
              Line A - Assembly • {roboticArm.location}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <DigitalTwinDialog 
            roboticArm={{
              name: roboticArm.name,
              status: roboticArm.status,
              temperature: temperature,
              efficiency: efficiency,
              powerConsumption: roboticArm.powerConsumption,
            }}
          />
          <DynamicFormDialog
            config={{
              ...roboticArmFormConfig,
              title: "Edit Robotic Arm",
              description: "Update the robotic arm details",
              submitLabel: "Save Changes",
              trigger: (
                <Button variant="outline" size="lg" className="gap-2 rounded">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" />
                    <path d="m15 5 4 4" />
                  </svg>
                  Edit Robotic Arm
                </Button>
              ),
            }}
            onSubmit={handleEditRoboticArm}
            open={isEditArmDialogOpen}
            onOpenChange={setIsEditArmDialogOpen}
            validationSchema={roboticArmSchema}
              initialValues={{
                name: roboticArm.name,
                model: roboticArm.model,
                manufacturer: roboticArm.manufacturer,
                serialNumber: roboticArm.serialNumber,
                status: roboticArm.status,
                installationDate: roboticArm.installationDate instanceof Date
                  ? roboticArm.installationDate.toISOString().split('T')[0]
                  : roboticArm.installationDate.toString().split('T')[0],
                lastMaintenanceAt: roboticArm.lastMaintenanceAt
                  ? (roboticArm.lastMaintenanceAt instanceof Date
                    ? roboticArm.lastMaintenanceAt.toISOString().split('T')[0]
                    : roboticArm.lastMaintenanceAt.toString().split('T')[0])
                  : '',
                operationalHours: roboticArm.operationalHours.toString(),
                maxReach: roboticArm.maxReach.toString(),
                payload: roboticArm.payload.toString(),
                repeatability: roboticArm.repeatability.toString(),
                ipRating: roboticArm.ipRating || '',
                voltage: roboticArm.voltage.toString(),
                powerConsumption: roboticArm.powerConsumption.toString(),
                location: roboticArm.location,
                description: roboticArm.description || '',
              }}
            />
          <AddServoMotorDialog
            roboticArmId={armId}
            onServoMotorAdded={() => fetchServoMotors(armId)}
            trigger={
              <Button size="lg" className="gap-2 rounded">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 12h14" />
                  <path d="M12 5v14" />
                </svg>
                Add Servo Motor
              </Button>
            }
          />
          <Badge 
            variant={health >= 85 ? "outline" : health >= 70 ? "secondary" : "destructive"}
            className="text-sm px-3 py-1.5"
          >
            {health >= 85 ? "Healthy" : health >= 50 ? "Degrading" : "Critical"}
          </Badge>
        </div>
      </div>

      {/* Key Metrics Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Health Score</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{health}%</div>
            <Progress 
              value={health} 
              className={`mt-2 h-2 ${
                health >= 85 ? "[&>*]:bg-green-500" : 
                health >= 70 ? "[&>*]:bg-yellow-500" : 
                "[&>*]:bg-red-500"
              }`}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Temperature</CardTitle>
            <Thermometer className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{temperature}°C</div>
            <p className="text-xs text-muted-foreground mt-1">
              {temperature > 75 ? "Above normal" : "Within range"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Vibration</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{vibration} mm/s</div>
            <p className="text-xs text-muted-foreground mt-1">Normal</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Efficiency</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{efficiency}%</div>
            <Progress value={efficiency} className="mt-2 h-2" />
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="servos">Servo Motors</TabsTrigger>
          <TabsTrigger value="maintenance">Maintenance</TabsTrigger>
          <TabsTrigger value="alerts">Alerts</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4 mt-6">
          <div className="grid gap-4 md:grid-cols-2">
            {/* System Information */}
            <Card>
              <CardHeader>
                <CardTitle>System Information</CardTitle>
                <CardDescription>Technical specifications and details</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Model</p>
                    <p className="font-medium">{roboticArm.model}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Manufacturer</p>
                    <p className="font-medium">{roboticArm.manufacturer}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Serial Number</p>
                    <p className="font-medium">{roboticArm.serialNumber}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Install Date</p>
                    <p className="font-medium">
                      {new Date(roboticArm.installationDate).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </p>
                  </div>
                </div>
                <div className="border-t pt-3 grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Operating Hours</p>
                    <p className="font-medium">{roboticArm.operationalHours.toLocaleString()} hrs</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Power Consumption</p>
                    <p className="font-medium">{roboticArm.powerConsumption / 1000} kW</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Total Cycles</p>
                    <p className="font-medium">{mockServoMotors[0].cycles.toLocaleString()}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Location</p>
                    <p className="font-medium text-sm">{roboticArm.location}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Performance Metrics */}
            <Card>
              <CardHeader>
                <CardTitle>Performance Metrics</CardTitle>
                <CardDescription>Real-time operational data</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Health Score</span>
                    <span className="font-semibold">{health}%</span>
                  </div>
                  <Progress 
                    value={health} 
                    className={`h-2 ${
                      health >= 85 ? "[&>*]:bg-green-500" : 
                      health >= 70 ? "[&>*]:bg-yellow-500" : 
                      "[&>*]:bg-red-500"
                    }`}
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Efficiency</span>
                    <span className="font-semibold">{efficiency}%</span>
                  </div>
                  <Progress value={efficiency} className="h-2" />
                </div>
                <div className="border-t pt-4 grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Thermometer className="h-4 w-4 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">Temperature</p>
                    </div>
                    <p className="text-2xl font-bold">{temperature}°C</p>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Activity className="h-4 w-4 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">Vibration</p>
                    </div>
                    <p className="text-2xl font-bold">{vibration} mm/s</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="servos" className="space-y-4 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Servo Motor Status</CardTitle>
              <CardDescription>
                {isLoadingServos ? 'Loading servo motors...' : `${servoMotors.length} servo motor(s) registered - click to view details`}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingServos ? (
                <div className="flex items-center justify-center py-12">
                  <div className="text-center">
                    <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent" />
                    <p className="mt-4 text-sm text-muted-foreground">Loading servo motors...</p>
                  </div>
                </div>
              ) : servoMotors.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-muted-foreground">No servo motors registered yet.</p>
                  <p className="text-sm text-muted-foreground mt-2">Click "Add Servo Motor" to register a new motor.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {servoMotors.map((servo, index) => (
                    <div key={servo.id}>
                      {index > 0 && <div className="border-t my-4" />}
                      <div className="relative group">
                        <div 
                          className="grid gap-4 md:grid-cols-2 cursor-pointer hover:bg-accent/50 -mx-4 px-4 py-2 rounded-lg transition-colors"
                          onClick={() => router.push(`/dashboard/robotic-arms/${armId}/servo/${servo.id}`)}
                        >
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <h4 className="font-semibold">{servo.motorName} ({servo.jointPosition})</h4>
                              <div className="flex items-center gap-2">
                                <Badge variant="outline" className="bg-green-500/10 text-green-700 border-green-500/20">
                                  Active
                                </Badge>
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                                    <Button variant="ghost" size="icon" className="h-8 w-8">
                                      <MoreVertical className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem onClick={(e) => {
                                      e.stopPropagation()
                                      router.push(`/dashboard/robotic-arms/${armId}/servo/${servo.id}`)
                                    }}>
                                      <Eye className="mr-2 h-4 w-4" />
                                      View Details
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={(e) => {
                                      e.stopPropagation()
                                      setEditingServo(servo)
                                      setIsEditServoDialogOpen(true)
                                    }}>
                                      <Edit className="mr-2 h-4 w-4" />
                                      Edit
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem 
                                      className="text-destructive focus:text-destructive"
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        handleDeleteServo(servo.id, servo.motorName)
                                      }}
                                    >
                                      <Trash2 className="mr-2 h-4 w-4" />
                                      Delete
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>
                            </div>
                          <div className="grid grid-cols-2 gap-3 text-sm">
                            <div>
                              <p className="text-muted-foreground">Motor ID</p>
                              <p className="font-medium">{servo.motorId}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Model</p>
                              <p className="font-medium">{servo.model}</p>
                            </div>
                          </div>
                          {servo.manufacturer && (
                            <div className="text-sm">
                              <p className="text-muted-foreground">Manufacturer</p>
                              <p className="font-medium">{servo.manufacturer}</p>
                            </div>
                          )}
                        </div>
                        <div className="space-y-3">
                          {servo.maxTorque && (
                            <div className="text-sm">
                              <p className="text-muted-foreground">Max Torque</p>
                              <p className="font-medium">{servo.maxTorque} Nm</p>
                            </div>
                          )}
                          {servo.maxSpeed && (
                            <div className="text-sm">
                              <p className="text-muted-foreground">Max Speed</p>
                              <p className="font-medium">{servo.maxSpeed} RPM</p>
                            </div>
                          )}
                          {servo.serialNumber && (
                            <div className="text-sm">
                              <p className="text-muted-foreground">Serial Number</p>
                              <p className="font-medium font-mono text-xs">{servo.serialNumber}</p>
                            </div>
                          )}
                        </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="maintenance" className="space-y-4 mt-6">
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Last Maintenance</CardTitle>
                <Wrench className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">Nov 15</div>
                <p className="text-xs text-muted-foreground mt-1">18 days ago</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Next Scheduled</CardTitle>
                <Wrench className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                {(() => {
                  const nextMaintenance = maintenanceHistory.find(m => 
                    new Date(m.scheduledDate) > new Date() && 
                    (m.status === 'SCHEDULED' || m.status === 'IN_PROGRESS')
                  )
                  if (nextMaintenance) {
                    const daysUntil = Math.ceil(
                      (new Date(nextMaintenance.scheduledDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
                    )
                    return (
                      <>
                        <div className="text-2xl font-bold">
                          {new Date(nextMaintenance.scheduledDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          {daysUntil > 0 ? `In ${daysUntil} days` : daysUntil === 0 ? 'Today' : `${Math.abs(daysUntil)} days overdue`}
                        </p>
                      </>
                    )
                  }
                  return (
                    <>
                      <div className="text-2xl font-bold">-</div>
                      <p className="text-xs text-muted-foreground mt-1">No scheduled</p>
                    </>
                  )
                })()}
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Maintenance Count</CardTitle>
                <Wrench className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{maintenanceHistory.length}</div>
                <p className="text-xs text-muted-foreground mt-1">Total interventions</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Maintenance History</CardTitle>
              <CardDescription>
                {isLoadingMaintenance ? 'Loading maintenance records...' : `${maintenanceHistory.length} maintenance record(s)`}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingMaintenance ? (
                <div className="flex items-center justify-center py-12">
                  <div className="text-center">
                    <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent" />
                    <p className="mt-4 text-sm text-muted-foreground">Loading maintenance history...</p>
                  </div>
                </div>
              ) : maintenanceHistory.length === 0 ? (
                <div className="text-center py-12">
                  <Wrench className="h-12 w-12 mx-auto text-muted-foreground opacity-50" />
                  <p className="text-muted-foreground mt-4">No maintenance records found.</p>
                  <p className="text-sm text-muted-foreground mt-2">Maintenance activities will appear here once recorded.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {maintenanceHistory.map((maintenance, index) => {
                    const getTypeColor = (type: string) => {
                      switch (type) {
                        case 'CORRECTIVE': return { bg: 'bg-red-500/10', text: 'text-red-600' }
                        case 'EMERGENCY': return { bg: 'bg-orange-500/10', text: 'text-orange-600' }
                        case 'PREDICTIVE': return { bg: 'bg-purple-500/10', text: 'text-purple-600' }
                        case 'INSPECTION': return { bg: 'bg-green-500/10', text: 'text-green-600' }
                        default: return { bg: 'bg-blue-500/10', text: 'text-blue-600' }
                      }
                    }
                    const getStatusVariant = (status: string) => {
                      switch (status) {
                        case 'COMPLETED': return 'outline'
                        case 'IN_PROGRESS': return 'default'
                        case 'SCHEDULED': return 'secondary'
                        case 'OVERDUE': return 'destructive'
                        case 'CANCELLED': return 'outline'
                        default: return 'outline'
                      }
                    }
                    const colors = getTypeColor(maintenance.type)
                    return (
                      <div key={maintenance.id}>
                        {index > 0 && <div className="border-t my-4" />}
                        <div className="flex gap-4">
                          <div className="flex flex-col items-center">
                            <div className={`flex h-8 w-8 items-center justify-center rounded-full ${colors.bg}`}>
                              <Wrench className={`h-4 w-4 ${colors.text}`} />
                            </div>
                            {index < maintenanceHistory.length - 1 && (
                              <div className="w-0.5 flex-1 bg-border mt-2" style={{ minHeight: "40px" }} />
                            )}
                          </div>
                          <div className="flex-1 space-y-2 pb-4">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="font-medium">{maintenance.description || `${maintenance.type} Maintenance`}</p>
                                <p className="text-sm text-muted-foreground mt-1">
                                  {new Date(maintenance.scheduledDate).toLocaleDateString("en-US", {
                                    year: "numeric",
                                    month: "long",
                                    day: "numeric",
                                  })}
                                </p>
                              </div>
                              <div className="flex gap-2">
                                <Badge variant={getStatusVariant(maintenance.status)}>
                                  {maintenance.status}
                                </Badge>
                                <Badge variant="outline">
                                  {maintenance.type}
                                </Badge>
                              </div>
                            </div>
                            <div className="flex items-center gap-4 text-sm text-muted-foreground flex-wrap">
                              {maintenance.technician && (
                                <>
                                  <span>Technician: {maintenance.technician}</span>
                                  <span>•</span>
                                </>
                              )}
                              {maintenance.downtimeHours !== null && maintenance.downtimeHours !== undefined && (
                                <>
                                  <span>Downtime: {maintenance.downtimeHours.toFixed(1)}h</span>
                                  <span>•</span>
                                </>
                              )}
                              <span>Priority: {maintenance.priority}</span>
                              {maintenance.totalCost !== null && maintenance.totalCost !== undefined && maintenance.totalCost > 0 && (
                                <>
                                  <span>•</span>
                                  <span>Cost: ${maintenance.totalCost.toFixed(2)}</span>
                                </>
                              )}
                            </div>
                            {maintenance.actionsTaken && (
                              <p className="text-sm text-muted-foreground mt-2">
                                {maintenance.actionsTaken}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="alerts" className="space-y-4 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Active Alerts</CardTitle>
              <CardDescription>
                {alerts.length === 0 
                  ? 'No active alerts for this robotic arm' 
                  : `${alerts.length} active alert${alerts.length !== 1 ? 's' : ''} and notification${alerts.length !== 1 ? 's' : ''}`
                }
              </CardDescription>
            </CardHeader>
            <CardContent>
              {alerts.length === 0 ? (
                <div className="text-center py-12">
                  <CheckCircle className="h-12 w-12 mx-auto text-green-500 opacity-50" />
                  <p className="text-muted-foreground mt-4">All systems operational</p>
                  <p className="text-sm text-muted-foreground mt-2">No alerts or warnings at this time</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {alerts.map((alert) => {
                    const getAlertConfig = (type: string) => {
                      switch (type) {
                        case 'error':
                          return {
                            icon: AlertTriangle,
                            borderColor: 'border-red-500/30',
                            bgColor: 'bg-red-500/5',
                            iconColor: 'text-red-500',
                            badgeClass: 'bg-red-500/10 text-red-700 border-red-500/20',
                            label: 'Error',
                          }
                        case 'warning':
                          return {
                            icon: AlertTriangle,
                            borderColor: 'border-yellow-500/30',
                            bgColor: 'bg-yellow-500/5',
                            iconColor: 'text-yellow-500',
                            badgeClass: 'bg-yellow-500/10 text-yellow-700 border-yellow-500/20',
                            label: 'Warning',
                          }
                        default:
                          return {
                            icon: Info,
                            borderColor: 'border-blue-500/30',
                            bgColor: 'bg-blue-500/5',
                            iconColor: 'text-blue-500',
                            badgeClass: 'bg-blue-500/10 text-blue-700 border-blue-500/20',
                            label: 'Info',
                          }
                      }
                    }

                    const config = getAlertConfig(alert.type)
                    const AlertIcon = config.icon

                    return (
                      <div
                        key={alert.id}
                        className={`rounded-lg border ${config.borderColor} ${config.bgColor} p-4`}
                      >
                        <div className="flex items-start gap-3">
                          <AlertIcon className={`h-5 w-5 shrink-0 mt-0.5 ${config.iconColor}`} />
                          <div className="flex-1 space-y-1">
                            <div className="flex items-center justify-between">
                              <Badge variant="outline" className={config.badgeClass}>
                                {config.label}
                              </Badge>
                              <span className="text-xs text-muted-foreground">
                                {alert.timestamp.toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            </div>
                            <p className="text-sm font-medium mt-2">
                              {alert.title}
                            </p>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Edit Servo Motor Dialog */}
      {editingServo && (
        <AddServoMotorDialog
          roboticArmId={armId}
          servoMotorId={editingServo.id}
          initialData={editingServo}
          isEditMode={true}
          open={isEditServoDialogOpen}
          onOpenChange={(open) => {
            setIsEditServoDialogOpen(open)
            if (!open) {
              setEditingServo(null)
            }
          }}
          onServoMotorAdded={() => {
            fetchServoMotors(armId)
            setIsEditServoDialogOpen(false)
            setEditingServo(null)
          }}
          trigger={null}
        />
      )}
    </div>
  )
}
