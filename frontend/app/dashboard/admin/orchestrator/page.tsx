"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Activity, Bot, PlayCircle, Clock, CheckCircle2, XCircle, AlertCircle, ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "sonner"
import { orchestratorService, type AgentRunResult } from "@/lib/api/orchestrator.service"

const statusColors = {
  RUNNING: "bg-blue-500",
  COMPLETED: "bg-green-500",
  FAILED: "bg-red-500",
  CANCELLED: "bg-gray-500",
}

const statusIcons = {
  RUNNING: Clock,
  COMPLETED: CheckCircle2,
  FAILED: XCircle,
  CANCELLED: AlertCircle,
}

export default function OrchestratorPage() {
  const router = useRouter()
  const [isHealthy, setIsHealthy] = useState<boolean | null>(null)
  const [isRunDialogOpen, setIsRunDialogOpen] = useState(false)
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false)
  const [selectedRun, setSelectedRun] = useState<AgentRunResult | null>(null)
  const [runFormData, setRunFormData] = useState({
    question: "",
    servoMotorId: "",
  })
  const [recentRuns, setRecentRuns] = useState<AgentRunResult[]>([])
  const [isRunning, setIsRunning] = useState(false)

  useEffect(() => {
    checkHealth()
    // Poll health every 30 seconds
    const interval = setInterval(checkHealth, 30000)
    return () => clearInterval(interval)
  }, [])

  const checkHealth = async () => {
    try {
      const response = await orchestratorService.healthCheck()
      setIsHealthy(response.success && response.status === "connected")
    } catch (error) {
      setIsHealthy(false)
      console.error("Health check failed:", error)
    }
  }

  const handleRunOrchestrator = async () => {
    if (!runFormData.question) {
      toast.error("Please enter a question")
      return
    }

    setIsRunning(true)
    try {
      const response = await orchestratorService.run(
        runFormData.question,
        runFormData.servoMotorId || undefined
      )

      if (response.success) {
        toast.success("Orchestrator run completed")
        setRecentRuns([response.data, ...recentRuns])
        setSelectedRun(response.data)
        setIsViewDialogOpen(true)
      } else {
        toast.error(response.data.error || "Run failed")
      }

      setIsRunDialogOpen(false)
      setRunFormData({ question: "", servoMotorId: "" })
    } catch (error: any) {
      toast.error(error.message || "Failed to run orchestrator")
      console.error(error)
    } finally {
      setIsRunning(false)
    }
  }

  const viewRunDetails = (run: AgentRunResult) => {
    setSelectedRun(run)
    setIsViewDialogOpen(true)
  }

  const getStatusIcon = (status: string) => {
    const Icon = statusIcons[status as keyof typeof statusIcons] || Clock
    return <Icon className="h-4 w-4" />
  }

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
            <h1 className="text-3xl font-bold tracking-tight">AI Orchestrator</h1>
            <p className="text-muted-foreground mt-1">
              Monitor and manage multi-agent AI system
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Badge
            variant={isHealthy ? "default" : "destructive"}
            className="flex items-center gap-1"
          >
            <div
              className={`h-2 w-2 rounded-full ${
                isHealthy ? "bg-green-400 animate-pulse" : "bg-red-400"
              }`}
            />
            {isHealthy ? "Connected" : "Disconnected"}
          </Badge>
          <Dialog open={isRunDialogOpen} onOpenChange={setIsRunDialogOpen}>
            <DialogTrigger asChild>
              <Button disabled={!isHealthy}>
                <PlayCircle className="mr-2 h-4 w-4" />
                Run Orchestrator
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Run AI Orchestrator</DialogTitle>
                <DialogDescription>
                  Execute the multi-agent system with a question or task
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="question">Question / Task *</Label>
                  <Textarea
                    id="question"
                    value={runFormData.question}
                    onChange={(e) =>
                      setRunFormData({ ...runFormData, question: e.target.value })
                    }
                    placeholder="e.g., Monitor telemetry for servo motor and adjust speed if needed"
                    rows={4}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="servoMotorId">Servo Motor ID (Optional)</Label>
                  <Input
                    id="servoMotorId"
                    value={runFormData.servoMotorId}
                    onChange={(e) =>
                      setRunFormData({ ...runFormData, servoMotorId: e.target.value })
                    }
                    placeholder="Leave empty for general questions"
                  />
                </div>
              </div>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline">Cancel</Button>
                </DialogClose>
                <Button
                  onClick={handleRunOrchestrator}
                  disabled={isRunning || !runFormData.question}
                >
                  {isRunning ? "Running..." : "Execute"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Runs</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{recentRuns.length}</div>
            <p className="text-xs text-muted-foreground">In current session</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Successful</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {recentRuns.filter((r) => r.success).length}
            </div>
            <p className="text-xs text-muted-foreground">Completed successfully</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Failed</CardTitle>
            <XCircle className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {recentRuns.filter((r) => !r.success).length}
            </div>
            <p className="text-xs text-muted-foreground">With errors</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Anomalies Detected</CardTitle>
            <AlertCircle className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {recentRuns.filter((r) => r.anomaly_detected).length}
            </div>
            <p className="text-xs text-muted-foreground">Requiring action</p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Runs */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Agent Runs</CardTitle>
          <CardDescription>
            View recent orchestrator executions and their outcomes
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Run ID</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Anomaly</TableHead>
                  <TableHead>Speed Adjusted</TableHead>
                  <TableHead>Agents</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentRuns.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      No recent runs. Click "Run Orchestrator" to start.
                    </TableCell>
                  </TableRow>
                ) : (
                  recentRuns.map((run) => (
                    <TableRow key={run.run_id}>
                      <TableCell className="font-mono text-sm">
                        {run.run_id.substring(0, 12)}...
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={run.success ? "default" : "destructive"}
                          className="flex items-center gap-1 w-fit"
                        >
                          {run.success ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : (
                            <XCircle className="h-3 w-3" />
                          )}
                          {run.success ? "Success" : "Failed"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {run.anomaly_detected ? (
                          <Badge variant="outline" className="bg-yellow-50">
                            Yes
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground">No</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {run.speed_adjusted ? (
                          <Badge variant="outline" className="bg-blue-50">
                            Yes
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground">No</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          {Object.keys(run.agent_states).map((agent) => (
                            <Badge key={agent} variant="secondary" className="text-xs">
                              {agent}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => viewRunDetails(run)}
                        >
                          View Details
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* View Run Details Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>Orchestrator Run Details</DialogTitle>
            <DialogDescription>
              Run ID: {selectedRun?.run_id}
            </DialogDescription>
          </DialogHeader>
          {selectedRun && (
            <Tabs defaultValue="answer" className="w-full">
              <TabsList>
                <TabsTrigger value="answer">Answer</TabsTrigger>
                <TabsTrigger value="agents">Agent States</TabsTrigger>
                <TabsTrigger value="events">Events</TabsTrigger>
              </TabsList>
              <TabsContent value="answer" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Final Answer</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="prose prose-sm max-w-none">
                      {selectedRun.answer || selectedRun.error || "No answer available"}
                    </div>
                  </CardContent>
                </Card>
                {selectedRun.anomaly_detected && (
                  <Card className="border-yellow-200 bg-yellow-50">
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <AlertCircle className="h-5 w-5 text-yellow-600" />
                        Anomaly Detected
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm">
                        An anomaly was detected in the telemetry data.{" "}
                        {selectedRun.speed_adjusted && "Speed adjustment was applied."}
                      </p>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>
              <TabsContent value="agents">
                <ScrollArea className="h-[400px]">
                  <div className="space-y-4">
                    {Object.entries(selectedRun.agent_states).map(([name, state]) => (
                      <Card key={name}>
                        <CardHeader>
                          <CardTitle className="text-base flex items-center justify-between">
                            <span className="flex items-center gap-2">
                              <Bot className="h-4 w-4" />
                              {name}
                            </span>
                            <Badge
                              variant={
                                state.status === "completed"
                                  ? "default"
                                  : state.status === "failed"
                                  ? "destructive"
                                  : "secondary"
                              }
                            >
                              {state.status}
                            </Badge>
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          {state.output && (
                            <div className="text-sm whitespace-pre-wrap">{state.output}</div>
                          )}
                          {state.error && (
                            <div className="text-sm text-red-600">{state.error}</div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </ScrollArea>
              </TabsContent>
              <TabsContent value="events">
                <ScrollArea className="h-[400px]">
                  <div className="space-y-2">
                    {selectedRun.events.map((event, idx) => (
                      <Card key={idx} className="p-3">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <Badge variant="outline">{event.agent}</Badge>
                              <Badge variant="secondary">{event.type}</Badge>
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {new Date(event.timestamp).toLocaleString()}
                            </div>
                            {event.data && Object.keys(event.data).length > 0 && (
                              <pre className="text-xs mt-2 bg-muted p-2 rounded overflow-x-auto">
                                {JSON.stringify(event.data, null, 2)}
                              </pre>
                            )}
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </ScrollArea>
              </TabsContent>
            </Tabs>
          )}
          <DialogFooter>
            <DialogClose asChild>
              <Button>Close</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
