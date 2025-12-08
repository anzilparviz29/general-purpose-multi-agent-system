"use client";

import { useState, useEffect } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { telemetryService } from "@/lib/api/telemetry.service";
import { TelemetryData } from "@/lib/types/telemetry";
import { Activity, Thermometer, Radio } from "lucide-react";

interface TelemetryTableProps {
  servoMotorId: string;
  limit?: number;
}

export function TelemetryTable({
  servoMotorId,
  limit = 50,
}: TelemetryTableProps) {
  const [telemetryData, setTelemetryData] = useState<TelemetryData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTelemetryData = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await telemetryService.getByServoMotor(
        servoMotorId,
        limit
      );
      setTelemetryData(response.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load telemetry data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Initial fetch
    fetchTelemetryData();

    // Set up auto-refresh every 30 seconds
    const intervalId = setInterval(() => {
      fetchTelemetryData();
    }, 30000);

    // Cleanup interval on unmount
    return () => clearInterval(intervalId);
  }, [servoMotorId, limit]);

  const formatTimestamp = (timestamp: Date | string) => {
    const date = new Date(timestamp);
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).format(date);
  };

  const getVibrationStatus = (vibration: number) => {
    if (vibration < 5) return { label: "Normal", variant: "default" as const };
    if (vibration < 10) return { label: "Warning", variant: "secondary" as const };
    return { label: "Critical", variant: "destructive" as const };
  };

  const getTemperatureStatus = (temperature: number) => {
    if (temperature < 70) return { label: "Normal", variant: "default" as const };
    if (temperature < 85) return { label: "High", variant: "secondary" as const };
    return { label: "Critical", variant: "destructive" as const };
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Telemetry Data
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <p className="text-muted-foreground">Loading telemetry data...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Telemetry Data
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-8 gap-4">
            <p className="text-destructive">{error}</p>
            <Button onClick={fetchTelemetryData} variant="outline">
              Retry
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (telemetryData.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Telemetry Data
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <p className="text-muted-foreground">No telemetry data available</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div className="flex items-center gap-3">
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Telemetry Data
          </CardTitle>
          <Badge variant="outline" className="gap-1.5">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
            </span>
            Live
          </Badge>
        </div>
        <Button onClick={fetchTelemetryData} variant="outline" size="sm">
          Refresh
        </Button>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Timestamp</TableHead>
                <TableHead className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Activity className="h-4 w-4" />
                    Speed (RPM)
                  </div>
                </TableHead>
                <TableHead className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Radio className="h-4 w-4" />
                    Vibration (mm/s)
                  </div>
                </TableHead>
                <TableHead className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Thermometer className="h-4 w-4" />
                    Temperature (°C)
                  </div>
                </TableHead>
                <TableHead className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    Current (A)
                  </div>
                </TableHead>
                <TableHead className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    Voltage (V)
                  </div>
                </TableHead>
                <TableHead className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    Power (W)
                  </div>
                </TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {telemetryData.map((data) => {
                const vibrationStatus = getVibrationStatus(data.vibration);
                const temperatureStatus = getTemperatureStatus(data.temperature);

                return (
                  <TableRow key={data.id}>
                    <TableCell className="font-mono text-sm">
                      {formatTimestamp(data.timestamp)}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {data.speed.toFixed(1)}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {data.vibration.toFixed(2)}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {data.temperature.toFixed(1)}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {data.current.toFixed(2)}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {data.voltage.toFixed(1)}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {data.power.toFixed(1)}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Badge variant={vibrationStatus.variant} className="text-xs">
                          {vibrationStatus.label}
                        </Badge>
                        {temperatureStatus.label !== "Normal" && (
                          <Badge variant={temperatureStatus.variant} className="text-xs">
                            {temperatureStatus.label}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
        <div className="mt-4 text-sm text-muted-foreground text-center">
          Showing {telemetryData.length} most recent readings
        </div>
      </CardContent>
    </Card>
  );
}
