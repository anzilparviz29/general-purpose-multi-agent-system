"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Database, Table as TableIcon, RefreshCw, Download, ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { toast } from "sonner"

interface TableInfo {
  name: string
  count: number
  description: string
  category: "core" | "ai" | "telemetry"
}

export default function DatabasePage() {
  const router = useRouter()
  const [isRefreshing, setIsRefreshing] = useState(false)

  // Mock data - replace with actual API calls
  const tables: TableInfo[] = [
    {
      name: "ProductionLine",
      count: 12,
      description: "Production line configurations",
      category: "core",
    },
    {
      name: "RoboticArm",
      count: 45,
      description: "Robotic arm inventory",
      category: "core",
    },
    {
      name: "ServoMotor",
      count: 180,
      description: "Servo motor units with AI control",
      category: "core",
    },
    {
      name: "TelemetryLog",
      count: 15420,
      description: "Real-time telemetry data",
      category: "telemetry",
    },
    {
      name: "SpeedAdjustmentLog",
      count: 234,
      description: "AI-driven speed adjustments",
      category: "ai",
    },
    {
      name: "KnowledgeBase",
      count: 67,
      description: "SOP documents and procedures",
      category: "ai",
    },
    {
      name: "AIAgentRun",
      count: 156,
      description: "Agent execution history",
      category: "ai",
    },
    {
      name: "Settings",
      count: 28,
      description: "System configuration settings",
      category: "ai",
    },
    {
      name: "MaintenanceSchedule",
      count: 89,
      description: "Scheduled maintenance records",
      category: "core",
    },
  ]

  const handleRefresh = async () => {
    setIsRefreshing(true)
    try {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1000))
      toast.success("Database stats refreshed")
    } catch (error) {
      toast.error("Failed to refresh stats")
    } finally {
      setIsRefreshing(false)
    }
  }

  const handleExport = (tableName: string) => {
    toast.success(`Exporting ${tableName} data...`)
    // Implement actual export logic
  }

  const getCategoryColor = (category: string) => {
    const colors = {
      core: "bg-blue-100 text-blue-700",
      ai: "bg-purple-100 text-purple-700",
      telemetry: "bg-green-100 text-green-700",
    }
    return colors[category as keyof typeof colors] || "bg-gray-100 text-gray-700"
  }

  const getCategoryTables = (category: "core" | "ai" | "telemetry") => {
    return tables.filter((t) => t.category === category)
  }

  const totalRecords = tables.reduce((sum, table) => sum + table.count, 0)

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.back()}
            className="h-8 w-8"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Database Management</h1>
            <p className="text-muted-foreground mt-1">
              View and manage database tables and records
            </p>
          </div>
        </div>
        <Button onClick={handleRefresh} disabled={isRefreshing}>
          <RefreshCw className={`mr-2 h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
          Refresh Stats
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Tables</CardTitle>
            <TableIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{tables.length}</div>
            <p className="text-xs text-muted-foreground">Database tables</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Records</CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalRecords.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Across all tables</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Core Tables</CardTitle>
            <TableIcon className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {tables.filter((t) => t.category === "core").length}
            </div>
            <p className="text-xs text-muted-foreground">Production system</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">AI Tables</CardTitle>
            <TableIcon className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {tables.filter((t) => t.category === "ai").length}
            </div>
            <p className="text-xs text-muted-foreground">AI system data</p>
          </CardContent>
        </Card>
      </div>

      {/* Tables by Category */}
      <Card>
        <CardHeader>
          <CardTitle>Database Tables</CardTitle>
          <CardDescription>Browse tables organized by category</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="core" className="w-full">
            <TabsList>
              <TabsTrigger value="core">Core System</TabsTrigger>
              <TabsTrigger value="ai">AI & Analytics</TabsTrigger>
              <TabsTrigger value="telemetry">Telemetry</TabsTrigger>
              <TabsTrigger value="all">All Tables</TabsTrigger>
            </TabsList>

            <TabsContent value="core" className="space-y-4">
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Table Name</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead className="text-right">Records</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {getCategoryTables("core").map((table) => (
                      <TableRow key={table.name}>
                        <TableCell className="font-medium font-mono">
                          {table.name}
                        </TableCell>
                        <TableCell>{table.description}</TableCell>
                        <TableCell>
                          <Badge className={getCategoryColor(table.category)}>
                            {table.category}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          {table.count.toLocaleString()}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleExport(table.name)}
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>

            <TabsContent value="ai" className="space-y-4">
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Table Name</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead className="text-right">Records</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {getCategoryTables("ai").map((table) => (
                      <TableRow key={table.name}>
                        <TableCell className="font-medium font-mono">
                          {table.name}
                        </TableCell>
                        <TableCell>{table.description}</TableCell>
                        <TableCell>
                          <Badge className={getCategoryColor(table.category)}>
                            {table.category}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          {table.count.toLocaleString()}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleExport(table.name)}
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>

            <TabsContent value="telemetry" className="space-y-4">
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Table Name</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead className="text-right">Records</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {getCategoryTables("telemetry").map((table) => (
                      <TableRow key={table.name}>
                        <TableCell className="font-medium font-mono">
                          {table.name}
                        </TableCell>
                        <TableCell>{table.description}</TableCell>
                        <TableCell>
                          <Badge className={getCategoryColor(table.category)}>
                            {table.category}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          {table.count.toLocaleString()}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleExport(table.name)}
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>

            <TabsContent value="all" className="space-y-4">
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Table Name</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead className="text-right">Records</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tables.map((table) => (
                      <TableRow key={table.name}>
                        <TableCell className="font-medium font-mono">
                          {table.name}
                        </TableCell>
                        <TableCell>{table.description}</TableCell>
                        <TableCell>
                          <Badge className={getCategoryColor(table.category)}>
                            {table.category}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          {table.count.toLocaleString()}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleExport(table.name)}
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Quick Info */}
      <Card>
        <CardHeader>
          <CardTitle>Database Information</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Database Type:</span>
              <span className="font-medium">PostgreSQL</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">ORM:</span>
              <span className="font-medium">Prisma</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Connection:</span>
              <Badge variant="default">Connected</Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Last Migration:</span>
              <span className="font-medium">Pending</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
