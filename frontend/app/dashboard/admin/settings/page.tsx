"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Settings, Save, Plus, Trash2, Eye, EyeOff, ArrowLeft } from "lucide-react"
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { toast } from "sonner"

interface Setting {
  id: string
  key: string
  value: any
  category: string
  isSecret: boolean
  description?: string
  createdAt: Date
  updatedAt: Date
}

const categories = [
  "LLM",
  "Telemetry",
  "System",
  "Database",
  "Security",
  "Notification",
]

export default function SettingsPage() {
  const router = useRouter()
  const [settings, setSettings] = useState<Setting[]>([
    {
      id: "1",
      key: "OPENAI_API_KEY",
      value: "sk-***************",
      category: "LLM",
      isSecret: true,
      description: "OpenAI API key for agent LLM calls",
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: "2",
      key: "LLM_MODEL",
      value: "gpt-4",
      category: "LLM",
      isSecret: false,
      description: "Default LLM model for agents",
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: "3",
      key: "TEMPERATURE_THRESHOLD_CRITICAL",
      value: 80,
      category: "Telemetry",
      isSecret: false,
      description: "Critical temperature threshold in Celsius",
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: "4",
      key: "VIBRATION_THRESHOLD_CRITICAL",
      value: 5,
      category: "Telemetry",
      isSecret: false,
      description: "Critical vibration threshold in mm/s",
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ])

  const [filteredSettings, setFilteredSettings] = useState<Setting[]>(settings)
  const [selectedCategory, setSelectedCategory] = useState<string>("All")
  const [searchQuery, setSearchQuery] = useState("")
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [currentSetting, setCurrentSetting] = useState<Setting | null>(null)
  const [showSecrets, setShowSecrets] = useState<{ [key: string]: boolean }>({})
  const [formData, setFormData] = useState({
    key: "",
    value: "",
    category: "System",
    isSecret: false,
    description: "",
  })

  useEffect(() => {
    filterSettings()
  }, [settings, selectedCategory, searchQuery])

  const filterSettings = () => {
    let filtered = settings

    if (selectedCategory !== "All") {
      filtered = filtered.filter((s) => s.category === selectedCategory)
    }

    if (searchQuery) {
      filtered = filtered.filter(
        (s) =>
          s.key.toLowerCase().includes(searchQuery.toLowerCase()) ||
          s.description?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }

    setFilteredSettings(filtered)
  }

  const handleCreate = async () => {
    if (!formData.key) {
      toast.error("Setting key is required")
      return
    }

    const newSetting: Setting = {
      id: Date.now().toString(),
      key: formData.key,
      value: formData.value,
      category: formData.category,
      isSecret: formData.isSecret,
      description: formData.description,
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    setSettings([...settings, newSetting])
    toast.success("Setting created successfully")
    setIsCreateDialogOpen(false)
    setFormData({
      key: "",
      value: "",
      category: "System",
      isSecret: false,
      description: "",
    })
  }

  const handleEdit = async () => {
    if (!currentSetting || !formData.key) {
      toast.error("Invalid setting data")
      return
    }

    const updatedSettings = settings.map((s) =>
      s.id === currentSetting.id
        ? {
            ...s,
            key: formData.key,
            value: formData.value,
            category: formData.category,
            isSecret: formData.isSecret,
            description: formData.description,
            updatedAt: new Date(),
          }
        : s
    )

    setSettings(updatedSettings)
    toast.success("Setting updated successfully")
    setIsEditDialogOpen(false)
    setCurrentSetting(null)
  }

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this setting?")) {
      return
    }

    setSettings(settings.filter((s) => s.id !== id))
    toast.success("Setting deleted successfully")
  }

  const openEditDialog = (setting: Setting) => {
    setCurrentSetting(setting)
    setFormData({
      key: setting.key,
      value: setting.value,
      category: setting.category,
      isSecret: setting.isSecret,
      description: setting.description || "",
    })
    setIsEditDialogOpen(true)
  }

  const toggleSecretVisibility = (id: string) => {
    setShowSecrets({ ...showSecrets, [id]: !showSecrets[id] })
  }

  const maskSecret = (value: any): string => {
    if (typeof value === "string" && value.length > 10) {
      return value.substring(0, 6) + "*".repeat(value.length - 6)
    }
    return "***************"
  }

  const getCategoryColor = (category: string): string => {
    const colors: { [key: string]: string } = {
      LLM: "bg-purple-100 text-purple-700",
      Telemetry: "bg-blue-100 text-blue-700",
      System: "bg-gray-100 text-gray-700",
      Database: "bg-green-100 text-green-700",
      Security: "bg-red-100 text-red-700",
      Notification: "bg-yellow-100 text-yellow-700",
    }
    return colors[category] || "bg-gray-100 text-gray-700"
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
            <h1 className="text-3xl font-bold tracking-tight">System Settings</h1>
            <p className="text-muted-foreground mt-1">
              Manage configuration and environment variables
            </p>
          </div>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add Setting
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create New Setting</DialogTitle>
              <DialogDescription>
                Add a new configuration setting to the system
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="key">Key *</Label>
                <Input
                  id="key"
                  value={formData.key}
                  onChange={(e) => setFormData({ ...formData, key: e.target.value })}
                  placeholder="e.g., OPENAI_API_KEY"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="value">Value *</Label>
                <Textarea
                  id="value"
                  value={formData.value}
                  onChange={(e) => setFormData({ ...formData, value: e.target.value })}
                  placeholder="Setting value"
                  rows={3}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="category">Category</Label>
                  <Select
                    value={formData.category}
                    onValueChange={(value) =>
                      setFormData({ ...formData, category: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {cat}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center space-x-2 mt-8">
                  <Switch
                    id="isSecret"
                    checked={formData.isSecret}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, isSecret: checked })
                    }
                  />
                  <Label htmlFor="isSecret">Mark as Secret</Label>
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="description">Description</Label>
                <Input
                  id="description"
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  placeholder="Optional description"
                />
              </div>
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">Cancel</Button>
              </DialogClose>
              <Button onClick={handleCreate} disabled={!formData.key}>
                Create Setting
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Settings</CardTitle>
            <Settings className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{settings.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Secret Keys</CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {settings.filter((s) => s.isSecret).length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Categories</CardTitle>
            <Settings className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {new Set(settings.map((s) => s.category)).size}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">LLM Settings</CardTitle>
            <Settings className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {settings.filter((s) => s.category === "LLM").length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Settings Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Configuration Settings</CardTitle>
              <CardDescription>Manage system-wide configuration</CardDescription>
            </div>
            <div className="flex gap-2">
              <Input
                placeholder="Search settings..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-64"
              />
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All Categories</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Key</TableHead>
                  <TableHead>Value</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Updated</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSettings.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      No settings found. Click "Add Setting" to create one.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredSettings.map((setting) => (
                    <TableRow key={setting.id}>
                      <TableCell className="font-medium font-mono text-sm">
                        {setting.key}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {setting.isSecret && !showSecrets[setting.id] ? (
                            <span className="text-muted-foreground">
                              {maskSecret(setting.value)}
                            </span>
                          ) : (
                            <span className="font-mono text-sm">
                              {typeof setting.value === "object"
                                ? JSON.stringify(setting.value)
                                : setting.value.toString()}
                            </span>
                          )}
                          {setting.isSecret && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => toggleSecretVisibility(setting.id)}
                            >
                              {showSecrets[setting.id] ? (
                                <EyeOff className="h-3 w-3" />
                              ) : (
                                <Eye className="h-3 w-3" />
                              )}
                            </Button>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={getCategoryColor(setting.category)}>
                          {setting.category}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-xs truncate">
                        {setting.description || "-"}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {new Date(setting.updatedAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditDialog(setting)}
                          >
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(setting.id)}
                          >
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Setting</DialogTitle>
            <DialogDescription>Update configuration setting</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="edit-key">Key *</Label>
              <Input
                id="edit-key"
                value={formData.key}
                onChange={(e) => setFormData({ ...formData, key: e.target.value })}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-value">Value *</Label>
              <Textarea
                id="edit-value"
                value={formData.value}
                onChange={(e) => setFormData({ ...formData, value: e.target.value })}
                rows={3}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-category">Category</Label>
                <Select
                  value={formData.category}
                  onValueChange={(value) => setFormData({ ...formData, category: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center space-x-2 mt-8">
                <Switch
                  id="edit-isSecret"
                  checked={formData.isSecret}
                  onCheckedChange={(checked) =>
                    setFormData({ ...formData, isSecret: checked })
                  }
                />
                <Label htmlFor="edit-isSecret">Mark as Secret</Label>
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-description">Description</Label>
              <Input
                id="edit-description"
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
              />
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button onClick={handleEdit}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
