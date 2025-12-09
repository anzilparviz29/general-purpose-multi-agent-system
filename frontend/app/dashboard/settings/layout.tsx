"use client"

import { usePathname, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import {
  Settings,
  FileText,
  AlertTriangle,
  Database,
  Users,
  Shield,
  Bell,
  Workflow,
  ArrowLeft,
} from "lucide-react"

const settingsNav = [
  {
    title: "General",
    href: "/dashboard/settings",
    icon: Settings,
    exact: true,
  },
  {
    title: "SOP Management",
    href: "/dashboard/settings/sop",
    icon: FileText,
  },
  {
    title: "ServiceNow Integration",
    href: "/dashboard/settings/servicenow",
    icon: AlertTriangle,
  },
  {
    title: "Database",
    href: "/dashboard/settings/database",
    icon: Database,
  },
  {
    title: "Users & Permissions",
    href: "/dashboard/settings/users",
    icon: Users,
  },
  {
    title: "Security",
    href: "/dashboard/settings/security",
    icon: Shield,
  },
  {
    title: "Notifications",
    href: "/dashboard/settings/notifications",
    icon: Bell,
  },
  {
    title: "Orchestrator",
    href: "/dashboard/settings/orchestrator",
    icon: Workflow,
  },
]

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => router.push("/dashboard")}
          className="h-8 w-8"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
          <p className="text-muted-foreground mt-1">
            Manage your system configuration and preferences
          </p>
        </div>
      </div>

      {/* Settings Navigation */}
      <div className="flex flex-col gap-6 lg:flex-row">
        <aside className="w-full lg:w-64 flex-shrink-0">
          <Card className="p-2">
            <nav className="space-y-1">
              {settingsNav.map((item) => {
                const Icon = item.icon
                const isActive = item.exact
                  ? pathname === item.href
                  : pathname?.startsWith(item.href)

                return (
                  <Button
                    key={item.href}
                    variant={isActive ? "secondary" : "ghost"}
                    className={cn(
                      "w-full justify-start gap-3",
                      isActive && "bg-secondary"
                    )}
                    onClick={() => router.push(item.href)}
                  >
                    <Icon className="h-4 w-4" />
                    {item.title}
                  </Button>
                )
              })}
            </nav>
          </Card>
        </aside>

        {/* Settings Content */}
        <div className="flex-1 min-w-0">{children}</div>
      </div>
    </div>
  )
}
