import { Wrench, Calendar, Clock, CheckCircle } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

export default function MaintenancePage() {
  const maintenanceActivities = [
    {
      id: "MA-2025-087",
      equipment: "RA-12 Servo Motor J2",
      type: "Preventive",
      status: "Completed",
      scheduledDate: "2025-11-30",
      completedDate: "2025-11-30",
      downtime: 2.5,
      technician: "John Smith",
      description: "Routine servo motor inspection and lubrication",
      nextDue: "2026-02-28",
    },
    {
      id: "MA-2025-086",
      equipment: "RA-07 Servo Motor J1",
      type: "Corrective",
      status: "In Progress",
      scheduledDate: "2025-11-30",
      downtime: 4.0,
      technician: "Sarah Johnson",
      description: "Repair elevated vibration issue",
      nextDue: "2026-01-30",
    },
    {
      id: "MA-2025-085",
      equipment: "RA-03 Servo Motor J3",
      type: "Emergency",
      status: "Critical",
      scheduledDate: "2025-11-29",
      downtime: 6.0,
      technician: "Mike Davis",
      description: "Temperature sensor replacement and cooling system check",
      nextDue: "2025-12-29",
    },
    {
      id: "MA-2025-084",
      equipment: "RA-21 End Effector",
      type: "Preventive",
      status: "Completed",
      scheduledDate: "2025-11-28",
      completedDate: "2025-11-28",
      downtime: 1.5,
      technician: "John Smith",
      description: "End effector calibration and alignment",
      nextDue: "2026-02-26",
    },
    {
      id: "MA-2025-083",
      equipment: "RA-15 Servo Motor J5",
      type: "Preventive",
      status: "Completed",
      scheduledDate: "2025-11-27",
      completedDate: "2025-11-27",
      downtime: 3.0,
      technician: "Sarah Johnson",
      description: "Servo motor bearing replacement",
      nextDue: "2026-02-25",
    },
    {
      id: "MA-2025-082",
      equipment: "RA-09 Control Unit",
      type: "Corrective",
      status: "Scheduled",
      scheduledDate: "2025-12-02",
      technician: "Mike Davis",
      description: "Software update and diagnostic check",
      nextDue: "2026-03-02",
    },
  ]

  const upcomingMaintenance = [
    { equipment: "RA-12", type: "Preventive", dueDate: "2025-12-05", priority: "Medium" },
    { equipment: "RA-18", type: "Preventive", dueDate: "2025-12-07", priority: "Low" },
    { equipment: "RA-22", type: "Preventive", dueDate: "2025-12-10", priority: "Medium" },
    { equipment: "RA-04", type: "Preventive", dueDate: "2025-12-12", priority: "Low" },
  ]

  const getStatusVariant = (status: string) => {
    switch (status) {
      case "Completed":
        return "default"
      case "In Progress":
        return "secondary"
      case "Critical":
        return "destructive"
      case "Scheduled":
        return "outline"
      default:
        return "secondary"
    }
  }

  const getTypeVariant = (type: string) => {
    switch (type) {
      case "Emergency":
        return "destructive"
      case "Corrective":
        return "default"
      case "Preventive":
        return "outline"
      default:
        return "secondary"
    }
  }

  const getPriorityVariant = (priority: string) => {
    switch (priority) {
      case "High":
        return "destructive"
      case "Medium":
        return "default"
      case "Low":
        return "secondary"
      default:
        return "outline"
    }
  }

  const completedCount = maintenanceActivities.filter((m) => m.status === "Completed").length
  const inProgressCount = maintenanceActivities.filter((m) => m.status === "In Progress").length
  const scheduledCount = maintenanceActivities.filter((m) => m.status === "Scheduled").length
  const totalDowntime = maintenanceActivities.reduce((sum, m) => sum + (m.downtime || 0), 0)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Maintenance Management</h1>
          <p className="text-muted-foreground">
            Track and schedule maintenance activities across all equipment
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <CheckCircle className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{completedCount}</div>
            <p className="text-muted-foreground text-xs">This month</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In Progress</CardTitle>
            <Clock className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{inProgressCount}</div>
            <p className="text-muted-foreground text-xs">Active work orders</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Scheduled</CardTitle>
            <Calendar className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{scheduledCount}</div>
            <p className="text-muted-foreground text-xs">Upcoming activities</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Downtime</CardTitle>
            <Wrench className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalDowntime.toFixed(1)} hrs</div>
            <p className="text-muted-foreground text-xs">This week</p>
          </CardContent>
        </Card>
      </div>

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
                <TableHead>Scheduled Date</TableHead>
                <TableHead className="text-right">Downtime</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {maintenanceActivities.map((activity) => (
                <TableRow key={activity.id}>
                  <TableCell className="font-medium font-mono text-sm">
                    {activity.id}
                  </TableCell>
                  <TableCell>{activity.equipment}</TableCell>
                  <TableCell>
                    <Badge variant={getTypeVariant(activity.type)} className="text-xs">
                      {activity.type}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={getStatusVariant(activity.status)} className="text-xs">
                      {activity.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {new Date(activity.scheduledDate).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </TableCell>
                  <TableCell className="text-right">
                    {activity.downtime ? `${activity.downtime} hrs` : "-"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Upcoming Maintenance</CardTitle>
            <CardDescription>
              Scheduled preventive maintenance activities
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {upcomingMaintenance.map((item, index) => (
              <div key={index} className="flex items-center justify-between rounded-lg border p-3">
                <div className="space-y-1">
                  <p className="text-sm font-medium">{item.equipment}</p>
                  <p className="text-muted-foreground text-xs">
                    {item.type} •{" "}
                    {new Date(item.dueDate).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })}
                  </p>
                </div>
                <Badge variant={getPriorityVariant(item.priority)} className="text-xs">
                  {item.priority}
                </Badge>
              </div>
            ))}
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
    </div>
  )
}
