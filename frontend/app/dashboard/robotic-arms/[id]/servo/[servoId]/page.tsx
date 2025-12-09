"use client"

import { useParams, useRouter } from "next/navigation"
import { useState, useEffect } from "react"
import { ArrowLeft, Thermometer, Activity, Gauge, RotateCw, AlertTriangle, TrendingUp, Calendar, Edit, Leaf, Zap, Eye, CheckCircle, XCircle } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { TelemetryTable } from "@/components/telemetry-table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { AddServoMotorDialog } from "../../../components/add-servo-motor-dialog"
import { 
  calculateAveragePower, 
  calculateDailyCarbonFootprint, 
  calculateAnnualCarbonFootprint,
  formatCarbonFootprint,
  CARBON_INTENSITY_FACTORS 
} from "@/lib/utils/carbon-footprint"

export default function ServoMotorDetailPage() {
  const params = useParams()
  const router = useRouter()
  const armId = params.id as string
  const servoId = params.servoId as string

  const [servo, setServo] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [telemetryData, setTelemetryData] = useState<any[]>([])
  const [carbonMetrics, setCarbonMetrics] = useState({
    avgPower: 0,
    dailyFootprint: 0,
    annualFootprint: 0,
    totalStored: 0,
    dailyAverageStored: 0,
    lastCalculation: null as string | null,
    region: "US_AVERAGE",
  })

  const fetchServoMotor = async () => {
    try {
      setIsLoading(true)
      const { servoMotorService } = await import("@/lib/api/servo-motor.service")
      const response = await servoMotorService.getById(servoId)
      
      if (response.success && response.data) {
        setServo(response.data)
        setError(null)
      } else {
        setError(response.error?.message || "Failed to load servo motor")
      }
    } catch (err) {
      console.error("Error fetching servo motor:", err)
      setError("An unexpected error occurred")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchServoMotor()
    fetchTelemetryForCarbonCalculation()
  }, [servoId])

  const fetchTelemetryForCarbonCalculation = async () => {
    try {
      // Fetch stored carbon footprint from database
      const { getCarbonFootprintSummary } = await import("@/lib/api/carbon-footprint.service")
      const carbonSummary = await getCarbonFootprintSummary(servoId)
      
      // Fetch recent telemetry for average power calculation
      const { telemetryService } = await import("@/lib/api/telemetry.service")
      const response = await telemetryService.getByServoMotor(servoId, 100)
      
      if (response.success && response.data) {
        setTelemetryData(response.data)
        
        // Calculate live metrics from telemetry
        const avgPower = calculateAveragePower(response.data)
        const daily = calculateDailyCarbonFootprint(avgPower, 24, CARBON_INTENSITY_FACTORS.DEFAULT)
        const annual = calculateAnnualCarbonFootprint(avgPower, 24, CARBON_INTENSITY_FACTORS.DEFAULT)
        
        // Use stored carbon footprint if available, otherwise use calculated
        setCarbonMetrics({
          avgPower,
          dailyFootprint: daily,
          annualFootprint: annual,
          totalStored: carbonSummary?.totalCarbonFootprintKg || 0,
          dailyAverageStored: carbonSummary?.dailyAverageKg || 0,
          lastCalculation: carbonSummary?.lastCalculationAt || null,
          region: carbonSummary?.carbonIntensityRegion || "US_AVERAGE",
        })
      }
    } catch (err) {
      console.error("Error fetching carbon data:", err)
    }
  }

  const handleServoMotorUpdated = async () => {
    await fetchServoMotor()
    setIsEditDialogOpen(false)
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
          <p className="text-muted-foreground">Loading servo motor details...</p>
        </div>
      </div>
    )
  }

  if (error || !servo) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Card className="w-96">
          <CardHeader>
            <CardTitle>Servo Motor Not Found</CardTitle>
            <CardDescription>{error || "The requested servo motor could not be found."}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => router.push(`/dashboard/robotic-arms/${armId}`)} className="w-full">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Robotic Arm
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push(`/dashboard/robotic-arms/${armId}`)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{servo.motorName}</h1>
            <p className="text-muted-foreground mt-1">
              {servo.roboticArm?.name || "Robotic Arm"} • {servo.jointPosition} • {servo.motorId}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <AddServoMotorDialog
            roboticArmId={armId}
            servoMotorId={servoId}
            initialData={servo}
            isEditMode={true}
            onServoMotorAdded={handleServoMotorUpdated}
            trigger={
              <Button variant="outline" size="lg" className="gap-2">
                <Edit className="h-4 w-4" />
                Edit Details
              </Button>
            }
          />
          <Badge variant="outline" className="text-base px-4 py-2">
            Active
          </Badge>
        </div>
      </div>

      {/* Multi-Agent System Status */}
      <Card>
        <CardHeader>
          <CardTitle>Multi-Agent System Status</CardTitle>
          <CardDescription>Real-time status of autonomous agents managing this servo motor</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {/* Supervisor Agent */}
            <Card className="border-blue-200 bg-blue-50/50 dark:border-blue-800 dark:bg-blue-950/20">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <Badge variant="secondary" className="text-xs">IDLE</Badge>
                  <Eye className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                </div>
                <CardTitle className="text-sm font-semibold mt-2">Supervisor Agent</CardTitle>
                <CardDescription className="text-xs">Orchestrating</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <div className="text-xs font-medium text-muted-foreground">CURRENT TASK</div>
                  <div className="text-sm">Awaiting next briefing</div>
                </div>
                <div className="space-y-2">
                  <div className="text-xs font-medium text-muted-foreground">PLAN COVERAGE</div>
                  <Progress value={0} className="h-2" />
                  <div className="text-xs text-right">0%</div>
                </div>
                <Separator />
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <div className="text-muted-foreground">STEPS</div>
                    <div className="font-semibold">0</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">WEEKLY VELOCITY</div>
                    <div className="font-semibold">No</div>
                  </div>
                </div>
                <div className="text-xs text-muted-foreground pt-2">Awaiting guidance from Supervisor.</div>
              </CardContent>
            </Card>

            {/* Researcher Agent */}
            <Card className="border-purple-200 bg-purple-50/50 dark:border-purple-800 dark:bg-purple-950/20">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <Badge variant="secondary" className="text-xs">IDLE</Badge>
                  <Activity className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                </div>
                <CardTitle className="text-sm font-semibold mt-2">Researcher Agent</CardTitle>
                <CardDescription className="text-xs">Investigating</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <div className="text-xs font-medium text-muted-foreground">CURRENT TASK</div>
                  <div className="text-sm">Standing by for research requests</div>
                </div>
                <div className="space-y-2">
                  <div className="text-xs font-medium text-muted-foreground">RESEARCH PROGRESS</div>
                  <Progress value={0} className="h-2" />
                  <div className="text-xs text-right">0%</div>
                </div>
                <Separator />
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <div className="text-muted-foreground">FINDINGS</div>
                    <div className="font-semibold">0</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">STATUSES</div>
                    <div className="font-semibold">0</div>
                  </div>
                </div>
                <div className="text-xs text-muted-foreground pt-2">Researcher awaiting assignment.</div>
              </CardContent>
            </Card>

            {/* Synthesizer Agent */}
            <Card className="border-amber-200 bg-amber-50/50 dark:border-amber-800 dark:bg-amber-950/20">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <Badge variant="secondary" className="text-xs">IDLE</Badge>
                  <TrendingUp className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                </div>
                <CardTitle className="text-sm font-semibold mt-2">Synthesizer Agent</CardTitle>
                <CardDescription className="text-xs">Synthesizing</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <div className="text-xs font-medium text-muted-foreground">CURRENT TASK</div>
                  <div className="text-sm">Awaiting synthesized solution</div>
                </div>
                <div className="space-y-2">
                  <div className="text-xs font-medium text-muted-foreground">DRAFT QUALITY</div>
                  <Progress value={0} className="h-2" />
                  <div className="text-xs text-right">0%</div>
                </div>
                <Separator />
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <div className="text-muted-foreground">ACTIONS</div>
                    <div className="font-semibold">0</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">IMPACTS</div>
                    <div className="font-semibold">Pending</div>
                  </div>
                </div>
                <div className="text-xs text-muted-foreground pt-2">Synthesizer awaiting prior agents.</div>
              </CardContent>
            </Card>

            {/* Execution Agent */}
            <Card className="border-green-200 bg-green-50/50 dark:border-green-800 dark:bg-green-950/20">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <Badge variant="secondary" className="text-xs">IDLE</Badge>
                  <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
                </div>
                <CardTitle className="text-sm font-semibold mt-2">Execution Agent</CardTitle>
                <CardDescription className="text-xs">Executing</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <div className="text-xs font-medium text-muted-foreground">CURRENT TASK</div>
                  <div className="text-sm">Awaiting synthesized solution</div>
                </div>
                <div className="space-y-2">
                  <div className="text-xs font-medium text-muted-foreground">DELIVERY READY</div>
                  <Progress value={0} className="h-2" />
                  <div className="text-xs text-right">0%</div>
                </div>
                <Separator />
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <div className="text-muted-foreground">ACTIONS</div>
                    <div className="font-semibold">0</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">IMPACTS</div>
                    <div className="font-semibold">0</div>
                  </div>
                </div>
                <div className="text-xs text-muted-foreground pt-2">Executor standing by for draft.</div>
              </CardContent>
            </Card>

            {/* Quality Reviewer Agent */}
            <Card className="border-rose-200 bg-rose-50/50 dark:border-rose-800 dark:bg-rose-950/20">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <Badge variant="secondary" className="text-xs">IDLE</Badge>
                  <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                </div>
                <CardTitle className="text-sm font-semibold mt-2">Quality Reviewer Agent</CardTitle>
                <CardDescription className="text-xs">Reviewing</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <div className="text-xs font-medium text-muted-foreground">CURRENT TASK</div>
                  <div className="text-sm">Awaiting executor submission</div>
                </div>
                <div className="space-y-2">
                  <div className="text-xs font-medium text-muted-foreground">APPROVAL READY</div>
                  <Progress value={0} className="h-2" />
                  <div className="text-xs text-right">Pending</div>
                </div>
                <Separator />
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <div className="text-muted-foreground">ISSUES</div>
                    <div className="font-semibold">0</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">DECISION</div>
                    <div className="font-semibold">Pending</div>
                  </div>
                </div>
                <div className="text-xs text-muted-foreground pt-2">Reviewer awaiting Executor submission.</div>
              </CardContent>
            </Card>
          </div>

          {/* Last Activity Timestamp */}
          <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
            <div>No supervisor notes captured yet</div>
            <div>Last activity: --</div>
          </div>
        </CardContent>
      </Card>

      {/* Real-time Metrics Cards - Telemetry data will be integrated later */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Motor ID</CardTitle>
            <Activity className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{servo.motorId}</div>
            <p className="text-muted-foreground text-xs mt-2">Unique identifier</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Joint Position</CardTitle>
            <RotateCw className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{servo.jointPosition}</div>
            <p className="text-muted-foreground text-xs mt-2">Joint location</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Model</CardTitle>
            <Gauge className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold">{servo.model}</div>
            <p className="text-muted-foreground text-xs mt-2">Motor model</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Manufacturer</CardTitle>
            <Activity className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold">{servo.manufacturer || "N/A"}</div>
            <p className="text-muted-foreground text-xs mt-2">Equipment maker</p>
          </CardContent>
        </Card>
      </div>

      {/* Technical Specifications */}
      <Card>
        <CardHeader>
          <CardTitle>Technical Specifications</CardTitle>
          <CardDescription>Motor specifications and ratings</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Model</span>
                <span className="font-medium">{servo.model}</span>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Manufacturer</span>
                <span className="font-medium">{servo.manufacturer || "N/A"}</span>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Max Torque</span>
                <span className="font-medium">{servo.maxTorque ? `${servo.maxTorque} Nm` : "N/A"}</span>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Max Speed</span>
                <span className="font-medium">{servo.maxSpeed ? `${servo.maxSpeed} RPM` : "N/A"}</span>
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Rated Voltage</span>
                <span className="font-medium">{servo.ratedVoltage || "N/A"}</span>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Rated Current</span>
                <span className="font-medium">{servo.ratedCurrent || "N/A"}</span>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Encoder Resolution</span>
                <span className="font-medium">{servo.encoderResolution || "N/A"}</span>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Gear Ratio</span>
                <span className="font-medium">{servo.gearRatio || "N/A"}</span>
              </div>
            </div>
          </div>
          {servo.serialNumber && (
            <>
              <Separator className="my-4" />
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Serial Number</span>
                <span className="font-medium">{servo.serialNumber}</span>
              </div>
            </>
          )}
          {servo.notes && (
            <>
              <Separator className="my-4" />
              <div className="space-y-2">
                <span className="text-sm text-muted-foreground">Notes</span>
                <p className="text-sm">{servo.notes}</p>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Lifecycle & Maintenance */}
      <Card>
        <CardHeader>
          <CardTitle>Lifecycle & Maintenance</CardTitle>
          <CardDescription>Expected lifespan and maintenance schedule</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Expected Lifespan</span>
                <span className="font-medium">
                  {servo.expectedLifespanHours ? `${servo.expectedLifespanHours.toLocaleString()} hours` : "N/A"}
                </span>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Maintenance Interval</span>
                <span className="font-medium">
                  {servo.maintenanceIntervalHours ? `${servo.maintenanceIntervalHours.toLocaleString()} hours` : "N/A"}
                </span>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Last Maintenance</span>
                <span className="font-medium">
                  {servo.lastMaintenanceDate
                    ? new Date(servo.lastMaintenanceDate).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })
                    : "N/A"}
                </span>
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Lubrication Interval</span>
                <span className="font-medium">
                  {servo.lubricationIntervalHours ? `${servo.lubricationIntervalHours.toLocaleString()} hours` : "N/A"}
                </span>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Warranty Expiry</span>
                <span className="font-medium">
                  {servo.warrantyExpiryDate
                    ? new Date(servo.warrantyExpiryDate).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })
                    : "N/A"}
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Operating Specifications */}
      <Card>
        <CardHeader>
          <CardTitle>Operating Specifications</CardTitle>
          <CardDescription>Operating temperature range and load specifications</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Operating Temp Min</span>
                <span className="font-medium">
                  {servo.operatingTempMin !== null && servo.operatingTempMin !== undefined
                    ? `${servo.operatingTempMin}°C`
                    : "N/A"}
                </span>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Operating Temp Max</span>
                <span className="font-medium">
                  {servo.operatingTempMax !== null && servo.operatingTempMax !== undefined
                    ? `${servo.operatingTempMax}°C`
                    : "N/A"}
                </span>
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Duty Cycle</span>
                <span className="font-medium">{servo.dutyCycle || "N/A"}</span>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Max Continuous Load</span>
                <span className="font-medium">
                  {servo.maxContinuousLoad !== null && servo.maxContinuousLoad !== undefined
                    ? `${servo.maxContinuousLoad}%`
                    : "N/A"}
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Monitoring & Safety */}
      <Card>
        <CardHeader>
          <CardTitle>Monitoring & Safety</CardTitle>
          <CardDescription>Safety thresholds and criticality level</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Vibration Threshold</span>
                <span className="font-medium">
                  {servo.vibrationThreshold !== null && servo.vibrationThreshold !== undefined
                    ? `${servo.vibrationThreshold} mm/s`
                    : "N/A"}
                </span>
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Criticality Level</span>
                <span className="font-medium">
                  {servo.criticalityLevel ? (
                    <Badge
                      variant={
                        servo.criticalityLevel === "CRITICAL"
                          ? "destructive"
                          : servo.criticalityLevel === "HIGH"
                            ? "default"
                            : "secondary"
                      }
                    >
                      {servo.criticalityLevel}
                    </Badge>
                  ) : (
                    "N/A"
                  )}
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Advanced Features */}
      <Card>
        <CardHeader>
          <CardTitle>Advanced Features</CardTitle>
          <CardDescription>Digital twin, firmware, and environmental profiles</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Sensor Package Type</span>
                <span className="font-medium">{servo.sensorPackageType || "N/A"}</span>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Firmware Version</span>
                <span className="font-medium">{servo.firmwareVersion || "N/A"}</span>
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Digital Twin ID</span>
                <span className="font-medium">{servo.digitalTwinId || "N/A"}</span>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Environmental Profile</span>
                <span className="font-medium">{servo.environmentalProfile || "N/A"}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Carbon Footprint & Energy Metrics */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Leaf className="h-5 w-5 text-green-600" />
            Carbon Footprint & Energy Consumption
          </CardTitle>
          <CardDescription>
            Cumulative environmental impact tracked from telemetry data
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Zap className="h-4 w-4" />
                Average Power
              </div>
              <div className="text-2xl font-bold">{carbonMetrics.avgPower.toFixed(1)} W</div>
              <p className="text-xs text-muted-foreground">
                Recent 100 readings
              </p>
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Leaf className="h-4 w-4" />
                Total Carbon Footprint
              </div>
              <div className="text-2xl font-bold text-green-600">
                {formatCarbonFootprint(carbonMetrics.totalStored)}
              </div>
              <p className="text-xs text-muted-foreground">
                Cumulative since installation
              </p>
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <TrendingUp className="h-4 w-4" />
                Daily Average
              </div>
              <div className="text-2xl font-bold text-blue-600">
                {formatCarbonFootprint(carbonMetrics.dailyAverageStored)}
              </div>
              <p className="text-xs text-muted-foreground">
                Per day average
              </p>
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Calendar className="h-4 w-4" />
                Last Updated
              </div>
              <div className="text-sm font-medium">
                {carbonMetrics.lastCalculation
                  ? new Date(carbonMetrics.lastCalculation).toLocaleString("en-US", {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : "Not calculated"}
              </div>
              <p className="text-xs text-muted-foreground">
                Auto-updates every 30s
              </p>
            </div>
          </div>
          
          <Separator className="my-4" />
          
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-lg bg-muted/50 p-4">
              <div className="space-y-2">
                <p className="text-sm font-medium flex items-center gap-2">
                  <Leaf className="h-4 w-4" />
                  Projected Impact (Current Rate)
                </p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-muted-foreground">Daily:</span>
                    <span className="ml-1 font-medium">{formatCarbonFootprint(carbonMetrics.dailyFootprint)}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Annual:</span>
                    <span className="ml-1 font-medium">{formatCarbonFootprint(carbonMetrics.annualFootprint)}</span>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="rounded-lg bg-muted/50 p-4">
              <div className="space-y-2">
                <p className="text-sm font-medium flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4" />
                  Calculation Settings
                </p>
                <div className="text-xs space-y-1">
                  <div>
                    <span className="text-muted-foreground">Region:</span>
                    <span className="ml-1 font-medium">{carbonMetrics.region}</span>
                  </div>
                  <p className="text-muted-foreground">
                    Using {CARBON_INTENSITY_FACTORS[carbonMetrics.region as keyof typeof CARBON_INTENSITY_FACTORS] || CARBON_INTENSITY_FACTORS.DEFAULT} kg CO₂/kWh
                  </p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Installation & Tracking Info */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Installation Date</CardTitle>
            <Calendar className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold">
              {servo.installationDate
                ? new Date(servo.installationDate).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })
                : "N/A"}
            </div>
            <p className="text-muted-foreground text-xs mt-1">
              {servo.installationDate
                ? `${Math.floor((new Date().getTime() - new Date(servo.installationDate).getTime()) / (1000 * 60 * 60 * 24))} days ago`
                : "Not recorded"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Created</CardTitle>
            <Calendar className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold">
              {new Date(servo.createdAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </div>
            <p className="text-muted-foreground text-xs mt-1">Record created</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Last Updated</CardTitle>
            <Calendar className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold">
              {new Date(servo.updatedAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </div>
            <p className="text-muted-foreground text-xs mt-1">
              {Math.floor((new Date().getTime() - new Date(servo.updatedAt).getTime()) / (1000 * 60 * 60 * 24))} days ago
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Telemetry Data Section */}
      <div className="col-span-full">
        <Tabs defaultValue="recent" className="w-full">
          <TabsList>
            <TabsTrigger value="recent">Recent Telemetry</TabsTrigger>
            <TabsTrigger value="all">All Readings</TabsTrigger>
          </TabsList>
          <TabsContent value="recent" className="mt-4">
            <TelemetryTable servoMotorId={servoId} limit={50} />
          </TabsContent>
          <TabsContent value="all" className="mt-4">
            <TelemetryTable servoMotorId={servoId} limit={200} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
