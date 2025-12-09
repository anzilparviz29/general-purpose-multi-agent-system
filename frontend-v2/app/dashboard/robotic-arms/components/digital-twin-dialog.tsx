"use client"

import { useState, useRef, Suspense } from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import { OrbitControls, PerspectiveCamera, Environment } from "@react-three/drei"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Box, Activity, Thermometer, Zap } from "lucide-react"
import * as THREE from "three"

interface DigitalTwinDialogProps {
  roboticArm: {
    name: string
    status: string
    temperature?: number
    efficiency?: number
    powerConsumption: number
  }
}

// Robotic Arm 3D Model Component
function RoboticArmModel({ status }: { status: string }) {
  const baseRef = useRef<THREE.Group>(null)
  const arm1Ref = useRef<THREE.Mesh>(null)
  const arm2Ref = useRef<THREE.Mesh>(null)
  const arm3Ref = useRef<THREE.Mesh>(null)

  // Animate the robotic arm based on status
  useFrame((state) => {
    const time = state.clock.getElapsedTime()
    
    if (status === "OPERATIONAL" || status === "RUNNING") {
      // Smooth rotation animation
      if (baseRef.current) {
        baseRef.current.rotation.y = Math.sin(time * 0.5) * 0.3
      }
      if (arm1Ref.current) {
        arm1Ref.current.rotation.z = Math.sin(time * 0.7) * 0.2 + 0.3
      }
      if (arm2Ref.current) {
        arm2Ref.current.rotation.z = Math.sin(time * 0.6) * 0.15 - 0.2
      }
      if (arm3Ref.current) {
        arm3Ref.current.rotation.z = Math.sin(time * 0.8) * 0.1
      }
    } else if (status === "MAINTENANCE" || status === "ERROR") {
      // Idle position
      if (arm1Ref.current) {
        arm1Ref.current.rotation.z = 0.5
      }
      if (arm2Ref.current) {
        arm2Ref.current.rotation.z = -0.3
      }
    }
  })

  const getStatusColor = () => {
    switch (status) {
      case "OPERATIONAL":
      case "RUNNING":
        return "#22c55e" // green
      case "MAINTENANCE":
        return "#eab308" // yellow
      case "ERROR":
        return "#ef4444" // red
      case "OFFLINE":
        return "#6b7280" // gray
      default:
        return "#3b82f6" // blue
    }
  }

  const statusColor = getStatusColor()

  return (
    <group ref={baseRef} position={[0, -1, 0]}>
      {/* Base Platform */}
      <mesh position={[0, 0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1, 1.2, 0.3, 32]} />
        <meshStandardMaterial color="#2a2a2a" metalness={0.8} roughness={0.2} />
      </mesh>

      {/* Base Joint */}
      <mesh position={[0, 0.3, 0]} castShadow>
        <sphereGeometry args={[0.3, 32, 32]} />
        <meshStandardMaterial color={statusColor} emissive={statusColor} emissiveIntensity={0.3} />
      </mesh>

      {/* Arm Segment 1 */}
      <mesh ref={arm1Ref} position={[0, 0.8, 0]} rotation={[0, 0, 0.3]} castShadow>
        <boxGeometry args={[0.2, 1.5, 0.2]} />
        <meshStandardMaterial color="#4a5568" metalness={0.6} roughness={0.3} />
      </mesh>

      {/* Joint 1 */}
      <mesh position={[0, 1.5, 0]} castShadow>
        <sphereGeometry args={[0.2, 32, 32]} />
        <meshStandardMaterial color={statusColor} emissive={statusColor} emissiveIntensity={0.2} />
      </mesh>

      {/* Arm Segment 2 */}
      <mesh ref={arm2Ref} position={[0, 2, 0]} rotation={[0, 0, -0.2]} castShadow>
        <boxGeometry args={[0.18, 1.2, 0.18]} />
        <meshStandardMaterial color="#5a6c7d" metalness={0.6} roughness={0.3} />
      </mesh>

      {/* Joint 2 */}
      <mesh position={[0, 2.6, 0]} castShadow>
        <sphereGeometry args={[0.15, 32, 32]} />
        <meshStandardMaterial color={statusColor} emissive={statusColor} emissiveIntensity={0.2} />
      </mesh>

      {/* Arm Segment 3 (End Effector) */}
      <mesh ref={arm3Ref} position={[0, 2.9, 0]} rotation={[0, 0, 0]} castShadow>
        <boxGeometry args={[0.15, 0.6, 0.15]} />
        <meshStandardMaterial color="#6b7c8d" metalness={0.7} roughness={0.2} />
      </mesh>

      {/* Gripper */}
      <group position={[0, 3.3, 0]}>
        <mesh position={[-0.1, 0, 0]} castShadow>
          <boxGeometry args={[0.05, 0.3, 0.1]} />
          <meshStandardMaterial color="#8b9aab" metalness={0.8} roughness={0.2} />
        </mesh>
        <mesh position={[0.1, 0, 0]} castShadow>
          <boxGeometry args={[0.05, 0.3, 0.1]} />
          <meshStandardMaterial color="#8b9aab" metalness={0.8} roughness={0.2} />
        </mesh>
      </group>
    </group>
  )
}

// Loading fallback component
function LoadingFallback() {
  return (
    <mesh>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="#888888" wireframe />
    </mesh>
  )
}

export function DigitalTwinDialog({ roboticArm }: DigitalTwinDialogProps) {
  const [isOpen, setIsOpen] = useState(false)

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case "OPERATIONAL":
      case "RUNNING":
        return "outline"
      case "MAINTENANCE":
        return "secondary"
      case "ERROR":
        return "destructive"
      default:
        return "outline"
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button size="lg" className="gap-2 rounded" variant="default">
          <Box className="h-4 w-4" />
          Enable Digital Twin
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-5xl h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Box className="h-5 w-5" />
            Digital Twin - {roboticArm.name}
          </DialogTitle>
          <DialogDescription>
            Real-time 3D visualization and monitoring of your robotic arm
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-3 gap-4 h-full">
          {/* 3D Visualization */}
          <div className="col-span-2 rounded-lg border bg-black/5 dark:bg-black/20 overflow-hidden">
            <Canvas shadows dpr={[1, 2]} camera={{ position: [4, 3, 4], fov: 50 }}>
              <PerspectiveCamera makeDefault position={[4, 3, 4]} />
              <OrbitControls 
                enablePan={true}
                enableZoom={true}
                enableRotate={true}
                minDistance={3}
                maxDistance={10}
              />
              
              {/* Lighting */}
              <ambientLight intensity={0.5} />
              <directionalLight
                position={[5, 5, 5]}
                intensity={1}
                castShadow
                shadow-mapSize-width={2048}
                shadow-mapSize-height={2048}
              />
              <spotLight
                position={[-5, 5, 2]}
                angle={0.3}
                penumbra={1}
                intensity={0.5}
                castShadow
              />

              {/* Environment */}
              <Environment preset="warehouse" />

              {/* Ground Plane */}
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.3, 0]} receiveShadow>
                <planeGeometry args={[10, 10]} />
                <meshStandardMaterial color="#1a1a1a" metalness={0.1} roughness={0.8} />
              </mesh>

              {/* Grid Helper */}
              <gridHelper args={[10, 10, "#444444", "#222222"]} position={[0, -1.29, 0]} />

              {/* Robotic Arm Model */}
              <Suspense fallback={<LoadingFallback />}>
                <RoboticArmModel status={roboticArm.status} />
              </Suspense>
            </Canvas>
          </div>

          {/* Real-time Metrics Panel */}
          <div className="flex flex-col gap-4 overflow-y-auto">
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Status</span>
                    <Badge variant={getStatusBadgeVariant(roboticArm.status)}>
                      {roboticArm.status}
                    </Badge>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Thermometer className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">Temperature</span>
                      </div>
                      <span className="text-sm font-bold">{roboticArm.temperature || 57}°C</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Activity className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">Efficiency</span>
                      </div>
                      <span className="text-sm font-bold">{roboticArm.efficiency || 96}%</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Zap className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">Power</span>
                      </div>
                      <span className="text-sm font-bold">{roboticArm.powerConsumption} kW</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold">Controls</h4>
                  <p className="text-xs text-muted-foreground">
                    • Rotate: Left mouse drag<br />
                    • Pan: Right mouse drag<br />
                    • Zoom: Mouse wheel
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-muted/50">
              <CardContent className="pt-6">
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold">Live Updates</h4>
                  <p className="text-xs text-muted-foreground">
                    The digital twin automatically reflects real-time changes in your robotic arm's status and performance.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
