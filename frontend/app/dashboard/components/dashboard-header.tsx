"use client"

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { ThemeToggle } from "./theme-toggle"
import { PWAInstallButton } from "@/components/pwa-install-button"
import { usePathname } from "next/navigation"

export function DashboardHeader() {
  const pathname = usePathname()

  const getPageTitle = () => {
    if (pathname === "/dashboard") return "Dashboard"
    if (pathname === "/dashboard/robotic-arms") return "Robotic Arms"
    if (pathname === "/dashboard/production-lines") return "Production Lines"
    if (pathname === "/dashboard/performance") return "Performance"
    if (pathname === "/dashboard/maintenance") return "Maintenance"
    if (pathname === "/dashboard/analytics") return "Analytics"
    if (pathname === "/dashboard/alerts") return "Alerts"
    if (pathname === "/dashboard/telemetry") return "Telemetry"
    return "Dashboard"
  }

  return (
    <header className="bg-background/95 supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50 flex h-14 shrink-0 items-center gap-2 border-b backdrop-blur">
      <div className="flex flex-1 items-center gap-2 px-3">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem className="hidden md:block">
              <BreadcrumbLink href="/dashboard">Agent X</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="hidden md:block" />
            <BreadcrumbItem>
              <BreadcrumbPage>{getPageTitle()}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>
      <div className="ml-auto flex items-center gap-2 px-3">
        <PWAInstallButton />
        <ThemeToggle />
      </div>
    </header>
  )
}
