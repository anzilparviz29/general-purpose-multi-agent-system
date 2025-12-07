"use client"

import { useEffect, useState } from "react"
import { Wrench, Calendar, Clock, CheckCircle, TrendingUp, Activity, AlertTriangle, RefreshCw } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { maintenanceService } from "@/lib/api/maintenance.service"
import { MaintenanceDetailsDialog } from "./components/maintenance-details-dialog"
import {
  MaintenanceRecord,
  MaintenanceSummary,
  MaintenanceStatus,
  MaintenanceType,
  MaintenancePriority,
} from "@/lib/types/maintenance"

interface RoboticArmInMaintenance {
  id: string
  name: string
  model: string
  location: string
  status: string
  lastMaintenanceAt: string | null
  operationalHours: number
}

export default function MaintenancePage() {
  const [maintenanceActivities, setMaintenanceActivities] = useState<MaintenanceRecord[]>([])
  const [upcomingMaintenance, setUpcomingMaintenance] = useState<MaintenanceRecord[]>([])
  const [roboticArmsInMaintenance, setRoboticArmsInMaintenance] = useState<RoboticArmInMaintenance[]>([])
  const [summary, setSummary] = useState<MaintenanceSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null)
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false)
  const [selectedArm, setSelectedArm] = useState<{ id: string; name: string } | null>(null)

  useEffect(() => {
    fetchMaintenanceData()
    
    // Auto-refresh every 10 seconds
    const interval = setInterval(() => {
      fetchMaintenanceData()
    }, 10000)
    
    return () => clearInterval(interval)
  }, [])

  const fetchMaintenanceData = async () => {
    try {
      const isManualRefresh = refreshing
      if (!isManualRefresh) {
        setLoading(true)
      }
      
      // Import robotic arm service
      const { roboticArmService } = await import("@/lib/api/robotic-arm.service")
      
      // Update overdue records first
      try {
        await maintenanceService.updateOverdueRecords()
      } catch (error) {
        console.error("Failed to update overdue records:", error)
        // Continue with data fetch even if overdue update fails
      }
      
      // Fetch all data in parallel
      const [activities, upcoming, summaryData, armsResponse] = await Promise.all([
        maintenanceService.getAll(),
        maintenanceService.getUpcoming(30),
        maintenanceService.getSummary(),
        roboticArmService.getByStatus('MAINTENANCE' as any),
      ])

      setMaintenanceActivities(activities)
      setUpcomingMaintenance(upcoming)
      setSummary(summaryData)
      
      // Set robotic arms in maintenance
      if (armsResponse.success && armsResponse.data) {
        setRoboticArmsInMaintenance(armsResponse.data as any)
      }
      
      setLastUpdate(new Date())
    } catch (error) {
      console.error("Failed to fetch maintenance data:", error)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }
  
  const handleManualRefresh = async () => {
    setRefreshing(true)
    await fetchMaintenanceData()
  }
  const getStatusVariant = (status: MaintenanceStatus) => {
    switch (status) {
      case MaintenanceStatus.COMPLETED:
        return "default"
      case MaintenanceStatus.IN_PROGRESS:
        return "secondary"
      case MaintenanceStatus.OVERDUE:
        return "destructive"
      case MaintenanceStatus.SCHEDULED:
        return "outline"
      default:
        return "secondary"
    }
  }

  const getTypeVariant = (type: MaintenanceType) => {
    switch (type) {
      case MaintenanceType.EMERGENCY:
        return "destructive"
      case MaintenanceType.CORRECTIVE:
        return "default"
      case MaintenanceType.PREVENTIVE:
        return "outline"
      case MaintenanceType.PREDICTIVE:
        return "secondary"
      default:
        return "secondary"
    }
  }

  const getPriorityVariant = (priority: MaintenancePriority) => {
    switch (priority) {
      case MaintenancePriority.CRITICAL:
        return "destructive"
      case MaintenancePriority.HIGH:
        return "destructive"
      case MaintenancePriority.MEDIUM:
        return "default"
      case MaintenancePriority.LOW:
        return "secondary"
      default:
        return "outline"
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading maintenance data...</p>
        </div>
      </div>
    )
  }

  // Calculate compliance percentages
  const preventiveCompliance = summary && summary.preventive > 0
    ? Math.round((summary.completed / summary.preventive) * 100)
    : 100

  const responseTimeCompliance = 88 // This would come from metrics
  const firstTimeFixRate = 92 // This would come from metrics

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Maintenance Management</h1>
          <p className="text-muted-foreground">
            Track and schedule maintenance activities across all equipment
            {lastUpdate && (
              <span className="ml-2 text-xs">
                • Last updated: {lastUpdate.toLocaleTimeString()}
              </span>
            )}
          </p>
        </div>
        <Button
          onClick={handleManualRefresh}
          disabled={refreshing}
          variant="outline"
          size="sm"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <CheckCircle className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary?.completed || 0}</div>
            <p className="text-muted-foreground text-xs">
              {summary?.total || 0} total activities
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In Maintenance</CardTitle>
            <Clock className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {(summary?.inProgress || 0) + roboticArmsInMaintenance.length}
            </div>
            <p className="text-muted-foreground text-xs">
              {summary?.inProgress || 0} work orders, {roboticArmsInMaintenance.length} arms
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Scheduled</CardTitle>
            <Calendar className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary?.scheduled || 0}</div>
            <p className="text-muted-foreground text-xs">Upcoming activities</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Downtime</CardTitle>
            <Wrench className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {summary?.totalDowntime.toFixed(1) || 0} hrs
            </div>
            <p className="text-muted-foreground text-xs">
              Avg: {summary?.avgDowntime.toFixed(1) || 0} hrs per activity
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Maintenance Type Breakdown */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Maintenance by Type</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 rounded-full bg-green-500"></div>
                <span className="text-sm">Preventive</span>
              </div>
              <span className="text-sm font-semibold">{summary?.preventive || 0}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 rounded-full bg-yellow-500"></div>
                <span className="text-sm">Corrective</span>
              </div>
              <span className="text-sm font-semibold">{summary?.corrective || 0}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 rounded-full bg-red-500"></div>
                <span className="text-sm">Emergency</span>
              </div>
              <span className="text-sm font-semibold">{summary?.emergency || 0}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 rounded-full bg-blue-500"></div>
                <span className="text-sm">Predictive</span>
              </div>
              <span className="text-sm font-semibold">{summary?.predictive || 0}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Cost Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Total Cost</span>
                <span className="text-lg font-bold">
                  ${summary?.totalCost.toLocaleString() || 0}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Avg per Activity</span>
                <span className="text-sm font-semibold">
                  ${summary && summary.completed > 0 
                    ? Math.round(summary.totalCost / summary.completed).toLocaleString()
                    : 0}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Overdue & Critical</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-lg bg-destructive/10">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-destructive" />
                <span className="text-sm font-medium">Overdue</span>
              </div>
              <span className="text-lg font-bold text-destructive">
                {summary?.overdue || 0}
              </span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg bg-muted">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4" />
                <span className="text-sm font-medium">Cancelled</span>
              </div>
              <span className="text-lg font-bold">{summary?.cancelled || 0}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Robotic Arms in Maintenance */}
      {roboticArmsInMaintenance.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Wrench className="h-5 w-5 text-yellow-600" />
              Equipment Under Maintenance
            </CardTitle>
            <CardDescription>
              Robotic arms currently in maintenance mode
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {roboticArmsInMaintenance.map((arm) => (
                <Card 
                  key={arm.id} 
                  className="border-yellow-200 bg-yellow-50/50 dark:border-yellow-800 dark:bg-yellow-950/20 cursor-pointer hover:shadow-lg transition-shadow duration-200"
                  onClick={() => {
                    setSelectedArm({ id: arm.id, name: arm.name })
                    setDetailsDialogOpen(true)
                  }}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <Badge variant="default" className="bg-yellow-500 hover:bg-yellow-600">
                        Under Maintenance
                      </Badge>
                    </div>
                    <CardTitle className="text-base mt-2">{arm.name}</CardTitle>
                    <CardDescription className="text-xs">{arm.model}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Location</span>
                      <span className="font-medium">{arm.location}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Operational Hrs</span>
                      <span className="font-medium">{arm.operationalHours.toFixed(1)}h</span>
                    </div>
                    {arm.lastMaintenanceAt && (
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Last Maintenance</span>
                        <span className="font-medium">{formatDate(arm.lastMaintenanceAt)}</span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Maintenance Activities */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Maintenance Activities</CardTitle>
          <CardDescription>
            Latest maintenance work orders and their current status
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Activity ID</TableHead>
                <TableHead>Equipment</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Scheduled Date</TableHead>
                <TableHead className="text-right">Downtime</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {maintenanceActivities.slice(0, 10).map((activity) => (
                <TableRow key={activity.id}>
                  <TableCell className="font-medium font-mono text-sm">
                    {activity.activityId}
                  </TableCell>
                  <TableCell>
                    <div>
                      <p className="font-medium">{activity.equipmentName}</p>
                      {activity.technician && (
                        <p className="text-xs text-muted-foreground">{activity.technician}</p>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={getTypeVariant(activity.type)} className="text-xs">
                      {activity.type}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={getStatusVariant(activity.status)} className="text-xs">
                      {activity.status.replace('_', ' ')}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={getPriorityVariant(activity.priority)} className="text-xs">
                      {activity.priority}
                    </Badge>
                  </TableCell>
                  <TableCell>{formatDate(activity.scheduledDate)}</TableCell>
                  <TableCell className="text-right">
                    {activity.downtimeHours ? `${activity.downtimeHours} hrs` : "-"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Upcoming Maintenance */}
        <Card>
          <CardHeader>
            <CardTitle>Upcoming Maintenance</CardTitle>
            <CardDescription>
              Scheduled maintenance activities in the next 30 days
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {upcomingMaintenance.length > 0 ? (
              upcomingMaintenance.map((item) => (
                <div key={item.id} className="flex items-center justify-between rounded-lg border p-3">
                  <div className="space-y-1">
                    <p className="text-sm font-medium">{item.equipmentName}</p>
                    <p className="text-muted-foreground text-xs">
                      {item.type} • {formatDate(item.scheduledDate)}
                    </p>
                  </div>
                  <Badge variant={getPriorityVariant(item.priority)} className="text-xs">
                    {item.priority}
                  </Badge>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Calendar className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>No upcoming maintenance scheduled</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Maintenance Compliance</CardTitle>
            <CardDescription>
              Adherence to scheduled maintenance plans
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Preventive Maintenance</span>
                <span className="text-sm font-medium">96%</span>
              </div>
              <Progress value={96} />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Response Time</span>
                <span className="text-sm font-medium">88%</span>
              </div>
              <Progress value={88} />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">First-Time Fix Rate</span>
                <span className="text-sm font-medium">92%</span>
              </div>
              <Progress value={92} />
            </div>
            <div className="grid gap-3 pt-2">
              <div className="flex items-center justify-between rounded-lg border p-2">
                <span className="text-muted-foreground text-sm">Avg Response Time</span>
                <span className="text-sm font-semibold">2.3 hrs</span>
              </div>
              <div className="flex items-center justify-between rounded-lg border p-2">
                <span className="text-muted-foreground text-sm">Avg Completion Time</span>
                <span className="text-sm font-semibold">3.8 hrs</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Maintenance Details Dialog */}
      {selectedArm && (
        <MaintenanceDetailsDialog
          open={detailsDialogOpen}
          onOpenChange={setDetailsDialogOpen}
          roboticArmId={selectedArm.id}
          roboticArmName={selectedArm.name}
        />
      )}
    </div>
  )
}
