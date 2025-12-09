"use client"

import { useState, useEffect } from "react"
import { Plus, Send, AlertCircle, CheckCircle2, Clock, XCircle, ArrowLeft, Loader2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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
import { toast } from "sonner"
import { serviceNowService } from "@/lib/api/servicenow.service"

const priorityOptions = [
  { value: "1", label: "1 - Critical", color: "bg-red-500" },
  { value: "2", label: "2 - High", color: "bg-orange-500" },
  { value: "3", label: "3 - Moderate", color: "bg-yellow-500" },
  { value: "4", label: "4 - Low", color: "bg-blue-500" },
  { value: "5", label: "5 - Planning", color: "bg-gray-500" },
]

const categoryOptions = [
  "Hardware",
  "Software",
  "Network",
  "Database",
  "Inquiry / Help",
  "Service Request",
]

interface IncidentHistory {
  id: string
  number: string
  short_description: string
  priority: string
  category: string
  state: string
  created_at: Date
  sys_id?: string
}

export default function ServiceNowInjectorPage() {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [incidentHistory, setIncidentHistory] = useState<IncidentHistory[]>([])
  
  const [formData, setFormData] = useState({
    short_description: "",
    description: "",
    priority: "3",
    urgency: "3",
    impact: "3",
    category: "Hardware",
    subcategory: "",
    assignment_group: "",
    caller_id: "",
  })

  useEffect(() => {
    // Load incident history from localStorage
    const history = localStorage.getItem("servicenow_incident_history")
    if (history) {
      setIncidentHistory(JSON.parse(history))
    }
  }, [])

  const handleSubmit = async () => {
    if (!formData.short_description || !formData.description) {
      toast.error("Please fill in required fields")
      return
    }

    setIsSubmitting(true)
    try {
      const response = await serviceNowService.createManual(formData)
      
      if (response.success) {
        toast.success(`Incident created successfully: ${response.data.number}`)
        
        // Add to history
        const newIncident: IncidentHistory = {
          id: response.data.sys_id || Date.now().toString(),
          number: response.data.number || "N/A",
          short_description: formData.short_description,
          priority: formData.priority,
          category: formData.category,
          state: "New",
          created_at: new Date(),
          sys_id: response.data.sys_id,
        }
        
        const updatedHistory = [newIncident, ...incidentHistory].slice(0, 20)
        setIncidentHistory(updatedHistory)
        localStorage.setItem("servicenow_incident_history", JSON.stringify(updatedHistory))
        
        // Reset form
        setFormData({
          short_description: "",
          description: "",
          priority: "3",
          urgency: "3",
          impact: "3",
          category: "Hardware",
          subcategory: "",
          assignment_group: "",
          caller_id: "",
        })
        setIsDialogOpen(false)
      } else {
        toast.error(response.error?.message || "Failed to create incident")
      }
    } catch (error: any) {
      console.error("Error creating incident:", error)
      toast.error(error.message || "Failed to create incident")
    } finally {
      setIsSubmitting(false)
    }
  }

  const getPriorityBadge = (priority: string) => {
    const option = priorityOptions.find(p => p.value === priority)
    return (
      <Badge className={option?.color || "bg-gray-500"}>
        {option?.label || priority}
      </Badge>
    )
  }

  const getStateBadge = (state: string) => {
    const stateColors: { [key: string]: string } = {
      "New": "bg-blue-500",
      "In Progress": "bg-yellow-500",
      "Resolved": "bg-green-500",
      "Closed": "bg-gray-500",
    }
    return <Badge className={stateColors[state] || "bg-gray-500"}>{state}</Badge>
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
            <h1 className="text-3xl font-bold tracking-tight">ServiceNow Injector</h1>
            <p className="text-muted-foreground mt-1">
              Create and manage ServiceNow incidents manually
            </p>
          </div>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Create Incident
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create ServiceNow Incident</DialogTitle>
              <DialogDescription>
                Fill in the details to create a new incident in ServiceNow
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="short_description">Short Description *</Label>
                <Input
                  id="short_description"
                  value={formData.short_description}
                  onChange={(e) => setFormData({ ...formData, short_description: e.target.value })}
                  placeholder="Brief summary of the issue"
                  maxLength={160}
                />
                <p className="text-xs text-muted-foreground">
                  {formData.short_description.length}/160 characters
                </p>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="description">Description *</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Detailed description of the issue..."
                  rows={6}
                  className="min-h-[120px]"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="priority">Priority</Label>
                  <Select
                    value={formData.priority}
                    onValueChange={(value) => setFormData({ ...formData, priority: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {priorityOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="urgency">Urgency</Label>
                  <Select
                    value={formData.urgency}
                    onValueChange={(value) => setFormData({ ...formData, urgency: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1 - High</SelectItem>
                      <SelectItem value="2">2 - Medium</SelectItem>
                      <SelectItem value="3">3 - Low</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="impact">Impact</Label>
                  <Select
                    value={formData.impact}
                    onValueChange={(value) => setFormData({ ...formData, impact: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1 - High</SelectItem>
                      <SelectItem value="2">2 - Medium</SelectItem>
                      <SelectItem value="3">3 - Low</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="category">Category</Label>
                  <Select
                    value={formData.category}
                    onValueChange={(value) => setFormData({ ...formData, category: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {categoryOptions.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {cat}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="subcategory">Subcategory</Label>
                  <Input
                    id="subcategory"
                    value={formData.subcategory}
                    onChange={(e) => setFormData({ ...formData, subcategory: e.target.value })}
                    placeholder="Optional"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="assignment_group">Assignment Group</Label>
                  <Input
                    id="assignment_group"
                    value={formData.assignment_group}
                    onChange={(e) => setFormData({ ...formData, assignment_group: e.target.value })}
                    placeholder="e.g., Hardware Support"
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="caller_id">Caller ID</Label>
                  <Input
                    id="caller_id"
                    value={formData.caller_id}
                    onChange={(e) => setFormData({ ...formData, caller_id: e.target.value })}
                    placeholder="User who reported"
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline" disabled={isSubmitting}>Cancel</Button>
              </DialogClose>
              <Button 
                onClick={handleSubmit} 
                disabled={isSubmitting || !formData.short_description || !formData.description}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-4 w-4" />
                    Create Incident
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Info Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Incidents</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{incidentHistory.length}</div>
            <p className="text-xs text-muted-foreground">Created from this interface</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">High Priority</CardTitle>
            <XCircle className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {incidentHistory.filter(i => i.priority === "1" || i.priority === "2").length}
            </div>
            <p className="text-xs text-muted-foreground">Critical & High priority</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Last 24 Hours</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {incidentHistory.filter(i => {
                const createdAt = new Date(i.created_at)
                const now = new Date()
                const diff = now.getTime() - createdAt.getTime()
                return diff < 24 * 60 * 60 * 1000
              }).length}
            </div>
            <p className="text-xs text-muted-foreground">Recent incidents</p>
          </CardContent>
        </Card>
      </div>

      {/* Incident History */}
      <Card>
        <CardHeader>
          <CardTitle>Incident History</CardTitle>
          <CardDescription>
            Recent incidents created from this interface (stored locally)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {incidentHistory.length === 0 ? (
            <div className="text-center py-12">
              <AlertCircle className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-semibold">No incidents created yet</h3>
              <p className="text-muted-foreground mt-2">
                Click "Create Incident" to add a new ServiceNow incident
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {incidentHistory.map((incident) => (
                <Card key={incident.id} className="overflow-hidden">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant="outline">{incident.number}</Badge>
                          {getPriorityBadge(incident.priority)}
                          {getStateBadge(incident.state)}
                          <Badge variant="outline">{incident.category}</Badge>
                        </div>
                        <h4 className="font-medium mb-1">{incident.short_description}</h4>
                        <p className="text-xs text-muted-foreground">
                          Created {new Date(incident.created_at).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        {incident.sys_id && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              toast.info(`Incident SysID: ${incident.sys_id}`)
                            }}
                          >
                            View Details
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Help Section */}
      <Card>
        <CardHeader>
          <CardTitle>ServiceNow Integration</CardTitle>
          <CardDescription>Information about the ServiceNow integration</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h4 className="font-medium mb-2">Priority Levels</h4>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>• <strong>Critical (1):</strong> Business-critical issue requiring immediate attention</li>
              <li>• <strong>High (2):</strong> Significant impact on operations</li>
              <li>• <strong>Moderate (3):</strong> Medium priority, normal response time</li>
              <li>• <strong>Low (4):</strong> Minor issue with minimal impact</li>
              <li>• <strong>Planning (5):</strong> Future work or enhancement</li>
            </ul>
          </div>
          <div>
            <h4 className="font-medium mb-2">Categories</h4>
            <p className="text-sm text-muted-foreground">
              Select the appropriate category for proper routing: Hardware, Software, Network, Database, 
              Inquiry/Help, or Service Request.
            </p>
          </div>
          <div className="rounded-lg bg-blue-50 dark:bg-blue-950 p-4 border border-blue-200 dark:border-blue-800">
            <div className="flex gap-3">
              <AlertCircle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="font-medium text-blue-900 dark:text-blue-100">Integration Status</h4>
                <p className="text-sm text-blue-800 dark:text-blue-200 mt-1">
                  Connected to ServiceNow instance. Incidents are created in real-time and tracked automatically.
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
