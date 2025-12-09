"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { toast } from "sonner"
import { Settings, Save, RefreshCw } from "lucide-react"

export default function SettingsPage() {
  const handleSave = () => {
    toast.success("Settings saved successfully")
  }

  return (
    <div className="space-y-6">
      {/* General Settings */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            <CardTitle>General Settings</CardTitle>
          </div>
          <CardDescription>
            Configure general application settings and preferences
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="system-name">System Name</Label>
              <Input
                id="system-name"
                defaultValue="Multi-Agent Manufacturing System"
                placeholder="Enter system name"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="environment">Environment</Label>
              <Select defaultValue="production">
                <SelectTrigger id="environment">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="development">Development</SelectItem>
                  <SelectItem value="staging">Staging</SelectItem>
                  <SelectItem value="production">Production</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="timezone">Timezone</Label>
              <Select defaultValue="utc">
                <SelectTrigger id="timezone">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="utc">UTC</SelectItem>
                  <SelectItem value="america/new_york">America/New York</SelectItem>
                  <SelectItem value="europe/london">Europe/London</SelectItem>
                  <SelectItem value="asia/tokyo">Asia/Tokyo</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Separator />

          <div className="space-y-4">
            <h3 className="text-sm font-medium">System Features</h3>
            
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="ai-control">AI Control System</Label>
                <p className="text-sm text-muted-foreground">
                  Enable autonomous AI-driven speed adjustments
                </p>
              </div>
              <Switch id="ai-control" defaultChecked />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="telemetry">Real-time Telemetry</Label>
                <p className="text-sm text-muted-foreground">
                  Collect and process telemetry data in real-time
                </p>
              </div>
              <Switch id="telemetry" defaultChecked />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="anomaly-detection">Anomaly Detection</Label>
                <p className="text-sm text-muted-foreground">
                  Automatically detect and alert on anomalies
                </p>
              </div>
              <Switch id="anomaly-detection" defaultChecked />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="maintenance-automation">Automated Maintenance</Label>
                <p className="text-sm text-muted-foreground">
                  Automatically schedule maintenance based on usage
                </p>
              </div>
              <Switch id="maintenance-automation" />
            </div>
          </div>

          <Separator />

          <div className="flex justify-end gap-2">
            <Button variant="outline">
              <RefreshCw className="mr-2 h-4 w-4" />
              Reset
            </Button>
            <Button onClick={handleSave}>
              <Save className="mr-2 h-4 w-4" />
              Save Changes
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* System Status */}
      <Card>
        <CardHeader>
          <CardTitle>System Status</CardTitle>
          <CardDescription>Current system information and status</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Version</p>
              <p className="text-lg font-medium">2.0.0</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Status</p>
              <Badge className="bg-green-500">Active</Badge>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Backend API</p>
              <Badge variant="outline">http://localhost:3001</Badge>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Orchestrator</p>
              <Badge variant="outline">http://localhost:8009</Badge>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Database</p>
              <Badge className="bg-green-500">Connected</Badge>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">ServiceNow Integration</p>
              <Badge className="bg-green-500">Connected</Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
