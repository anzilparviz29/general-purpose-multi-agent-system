"use client"

import React, { useState, useEffect } from "react"
import { BarChart3, TrendingUp, Activity, AlertCircle, Zap, Bot, Database, Target, Filter } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, XAxis, YAxis, ResponsiveContainer } from "recharts"
import {
  ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"

// Performance data over time - date-based structure for filtering
const generatePerformanceData = () => {
  const data = []
  const today = new Date()
  
  for (let i = 89; i >= 0; i--) {
    const date = new Date(today)
    date.setDate(date.getDate() - i)
    data.push({
      date: date.toISOString().split('T')[0],
      desktop: Math.floor(Math.random() * 400) + 100,
      mobile: Math.floor(Math.random() * 350) + 80,
    })
  }
  return data
}

const initialPerformanceData = generatePerformanceData()

// Predictions accuracy data - initial state
const initialPredictionsData = [
  { month: "Jan", predictions: 187, accurate: 175, prevented: 35 },
  { month: "Feb", predictions: 203, accurate: 192, prevented: 41 },
  { month: "Mar", predictions: 198, accurate: 186, prevented: 38 },
  { month: "Apr", predictions: 215, accurate: 204, prevented: 44 },
  { month: "May", predictions: 221, accurate: 209, prevented: 47 },
  { month: "Jun", predictions: 229, accurate: 217, prevented: 52 },
]

// Anomaly detection data - initial state
const initialAnomalyData = [
  { day: "Mon", detected: 24, false: 2, critical: 5 },
  { day: "Tue", detected: 18, false: 1, critical: 3 },
  { day: "Wed", detected: 31, false: 3, critical: 7 },
  { day: "Thu", detected: 22, false: 2, critical: 4 },
  { day: "Fri", detected: 27, false: 1, critical: 6 },
  { day: "Sat", detected: 15, false: 1, critical: 2 },
  { day: "Sun", detected: 12, false: 0, critical: 1 },
]

// Chart configurations with vibrant colors
const performanceChartConfig = {
  desktop: {
    label: "Desktop",
    color: "hsl(217, 91%, 60%)",
  },
  mobile: {
    label: "Mobile",
    color: "hsl(142, 76%, 36%)",
  },
} satisfies ChartConfig

const predictionsChartConfig = {
  predictions: { label: "Total Predictions", color: "hsl(217, 91%, 60%)" },
  accurate: { label: "Accurate", color: "hsl(142, 76%, 36%)" },
  prevented: { label: "Failures Prevented", color: "hsl(24, 93%, 53%)" },
} satisfies ChartConfig

const anomalyChartConfig = {
  detected: { label: "Detected", color: "hsl(217, 91%, 60%)" },
  false: { label: "False Positives", color: "hsl(47, 89%, 54%)" },
  critical: { label: "Critical", color: "hsl(0, 84%, 60%)" },
} satisfies ChartConfig

export default function AnalyticsPage() {
  const [totalDataPoints, setTotalDataPoints] = useState(2400000)
  const [predictionsMade, setPredictionsMade] = useState(1247)
  const [failuresPrevented, setFailuresPrevented] = useState(47)
  
  // Filter states
  const [timeRange, setTimeRange] = useState("30d")
  const [activeChart, setActiveChart] = useState<keyof typeof performanceChartConfig>("desktop")
  
  // Dynamic chart data
  const [performanceData, setPerformanceData] = useState(initialPerformanceData)
  const [predictionsData, setPredictionsData] = useState(initialPredictionsData)
  const [anomalyData, setAnomalyData] = useState(initialAnomalyData)

  // Fluctuate stats
  useEffect(() => {
    const interval = setInterval(() => {
      setTotalDataPoints(prev => prev + Math.floor(Math.random() * 1000))
      setPredictionsMade(prev => prev + Math.floor(Math.random() * 5))
      setFailuresPrevented(prev => Math.max(0, prev + Math.floor(Math.random() * 3) - 1))
    }, 3000)

    return () => clearInterval(interval)
  }, [])

  // Fluctuate chart data for realistic real-time monitoring effect
  useEffect(() => {
    const interval = setInterval(() => {
      setPerformanceData(prevData => {
        return prevData.map(point => {
          // Create smooth, realistic fluctuations
          const volatility = 0.5 + Math.random() * 1.0
          const trend = Math.random() > 0.5 ? 1 : -1
          const spike = Math.random() > 0.97 ? 20 : 0 // Occasional spikes
          
          const desktopChange = (Math.random() * 15 * volatility * trend) + spike
          const mobileChange = (Math.random() * 12 * volatility * trend) + (spike * 0.7)
          
          const newDesktop = Math.max(80, Math.min(500, point.desktop + desktopChange))
          const newMobile = Math.max(60, Math.min(450, point.mobile + mobileChange))
          
          return {
            ...point,
            desktop: Math.round(newDesktop),
            mobile: Math.round(newMobile),
          }
        })
      })
    }, 2500) // Update every 2.5 seconds

    return () => clearInterval(interval)
  }, [])

  // Fluctuate predictions chart data
  useEffect(() => {
    const interval = setInterval(() => {
      setPredictionsData(prevData => {
        return prevData.map(point => {
          const volatility = 0.6 + Math.random() * 0.8
          const trend = Math.random() > 0.5 ? 1 : -1
          
          const predictionsChange = Math.random() * 8 * volatility * trend
          const accurateChange = Math.random() * 7 * volatility * trend
          const preventedChange = Math.random() * 3 * volatility * trend
          
          const newPredictions = Math.max(150, Math.min(250, point.predictions + predictionsChange))
          const newAccurate = Math.max(140, Math.min(Math.round(newPredictions * 0.95), point.accurate + accurateChange))
          const newPrevented = Math.max(25, Math.min(60, point.prevented + preventedChange))
          
          return {
            ...point,
            predictions: Math.round(newPredictions),
            accurate: Math.round(newAccurate),
            prevented: Math.round(newPrevented),
          }
        })
      })
    }, 3000) // Update every 3 seconds

    return () => clearInterval(interval)
  }, [])

  // Fluctuate anomaly detection chart data
  useEffect(() => {
    const interval = setInterval(() => {
      setAnomalyData(prevData => {
        return prevData.map(point => {
          const volatility = 0.7 + Math.random() * 0.6
          const trend = Math.random() > 0.5 ? 1 : -1
          const criticalSpike = Math.random() > 0.95 ? 3 : 0 // Rare critical spikes
          
          const detectedChange = Math.random() * 5 * volatility * trend
          const falseChange = Math.random() * 1 * volatility * trend
          const criticalChange = (Math.random() * 2 * volatility * trend) + criticalSpike
          
          const newDetected = Math.max(10, Math.min(40, point.detected + detectedChange))
          const newFalse = Math.max(0, Math.min(5, point.false + falseChange))
          const newCritical = Math.max(1, Math.min(10, point.critical + criticalChange))
          
          return {
            ...point,
            detected: Math.round(newDetected),
            false: Math.round(newFalse),
            critical: Math.round(newCritical),
          }
        })
      })
    }, 2800) // Update every 2.8 seconds

    return () => clearInterval(interval)
  }, [])

  // Filter data based on time range
  const filteredData = React.useMemo(() => {
    const daysMap = { "7d": 7, "30d": 30, "90d": 90 }
    const days = daysMap[timeRange as keyof typeof daysMap]
    return performanceData.slice(-days)
  }, [timeRange])

  // Calculate totals for metrics
  const total = React.useMemo(
    () => ({
      desktop: filteredData.reduce((acc, curr) => acc + curr.desktop, 0),
      mobile: filteredData.reduce((acc, curr) => acc + curr.mobile, 0),
    }),
    [filteredData]
  )

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Analytics Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Advanced analytics and insights for predictive maintenance
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="border-l-4 border-l-blue-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Data Points</CardTitle>
            <Database className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold transition-all duration-500">
              {(totalDataPoints / 1000000).toFixed(1)}M
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              <span className="text-green-600 font-medium">+12.3%</span> from last month
            </p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-purple-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">AI Predictions</CardTitle>
            <Bot className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold transition-all duration-500">
              {predictionsMade.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              <span className="text-green-600 font-medium">94.2%</span> accuracy rate
            </p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-green-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Failures Prevented</CardTitle>
            <Target className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold transition-all duration-500">
              {failuresPrevented}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              <span className="text-green-600 font-medium">$2.3M</span> cost savings
            </p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-orange-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Model Performance</CardTitle>
            <Zap className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">6.2%</div>
            <p className="text-xs text-muted-foreground mt-1">
              False positive rate <span className="text-green-600 font-medium">↓ 1.8%</span>
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Section */}
      <Tabs defaultValue="performance" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="performance">Performance Trends</TabsTrigger>
          <TabsTrigger value="predictions">Prediction Accuracy</TabsTrigger>
          <TabsTrigger value="anomalies">Anomaly Detection</TabsTrigger>
        </TabsList>

        {/* Performance Trends Tab */}
        <TabsContent value="performance" className="space-y-4">
          <Card className="py-0">
            <CardHeader className="flex flex-col items-stretch border-b !p-0 sm:flex-row">
              <div className="flex flex-1 flex-col justify-center gap-1 px-6 py-5 sm:py-6">
                <CardTitle>Equipment Performance Metrics</CardTitle>
                <CardDescription>
                  Real-time monitoring of system performance and utilization trends
                </CardDescription>
                <div className="flex gap-2 pt-3">
                  <Button
                    variant={timeRange === "7d" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setTimeRange("7d")}
                  >
                    7 days
                  </Button>
                  <Button
                    variant={timeRange === "30d" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setTimeRange("30d")}
                  >
                    30 days
                  </Button>
                  <Button
                    variant={timeRange === "90d" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setTimeRange("90d")}
                  >
                    90 days
                  </Button>
                </div>
              </div>
              <div className="flex">
                {["desktop", "mobile"].map((key) => {
                  const chart = key as keyof typeof performanceChartConfig
                  return (
                    <button
                      key={chart}
                      data-active={activeChart === chart}
                      className="data-[active=true]:bg-muted/50 relative z-30 flex flex-1 flex-col justify-center gap-1 border-t px-6 py-4 text-left even:border-l sm:border-l sm:border-t-0 sm:px-8 sm:py-6"
                      onClick={() => setActiveChart(chart)}
                    >
                      <span className="text-xs text-muted-foreground">
                        {performanceChartConfig[chart].label}
                      </span>
                      <span className="text-lg font-bold leading-none sm:text-3xl">
                        {total[key as keyof typeof total].toLocaleString()}
                      </span>
                    </button>
                  )
                })}
              </div>
            </CardHeader>
            <CardContent className="px-2 pt-4 sm:px-6 sm:pt-6">
              <ChartContainer
                config={performanceChartConfig}
                className="aspect-auto h-[250px] w-full"
              >
                <AreaChart
                  accessibilityLayer
                  data={filteredData}
                  margin={{
                    left: 12,
                    right: 12,
                  }}
                >
                  <defs>
                    <linearGradient id="fillDesktop" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="5%"
                        stopColor="var(--color-desktop)"
                        stopOpacity={0.8}
                      />
                      <stop
                        offset="95%"
                        stopColor="var(--color-desktop)"
                        stopOpacity={0.1}
                      />
                    </linearGradient>
                    <linearGradient id="fillMobile" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="5%"
                        stopColor="var(--color-mobile)"
                        stopOpacity={0.8}
                      />
                      <stop
                        offset="95%"
                        stopColor="var(--color-mobile)"
                        stopOpacity={0.1}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} />
                  <XAxis
                    dataKey="date"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    minTickGap={32}
                    tickFormatter={(value) => {
                      const date = new Date(value)
                      return date.toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })
                    }}
                  />
                  <ChartTooltip
                    cursor={false}
                    content={
                      <ChartTooltipContent
                        labelFormatter={(value) => {
                          return new Date(value).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })
                        }}
                        indicator="dot"
                      />
                    }
                  />
                  <Area
                    dataKey="mobile"
                    type="natural"
                    fill="url(#fillMobile)"
                    fillOpacity={0.4}
                    stroke="var(--color-mobile)"
                    strokeWidth={2}
                    stackId="a"
                  />
                  <Area
                    dataKey="desktop"
                    type="natural"
                    fill="url(#fillDesktop)"
                    fillOpacity={0.4}
                    stroke="var(--color-desktop)"
                    strokeWidth={2}
                    stackId="a"
                  />
                </AreaChart>
              </ChartContainer>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Prediction Accuracy Tab */}
        <TabsContent value="predictions" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Prediction Model Performance</CardTitle>
              <CardDescription>
                Monthly predictions, accuracy rate, and prevented failures
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer config={predictionsChartConfig} className="h-[350px] w-full">
                <BarChart accessibilityLayer data={predictionsData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-muted" />
                  <XAxis
                    dataKey="month"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    className="text-muted-foreground"
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    className="text-muted-foreground"
                  />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <ChartLegend content={<ChartLegendContent />} />
                  <Bar dataKey="predictions" fill="var(--color-predictions)" radius={[8, 8, 0, 0]} />
                  <Bar dataKey="accurate" fill="var(--color-accurate)" radius={[8, 8, 0, 0]} />
                  <Bar dataKey="prevented" fill="var(--color-prevented)" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Anomaly Detection Tab */}
        <TabsContent value="anomalies" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Anomaly Detection Statistics</CardTitle>
              <CardDescription>
                Weekly anomaly detection, false positives, and critical alerts
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer config={anomalyChartConfig} className="h-[350px] w-full">
                <LineChart accessibilityLayer data={anomalyData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-muted" />
                  <XAxis
                    dataKey="day"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    className="text-muted-foreground"
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    className="text-muted-foreground"
                  />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <ChartLegend content={<ChartLegendContent />} />
                  <Line
                    type="monotone"
                    dataKey="detected"
                    stroke="var(--color-detected)"
                    strokeWidth={3}
                    dot={{ r: 5, fill: "var(--color-detected)" }}
                    activeDot={{ r: 7 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="false"
                    stroke="var(--color-false)"
                    strokeWidth={3}
                    dot={{ r: 5, fill: "var(--color-false)" }}
                    activeDot={{ r: 7 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="critical"
                    stroke="var(--color-critical)"
                    strokeWidth={3}
                    dot={{ r: 5, fill: "var(--color-critical)" }}
                    activeDot={{ r: 7 }}
                  />
                </LineChart>
              </ChartContainer>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Additional Insights */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-green-600" />
              Key Insights
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-3 border-l-2 border-blue-500 pl-3">
              <div className="flex-1">
                <p className="font-medium">Performance Improvement</p>
                <p className="text-sm text-muted-foreground">
                  OEE increased by 11% over the last 6 months, reaching world-class levels
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 border-l-2 border-green-500 pl-3">
              <div className="flex-1">
                <p className="font-medium">Prediction Accuracy</p>
                <p className="text-sm text-muted-foreground">
                  AI model achieved 94.2% accuracy with only 6.2% false positive rate
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 border-l-2 border-purple-500 pl-3">
              <div className="flex-1">
                <p className="font-medium">Cost Savings</p>
                <p className="text-sm text-muted-foreground">
                  Prevented 47 equipment failures resulting in $2.3M saved in downtime costs
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-orange-600" />
              Recommendations
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-3 border-l-2 border-orange-500 pl-3">
              <div className="flex-1">
                <p className="font-medium">Focus on RA-03</p>
                <p className="text-sm text-muted-foreground">
                  Equipment showing declining performance. Schedule preventive maintenance
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 border-l-2 border-yellow-500 pl-3">
              <div className="flex-1">
                <p className="font-medium">Model Retraining</p>
                <p className="text-sm text-muted-foreground">
                  Consider retraining prediction model with latest 3 months of data
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 border-l-2 border-red-500 pl-3">
              <div className="flex-1">
                <p className="font-medium">Critical Alerts</p>
                <p className="text-sm text-muted-foreground">
                  7 critical anomalies detected this week requiring immediate attention
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
