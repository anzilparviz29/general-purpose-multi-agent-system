"use client"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { FileText, Settings, Database, Shield, Activity } from "lucide-react"
import Link from "next/link"

export default function AdminPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Admin Panel</h1>
          <p className="text-muted-foreground mt-1">
            Manage system configuration, knowledge base, and AI settings
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Link href="/dashboard/admin/knowledge">
          <Card className="cursor-pointer hover:border-primary transition-colors">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Knowledge Base
              </CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">SOPs & Docs</div>
              <p className="text-xs text-muted-foreground">
                Manage procedures and documentation
              </p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/dashboard/admin/settings">
          <Card className="cursor-pointer hover:border-primary transition-colors">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Settings
              </CardTitle>
              <Settings className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">System Config</div>
              <p className="text-xs text-muted-foreground">
                Configure environment and AI settings
              </p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/dashboard/admin/orchestrator">
          <Card className="cursor-pointer hover:border-primary transition-colors">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                AI Orchestrator
              </CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">Agent System</div>
              <p className="text-xs text-muted-foreground">
                Monitor and test AI agents
              </p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/dashboard/admin/database">
          <Card className="cursor-pointer hover:border-primary transition-colors">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Database
              </CardTitle>
              <Database className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">Data Management</div>
              <p className="text-xs text-muted-foreground">
                View and manage database records
              </p>
            </CardContent>
          </Card>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Common administrative tasks</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2">
            <Link 
              href="/dashboard/admin/knowledge/new"
              className="flex items-center gap-2 p-3 rounded-lg border hover:bg-accent transition-colors"
            >
              <FileText className="h-4 w-4" />
              <span>Create New SOP Document</span>
            </Link>
            <Link 
              href="/dashboard/admin/orchestrator"
              className="flex items-center gap-2 p-3 rounded-lg border hover:bg-accent transition-colors"
            >
              <Activity className="h-4 w-4" />
              <span>Test AI Agent System</span>
            </Link>
            <Link 
              href="/dashboard/admin/settings"
              className="flex items-center gap-2 p-3 rounded-lg border hover:bg-accent transition-colors"
            >
              <Settings className="h-4 w-4" />
              <span>Configure Environment Variables</span>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
