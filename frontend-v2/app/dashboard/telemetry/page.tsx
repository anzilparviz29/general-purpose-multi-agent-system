import { Activity, Thermometer, Zap, Gauge } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

export default function TelemetryPage() {
  const liveData = [
    {
      equipment: "RA-01",
      location: "Line A - Assembly",
      temperature: 42,
      vibration: 0.5,
      power: 8.2,
      speed: 95,
      cycles: 45231,
      status: "Healthy",
      lastUpdate: "2025-11-30T14:30:00",
    },
    {
      equipment: "RA-03",
      location: "Line A - Assembly",
      temperature: 82,
      vibration: 3.2,
      power: 12.5,
      speed: 62,
      cycles: 52140,
      status: "Critical",
      lastUpdate: "2025-11-30T14:30:00",
    },
    {
      equipment: "RA-07",
      location: "Line B - Welding",
      temperature: 68,
      vibration: 1.8,
      power: 15.3,
      speed: 78,
      cycles: 48923,
      status: "Warning",
      lastUpdate: "2025-11-30T14:30:00",
    },
    {
      equipment: "RA-12",
      location: "Line C - Packaging",
      temperature: 45,
      vibration: 0.8,
      power: 7.8,
      speed: 91,
      cycles: 41205,
      status: "Healthy",
      lastUpdate: "2025-11-30T14:30:00",
    },
    {
      equipment: "RA-15",
      location: "Line D - Quality Check",
      temperature: 42,
      vibration: 0.6,
      power: 6.9,
      speed: 94,
      cycles: 38742,
      status: "Healthy",
      lastUpdate: "2025-11-30T14:30:00",
    },
    {
      equipment: "RA-18",
      location: "Line B - Welding",
      temperature: 55,
      vibration: 1.2,
      power: 14.1,
      speed: 85,
      cycles: 47892,
      status: "Healthy",
      lastUpdate: "2025-11-30T14:30:00",
    },
    {
      equipment: "RA-21",
      location: "Line A - Assembly",
      temperature: 44,
      vibration: 0.7,
      power: 8.5,
      speed: 93,
      cycles: 43891,
      status: "Healthy",
      lastUpdate: "2025-11-30T14:30:00",
    },
    {
      equipment: "RA-22",
      location: "Line C - Packaging",
      temperature: 47,
      vibration: 0.9,
      power: 7.6,
      speed: 90,
      cycles: 42156,
      status: "Healthy",
      lastUpdate: "2025-11-30T14:30:00",
    },
  ]

  const getStatusVariant = (status: string) => {
    switch (status) {
      case "Critical":
        return "destructive"
      case "Warning":
        return "default"
      case "Healthy":
        return "outline"
      default:
        return "secondary"
    }
  }

  const getTempColor = (temp: number) => {
    if (temp >= 80) return "text-red-500"
    if (temp >= 65) return "text-yellow-500"
    return "text-green-500"
  }

  const getVibrationColor = (vib: number) => {
    if (vib >= 2.5) return "text-red-500"
    if (vib >= 1.5) return "text-yellow-500"
    return "text-green-500"
  }

  const avgTemp = (liveData.reduce((sum, d) => sum + d.temperature, 0) / liveData.length).toFixed(1)
  const avgVibration = (liveData.reduce((sum, d) => sum + d.vibration, 0) / liveData.length).toFixed(2)
  const avgPower = (liveData.reduce((sum, d) => sum + d.power, 0) / liveData.length).toFixed(1)
  const avgSpeed = Math.round(liveData.reduce((sum, d) => sum + d.speed, 0) / liveData.length)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Live Telemetry</h1>
          <p className="text-muted-foreground">
            Real-time sensor data and performance metrics from all equipment
          </p>
        </div>
        <Badge variant="outline" className="animate-pulse">
          <Activity className="mr-1 h-3 w-3" />
          Live
        </Badge>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Temperature</CardTitle>
            <Thermometer className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{avgTemp}°C</div>
            <p className="text-muted-foreground text-xs">Across all equipment</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Vibration</CardTitle>
            <Activity className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{avgVibration} mm/s</div>
            <p className="text-muted-foreground text-xs">Within normal range</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Power</CardTitle>
            <Zap className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{avgPower} kW</div>
            <p className="text-muted-foreground text-xs">Current consumption</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Speed</CardTitle>
            <Gauge className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{avgSpeed}%</div>
            <p className="text-muted-foreground text-xs">Of maximum capacity</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Real-Time Equipment Telemetry</CardTitle>
          <CardDescription>
            Live sensor readings updated every 5 seconds
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Equipment</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Temp (°C)</TableHead>
                <TableHead>Vibration</TableHead>
                <TableHead>Power (kW)</TableHead>
                <TableHead>Speed (%)</TableHead>
                <TableHead>Cycles</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {liveData.map((data) => (
                <TableRow key={data.equipment}>
                  <TableCell className="font-medium">{data.equipment}</TableCell>
                  <TableCell className="text-sm">{data.location}</TableCell>
                  <TableCell>
                    <span className={`font-semibold ${getTempColor(data.temperature)}`}>
                      {data.temperature}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className={`font-semibold ${getVibrationColor(data.vibration)}`}>
                      {data.vibration}
                    </span>
                  </TableCell>
                  <TableCell>{data.power}</TableCell>
                  <TableCell>{data.speed}</TableCell>
                  <TableCell className="font-mono text-sm">
                    {data.cycles.toLocaleString()}
                  </TableCell>
                  <TableCell>
                    <Badge variant={getStatusVariant(data.status)} className="text-xs">
                      {data.status}
                    </Badge>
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
            <CardTitle>Temperature Distribution</CardTitle>
            <CardDescription>Equipment temperature ranges</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm">Normal (&lt; 50°C)</span>
                <span className="text-sm font-medium">
                  {liveData.filter((d) => d.temperature < 50).length} units
                </span>
              </div>
              <div className="h-2 rounded-full bg-green-500" style={{ width: `${(liveData.filter((d) => d.temperature < 50).length / liveData.length) * 100}%` }} />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm">Elevated (50-65°C)</span>
                <span className="text-sm font-medium">
                  {liveData.filter((d) => d.temperature >= 50 && d.temperature < 65).length} units
                </span>
              </div>
              <div className="h-2 rounded-full bg-yellow-500" style={{ width: `${(liveData.filter((d) => d.temperature >= 50 && d.temperature < 65).length / liveData.length) * 100}%` }} />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm">Warning (65-80°C)</span>
                <span className="text-sm font-medium">
                  {liveData.filter((d) => d.temperature >= 65 && d.temperature < 80).length} units
                </span>
              </div>
              <div className="h-2 rounded-full bg-orange-500" style={{ width: `${(liveData.filter((d) => d.temperature >= 65 && d.temperature < 80).length / liveData.length) * 100}%` }} />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm">Critical (&gt; 80°C)</span>
                <span className="text-sm font-medium">
                  {liveData.filter((d) => d.temperature >= 80).length} units
                </span>
              </div>
              <div className="h-2 rounded-full bg-red-500" style={{ width: `${(liveData.filter((d) => d.temperature >= 80).length / liveData.length) * 100}%` }} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Vibration Analysis</CardTitle>
            <CardDescription>Equipment vibration levels</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm">Normal (&lt; 1.0 mm/s)</span>
                <span className="text-sm font-medium">
                  {liveData.filter((d) => d.vibration < 1.0).length} units
                </span>
              </div>
              <div className="h-2 rounded-full bg-green-500" style={{ width: `${(liveData.filter((d) => d.vibration < 1.0).length / liveData.length) * 100}%` }} />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm">Acceptable (1.0-1.5 mm/s)</span>
                <span className="text-sm font-medium">
                  {liveData.filter((d) => d.vibration >= 1.0 && d.vibration < 1.5).length} units
                </span>
              </div>
              <div className="h-2 rounded-full bg-blue-500" style={{ width: `${(liveData.filter((d) => d.vibration >= 1.0 && d.vibration < 1.5).length / liveData.length) * 100}%` }} />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm">Warning (1.5-2.5 mm/s)</span>
                <span className="text-sm font-medium">
                  {liveData.filter((d) => d.vibration >= 1.5 && d.vibration < 2.5).length} units
                </span>
              </div>
              <div className="h-2 rounded-full bg-yellow-500" style={{ width: `${(liveData.filter((d) => d.vibration >= 1.5 && d.vibration < 2.5).length / liveData.length) * 100}%` }} />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm">Critical (&gt; 2.5 mm/s)</span>
                <span className="text-sm font-medium">
                  {liveData.filter((d) => d.vibration >= 2.5).length} units
                </span>
              </div>
              <div className="h-2 rounded-full bg-red-500" style={{ width: `${(liveData.filter((d) => d.vibration >= 2.5).length / liveData.length) * 100}%` }} />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
