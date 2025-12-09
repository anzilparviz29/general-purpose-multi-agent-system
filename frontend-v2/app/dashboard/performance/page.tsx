import { TrendingUp, Activity, Zap, Clock } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

export default function PerformancePage() {
  const performanceMetrics = [
    {
      equipment: "RA-01",
      line: "Line A - Assembly",
      oee: 96,
      availability: 98,
      performance: 99,
      quality: 99,
      mtbf: 1240,
      mttr: 2.5,
    },
    {
      equipment: "RA-03",
      line: "Line A - Assembly",
      oee: 45,
      availability: 62,
      performance: 75,
      quality: 97,
      mtbf: 420,
      mttr: 6.0,
    },
    {
      equipment: "RA-07",
      line: "Line B - Welding",
      oee: 78,
      availability: 85,
      performance: 92,
      quality: 99,
      mtbf: 820,
      mttr: 4.0,
    },
    {
      equipment: "RA-12",
      line: "Line C - Packaging",
      oee: 91,
      availability: 94,
      performance: 97,
      quality: 100,
      mtbf: 1120,
      mttr: 1.5,
    },
    {
      equipment: "RA-15",
      line: "Line D - Quality Check",
      oee: 94,
      availability: 96,
      performance: 98,
      quality: 100,
      mtbf: 1380,
      mttr: 3.0,
    },
    {
      equipment: "RA-18",
      line: "Line B - Welding",
      oee: 85,
      availability: 90,
      performance: 95,
      quality: 99,
      mtbf: 940,
      mttr: 3.5,
    },
    {
      equipment: "RA-21",
      line: "Line A - Assembly",
      oee: 93,
      availability: 95,
      performance: 98,
      quality: 100,
      mtbf: 1180,
      mttr: 2.8,
    },
    {
      equipment: "RA-22",
      line: "Line C - Packaging",
      oee: 90,
      availability: 93,
      performance: 97,
      quality: 99,
      mtbf: 1050,
      mttr: 2.2,
    },
  ]

  const getOEEColor = (oee: number) => {
    if (oee >= 85) return "bg-green-500"
    if (oee >= 70) return "bg-yellow-500"
    if (oee >= 50) return "bg-orange-500"
    return "bg-red-500"
  }

  const avgOEE = Math.round(
    performanceMetrics.reduce((sum, m) => sum + m.oee, 0) / performanceMetrics.length
  )
  const avgAvailability = Math.round(
    performanceMetrics.reduce((sum, m) => sum + m.availability, 0) / performanceMetrics.length
  )
  const avgPerformance = Math.round(
    performanceMetrics.reduce((sum, m) => sum + m.performance, 0) / performanceMetrics.length
  )
  const avgQuality = Math.round(
    performanceMetrics.reduce((sum, m) => sum + m.quality, 0) / performanceMetrics.length
  )

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Performance Metrics</h1>
          <p className="text-muted-foreground">
            Overall Equipment Effectiveness (OEE) and key performance indicators
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average OEE</CardTitle>
            <TrendingUp className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{avgOEE}%</div>
            <Progress value={avgOEE} className="mt-2" />
            <p className="text-muted-foreground mt-2 text-xs">World-class: 85%+</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Availability</CardTitle>
            <Activity className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{avgAvailability}%</div>
            <Progress value={avgAvailability} className="mt-2" />
            <p className="text-muted-foreground mt-2 text-xs">Uptime vs. planned production</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Performance</CardTitle>
            <Zap className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{avgPerformance}%</div>
            <Progress value={avgPerformance} className="mt-2" />
            <p className="text-muted-foreground mt-2 text-xs">Actual vs. ideal cycle time</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Quality</CardTitle>
            <Clock className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{avgQuality}%</div>
            <Progress value={avgQuality} className="mt-2" />
            <p className="text-muted-foreground mt-2 text-xs">Good units vs. total units</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Equipment Performance Overview</CardTitle>
          <CardDescription>
            OEE metrics breakdown: Availability × Performance × Quality
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Equipment</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>OEE</TableHead>
                <TableHead>Availability</TableHead>
                <TableHead>Performance</TableHead>
                <TableHead>Quality</TableHead>
                <TableHead>MTBF (hrs)</TableHead>
                <TableHead>MTTR (hrs)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {performanceMetrics.map((metric) => (
                <TableRow key={metric.equipment}>
                  <TableCell className="font-medium">{metric.equipment}</TableCell>
                  <TableCell className="text-sm">{metric.line}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{metric.oee}%</span>
                      <div className="h-2 w-16 rounded-full bg-muted">
                        <div
                          className={`h-2 rounded-full ${getOEEColor(metric.oee)}`}
                          style={{ width: `${metric.oee}%` }}
                        />
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{metric.availability}%</TableCell>
                  <TableCell>{metric.performance}%</TableCell>
                  <TableCell>{metric.quality}%</TableCell>
                  <TableCell>{metric.mtbf}</TableCell>
                  <TableCell>{metric.mttr}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>OEE Distribution</CardTitle>
            <CardDescription>Equipment performance categories</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm">World-Class (≥ 85%)</span>
                <span className="text-sm font-medium">
                  {performanceMetrics.filter((m) => m.oee >= 85).length} units
                </span>
              </div>
              <div
                className="h-2 rounded-full bg-green-500"
                style={{
                  width: `${(performanceMetrics.filter((m) => m.oee >= 85).length / performanceMetrics.length) * 100}%`,
                }}
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm">Good (70-84%)</span>
                <span className="text-sm font-medium">
                  {performanceMetrics.filter((m) => m.oee >= 70 && m.oee < 85).length} units
                </span>
              </div>
              <div
                className="h-2 rounded-full bg-yellow-500"
                style={{
                  width: `${(performanceMetrics.filter((m) => m.oee >= 70 && m.oee < 85).length / performanceMetrics.length) * 100}%`,
                }}
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm">Fair (50-69%)</span>
                <span className="text-sm font-medium">
                  {performanceMetrics.filter((m) => m.oee >= 50 && m.oee < 70).length} units
                </span>
              </div>
              <div
                className="h-2 rounded-full bg-orange-500"
                style={{
                  width: `${(performanceMetrics.filter((m) => m.oee >= 50 && m.oee < 70).length / performanceMetrics.length) * 100}%`,
                }}
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm">Poor (&lt; 50%)</span>
                <span className="text-sm font-medium">
                  {performanceMetrics.filter((m) => m.oee < 50).length} units
                </span>
              </div>
              <div
                className="h-2 rounded-full bg-red-500"
                style={{
                  width: `${(performanceMetrics.filter((m) => m.oee < 50).length / performanceMetrics.length) * 100}%`,
                }}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Reliability Metrics</CardTitle>
            <CardDescription>Mean Time Between Failures & Mean Time To Repair</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Average MTBF</span>
                <span className="text-2xl font-bold">
                  {Math.round(
                    performanceMetrics.reduce((sum, m) => sum + m.mtbf, 0) /
                      performanceMetrics.length
                  )}{" "}
                  hrs
                </span>
              </div>
              <p className="text-muted-foreground text-xs">
                Higher MTBF indicates better reliability
              </p>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Average MTTR</span>
                <span className="text-2xl font-bold">
                  {(
                    performanceMetrics.reduce((sum, m) => sum + m.mttr, 0) /
                    performanceMetrics.length
                  ).toFixed(1)}{" "}
                  hrs
                </span>
              </div>
              <p className="text-muted-foreground text-xs">
                Lower MTTR indicates faster repair times
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="rounded-lg border p-3">
                <p className="text-muted-foreground text-xs">Best MTBF</p>
                <p className="text-lg font-semibold">
                  {Math.max(...performanceMetrics.map((m) => m.mtbf))} hrs
                </p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-muted-foreground text-xs">Best MTTR</p>
                <p className="text-lg font-semibold">
                  {Math.min(...performanceMetrics.map((m) => m.mttr))} hrs
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
