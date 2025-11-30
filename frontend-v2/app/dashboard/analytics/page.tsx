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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { TrendingUp, TrendingDown, Minus } from "lucide-react"

export default function AnalyticsPage() {
  return (
    <>
      <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/dashboard">Dashboard</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Analytics</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>
      <div className="flex flex-1 flex-col gap-4 p-4">
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Page Views
              </CardTitle>
              <TrendingUp className="text-green-500 h-4 w-4" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">45,231</div>
              <p className="text-muted-foreground text-xs">
                +12.5% from last week
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Bounce Rate
              </CardTitle>
              <TrendingDown className="text-red-500 h-4 w-4" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">32.4%</div>
              <p className="text-muted-foreground text-xs">
                -2.1% from last week
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Avg. Session
              </CardTitle>
              <Minus className="text-muted-foreground h-4 w-4" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">4m 35s</div>
              <p className="text-muted-foreground text-xs">
                +0.5s from last week
              </p>
            </CardContent>
          </Card>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Traffic Sources</CardTitle>
              <CardDescription>
                Where your visitors are coming from
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[
                  { source: "Direct", percentage: 35, visitors: "15,897" },
                  { source: "Organic Search", percentage: 28, visitors: "12,734" },
                  { source: "Social Media", percentage: 20, visitors: "9,046" },
                  { source: "Referral", percentage: 12, visitors: "5,428" },
                  { source: "Email", percentage: 5, visitors: "2,126" },
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-4">
                    <div className="flex-1 space-y-1">
                      <p className="text-sm font-medium leading-none">
                        {item.source}
                      </p>
                      <p className="text-muted-foreground text-sm">
                        {item.visitors} visitors
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="bg-muted h-2 w-24 rounded-full overflow-hidden">
                        <div
                          className="bg-primary h-full"
                          style={{ width: `${item.percentage}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium w-12 text-right">
                        {item.percentage}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Top Pages</CardTitle>
              <CardDescription>
                Most visited pages this week
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[
                  { page: "/home", views: "8,234", change: "+12%" },
                  { page: "/products", views: "6,543", change: "+8%" },
                  { page: "/about", views: "4,321", change: "+5%" },
                  { page: "/contact", views: "3,210", change: "+3%" },
                  { page: "/blog", views: "2,876", change: "-2%" },
                ].map((item, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <div className="space-y-1">
                      <p className="text-sm font-medium leading-none">
                        {item.page}
                      </p>
                      <p className="text-muted-foreground text-sm">
                        {item.views} views
                      </p>
                    </div>
                    <span
                      className={`text-sm font-medium ${
                        item.change.startsWith("+")
                          ? "text-green-500"
                          : "text-red-500"
                      }`}
                    >
                      {item.change}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Analytics Chart</CardTitle>
            <CardDescription>
              Detailed analytics visualization
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[400px] w-full flex items-center justify-center text-muted-foreground">
              Chart placeholder - Add recharts or other charting library
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  )
}
