"use client"

import { useEffect, useState, useRef, Suspense } from "react"
import { useRouter, useParams } from "next/navigation"
import { Canvas, useFrame } from "@react-three/fiber"
import { OrbitControls, PerspectiveCamera, Environment, Grid } from "@react-three/drei"
import { ArrowLeft, Play, Pause, RotateCcw, Settings, Zap, Gauge, RotateCw } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { roboticArmService } from "@/lib/api/robotic-arm.service"
import { RoboticArm, ArmStatus } from "@/lib/types/robotic-arm"
import * as THREE from "three"

interface ServoMotorConfig {
  minAngle: number
  maxAngle: number
  speed: number // degrees per second
  triggerTime: number // seconds
}

interface JointControls {
  base: number
  shoulder: number
  elbow: number
  wristRoll: number
  wristPitch: number
  wristYaw: number
}

interface ServoConfigs {
  base: ServoMotorConfig
  shoulder: ServoMotorConfig
  elbow: ServoMotorConfig
  wristRoll: ServoMotorConfig
  wristPitch: ServoMotorConfig
  wristYaw: ServoMotorConfig
}

interface RoboticArmModelProps {
  status: ArmStatus
  jointAngles: JointControls
  isAnimating: boolean
}

// 3D Robotic Arm Model with Controllable Joints
function RoboticArmModel({ status, jointAngles, isAnimating }: RoboticArmModelProps) {
  const baseRef = useRef<THREE.Group>(null)
  const shoulderRef = useRef<THREE.Group>(null)
  const elbowRef = useRef<THREE.Group>(null)
  const wristRollRef = useRef<THREE.Group>(null)
  const wristPitchRef = useRef<THREE.Group>(null)
  const wristYawRef = useRef<THREE.Group>(null)

  // Apply joint angles from controls (animation is handled by timeline system)
  useFrame(() => {
    // Convert degrees to radians
    const toRad = (deg: number) => (deg * Math.PI) / 180

    // Direct positioning - smooth movement is achieved by the timeline system updating jointAngles
    if (baseRef.current) baseRef.current.rotation.y = toRad(jointAngles.base)
    if (shoulderRef.current) shoulderRef.current.rotation.z = toRad(jointAngles.shoulder)
    if (elbowRef.current) elbowRef.current.rotation.z = toRad(jointAngles.elbow)
    if (wristRollRef.current) wristRollRef.current.rotation.x = toRad(jointAngles.wristRoll)
    if (wristPitchRef.current) wristPitchRef.current.rotation.z = toRad(jointAngles.wristPitch)
    if (wristYawRef.current) wristYawRef.current.rotation.y = toRad(jointAngles.wristYaw)
  })

  const getStatusColor = () => {
    switch (status) {
      case ArmStatus.ONLINE:
        return "#22c55e"
      case ArmStatus.MAINTENANCE:
        return "#eab308"
      case ArmStatus.ERROR:
        return "#ef4444"
      case ArmStatus.OFFLINE:
        return "#6b7280"
      default:
        return "#3b82f6"
    }
  }

  const statusColor = getStatusColor()

  return (
    <group position={[0, -1, 0]}>
      {/* Base Platform (Fixed) */}
      <mesh position={[0, 0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1, 1.2, 0.3, 32]} />
        <meshStandardMaterial color="#2a2a2a" metalness={0.8} roughness={0.2} />
      </mesh>

      {/* Base Joint - Rotates around Y axis */}
      <group ref={baseRef} position={[0, 0.15, 0]}>
        {/* Base Joint Sphere */}
        <mesh position={[0, 0.15, 0]} castShadow>
          <sphereGeometry args={[0.25, 32, 32]} />
          <meshStandardMaterial color={statusColor} emissive={statusColor} emissiveIntensity={0.3} />
        </mesh>

        {/* Connecting piece from base to shoulder */}
        <mesh position={[0, 0.4, 0]} castShadow>
          <cylinderGeometry args={[0.15, 0.15, 0.3, 16]} />
          <meshStandardMaterial color="#3a3a3a" metalness={0.7} roughness={0.3} />
        </mesh>

        {/* Shoulder Group - Rotates around Z axis at shoulder joint */}
        <group ref={shoulderRef} position={[0, 0.55, 0]}>
          {/* Shoulder Arm Segment */}
          <mesh position={[0, 0.5, 0]} castShadow>
            <boxGeometry args={[0.2, 1.0, 0.2]} />
            <meshStandardMaterial color="#4a5568" metalness={0.6} roughness={0.3} />
          </mesh>

          {/* Shoulder Joint Sphere */}
          <mesh position={[0, 1.0, 0]} castShadow>
            <sphereGeometry args={[0.2, 32, 32]} />
            <meshStandardMaterial color={statusColor} emissive={statusColor} emissiveIntensity={0.2} />
          </mesh>

          {/* Elbow Group - Rotates around Z axis at elbow joint */}
          <group ref={elbowRef} position={[0, 1.0, 0]}>
            {/* Elbow Arm Segment */}
            <mesh position={[0, 0.5, 0]} castShadow>
              <boxGeometry args={[0.18, 1.0, 0.18]} />
              <meshStandardMaterial color="#5a6c7d" metalness={0.6} roughness={0.3} />
            </mesh>

            {/* Elbow Joint Sphere */}
            <mesh position={[0, 1.0, 0]} castShadow>
              <sphereGeometry args={[0.18, 32, 32]} />
              <meshStandardMaterial color={statusColor} emissive={statusColor} emissiveIntensity={0.2} />
            </mesh>

            {/* Wrist Roll Group - Rotates around X axis */}
            <group ref={wristRollRef} position={[0, 1.0, 0]}>
              {/* Wrist Roll Segment */}
              <mesh position={[0, 0.2, 0]} castShadow>
                <cylinderGeometry args={[0.08, 0.08, 0.4, 16]} />
                <meshStandardMaterial color="#6b7c8d" metalness={0.7} roughness={0.2} />
              </mesh>

              {/* Wrist Pitch Group - Rotates around Z axis */}
              <group ref={wristPitchRef} position={[0, 0.4, 0]}>
                {/* Wrist Pitch Segment */}
                <mesh position={[0, 0.15, 0]} castShadow>
                  <boxGeometry args={[0.12, 0.3, 0.12]} />
                  <meshStandardMaterial color="#7b8c9d" metalness={0.7} roughness={0.2} />
                </mesh>

                {/* Wrist Yaw Group - Rotates around Y axis */}
                <group ref={wristYawRef} position={[0, 0.3, 0]}>
                  {/* Wrist Yaw Segment */}
                  <mesh position={[0, 0.1, 0]} castShadow>
                    <cylinderGeometry args={[0.1, 0.1, 0.2, 16]} />
                    <meshStandardMaterial color="#8b9aab" metalness={0.8} roughness={0.2} />
                  </mesh>

                  {/* End Effector Joint */}
                  <mesh position={[0, 0.2, 0]} castShadow>
                    <sphereGeometry args={[0.12, 16, 16]} />
                    <meshStandardMaterial color={statusColor} emissive={statusColor} emissiveIntensity={0.15} />
                  </mesh>

                  {/* Gripper */}
                  <group position={[0, 0.3, 0]}>
                    <mesh position={[-0.08, 0.1, 0]} castShadow>
                      <boxGeometry args={[0.04, 0.3, 0.08]} />
                      <meshStandardMaterial color="#9baabb" metalness={0.8} roughness={0.2} />
                    </mesh>
                    <mesh position={[0.08, 0.1, 0]} castShadow>
                      <boxGeometry args={[0.04, 0.3, 0.08]} />
                      <meshStandardMaterial color="#9baabb" metalness={0.8} roughness={0.2} />
                    </mesh>
                  </group>
                </group>
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  )
}

function LoadingFallback() {
  return (
    <mesh>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="#888888" wireframe />
    </mesh>
  )
}

export default function DigitalTwinPage() {
  const router = useRouter()
  const params = useParams()
  const [roboticArm, setRoboticArm] = useState<RoboticArm | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [hasCompleted, setHasCompleted] = useState(false)
  
  const [jointAngles, setJointAngles] = useState<JointControls>({
    base: 0,
    shoulder: 45,
    elbow: -30,
    wristRoll: 0,
    wristPitch: 20,
    wristYaw: 0,
  })

  const [servoConfigs, setServoConfigs] = useState<ServoConfigs>({
    base: { minAngle: -180, maxAngle: 180, speed: 45, triggerTime: 0 },
    shoulder: { minAngle: -90, maxAngle: 90, speed: 30, triggerTime: 0.5 },
    elbow: { minAngle: -90, maxAngle: 90, speed: 40, triggerTime: 1.0 },
    wristRoll: { minAngle: -180, maxAngle: 180, speed: 60, triggerTime: 1.5 },
    wristPitch: { minAngle: -45, maxAngle: 45, speed: 50, triggerTime: 2.0 },
    wristYaw: { minAngle: -180, maxAngle: 180, speed: 55, triggerTime: 2.5 },
  })

  const [targetAngles, setTargetAngles] = useState<JointControls>({
    base: 0,
    shoulder: 45,
    elbow: -30,
    wristRoll: 0,
    wristPitch: 20,
    wristYaw: 0,
  })

  useEffect(() => {
    const fetchRoboticArm = async () => {
      try {
        const id = params.id as string
        const response = await roboticArmService.getById(id)
        if (response.success && response.data) {
          setRoboticArm(response.data)
        }
      } catch (error) {
        console.error("Error fetching robotic arm:", error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchRoboticArm()
  }, [params.id])

  // Timeline-based animation system
  useEffect(() => {
    if (!isPlaying) return

    let animationStopped = false

    const interval = setInterval(() => {
      if (animationStopped) return

      setCurrentTime((prevTime) => {
        const newTime = prevTime + 0.05 // 50ms intervals
        
        if (newTime > 10) {
          animationStopped = true
          setIsPlaying(false)
          setHasCompleted(true)
          return 10
        }
        
        return newTime
      })
      
      // Update joint angles based on current time
      setJointAngles((currentAngles) => {
        const newAngles = { ...currentAngles }
        let hasActiveMovement = false
        
        setCurrentTime((currentTime) => {
          Object.keys(servoConfigs).forEach((jointKey) => {
            const key = jointKey as keyof ServoConfigs
            const config = servoConfigs[key]
            const target = targetAngles[key]
            const current = currentAngles[key]
            const diff = target - current
            
            // Only animate if triggered and not yet at target
            if (currentTime >= config.triggerTime && Math.abs(diff) > 0.5) {
              hasActiveMovement = true
              
              // Calculate smooth movement with speed limit
              const maxMove = config.speed * 0.05 // Max degrees per frame
              const moveAmount = Math.sign(diff) * Math.min(Math.abs(diff), maxMove)
              
              // Apply movement with DoF constraints
              newAngles[key] = Math.max(
                config.minAngle,
                Math.min(config.maxAngle, current + moveAmount)
              )
            } else if (Math.abs(diff) <= 0.5) {
              // Snap to target when very close to prevent wobbling
              newAngles[key] = target
            }
          })
          
          // Stop animation when no joints are moving
          if (!hasActiveMovement) {
            animationStopped = true
            setIsPlaying(false)
            setHasCompleted(true)
          }
          
          return currentTime
        })
        
        return newAngles
      })
    }, 50)

    return () => {
      clearInterval(interval)
      animationStopped = true
    }
  }, [isPlaying, targetAngles, servoConfigs])

  const handleServoConfigChange = (
    joint: keyof ServoConfigs,
    field: keyof ServoMotorConfig,
    value: number
  ) => {
    setServoConfigs((prev) => ({
      ...prev,
      [joint]: { ...prev[joint], [field]: value },
    }))

    // Reset completion flag to show Play button when parameters change
    setHasCompleted(false)

    // Auto-adjust target angle if it's outside the new DoF range
    if (field === "minAngle" || field === "maxAngle") {
      setTargetAngles((prevTargets) => {
        const currentTarget = prevTargets[joint]
        const updatedConfig = { ...servoConfigs[joint], [field]: value }
        
        // Clamp target angle to new DoF range
        if (currentTarget < updatedConfig.minAngle) {
          return { ...prevTargets, [joint]: updatedConfig.minAngle }
        } else if (currentTarget > updatedConfig.maxAngle) {
          return { ...prevTargets, [joint]: updatedConfig.maxAngle }
        }
        
        return prevTargets
      })
    }
  }

  const handleTargetAngleChange = (joint: keyof JointControls, value: number[]) => {
    setTargetAngles((prev) => ({ ...prev, [joint]: value[0] }))
    setHasCompleted(false) // Reset completion flag to show Play button
  }

  const handleReset = () => {
    setIsPlaying(false)
    setCurrentTime(0)
    setHasCompleted(false)
    
    // Reset all joint angles to default
    setJointAngles({
      base: 0,
      shoulder: 45,
      elbow: -30,
      wristRoll: 0,
      wristPitch: 20,
      wristYaw: 0,
    })
    
    // Reset all target angles to default
    setTargetAngles({
      base: 0,
      shoulder: 45,
      elbow: -30,
      wristRoll: 0,
      wristPitch: 20,
      wristYaw: 0,
    })
    
    // Reset all servo configurations to default
    setServoConfigs({
      base: { minAngle: -180, maxAngle: 180, speed: 45, triggerTime: 0 },
      shoulder: { minAngle: -90, maxAngle: 90, speed: 30, triggerTime: 0.5 },
      elbow: { minAngle: -90, maxAngle: 90, speed: 40, triggerTime: 1.0 },
      wristRoll: { minAngle: -180, maxAngle: 180, speed: 60, triggerTime: 1.5 },
      wristPitch: { minAngle: -45, maxAngle: 45, speed: 50, triggerTime: 2.0 },
      wristYaw: { minAngle: -180, maxAngle: 180, speed: 55, triggerTime: 2.5 },
    })
  }

  const handleRandomPose = () => {
    const randomAngles = {
      base: Math.random() * 360 - 180,
      shoulder: Math.random() * 180 - 90,
      elbow: Math.random() * 180 - 90,
      wristRoll: Math.random() * 360 - 180,
      wristPitch: Math.random() * 90 - 45,
      wristYaw: Math.random() * 360 - 180,
    }
    setTargetAngles(randomAngles)
    setHasCompleted(false) // Reset completion flag to show Play button
  }

  const handlePlay = () => {
    setCurrentTime(0)
    setHasCompleted(false)
    setIsPlaying(true)
  }

  const handleReplay = () => {
    // Reset to default pose first
    setJointAngles({
      base: 0,
      shoulder: 45,
      elbow: -30,
      wristRoll: 0,
      wristPitch: 20,
      wristYaw: 0,
    })
    setCurrentTime(0)
    setHasCompleted(false)
    setIsPlaying(true)
  }

  const handleStop = () => {
    setIsPlaying(false)
    setCurrentTime(0)
    setHasCompleted(false)
  }

  if (isLoading || !roboticArm) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-pulse text-lg">Loading Digital Twin...</div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <div className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="flex h-16 items-center px-6 gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1">
            <h1 className="text-xl font-semibold">Digital Twin - {roboticArm.name}</h1>
            <p className="text-sm text-muted-foreground">{roboticArm.location} • Real-time 3D Control</p>
          </div>
          <Badge variant={roboticArm.status === ArmStatus.ONLINE ? "outline" : "secondary"}>
            {roboticArm.status}
          </Badge>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* 3D Viewport */}
        <div className="flex-1 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
          <Canvas shadows dpr={[1, 2]} camera={{ position: [5, 4, 5], fov: 50 }}>
            <PerspectiveCamera makeDefault position={[5, 4, 5]} />
            <OrbitControls
              enablePan={true}
              enableZoom={true}
              enableRotate={true}
              minDistance={3}
              maxDistance={12}
              maxPolarAngle={Math.PI / 2}
            />

            {/* Lighting */}
            <ambientLight intensity={0.4} />
            <directionalLight
              position={[8, 8, 8]}
              intensity={1.2}
              castShadow
              shadow-mapSize-width={2048}
              shadow-mapSize-height={2048}
              shadow-camera-far={50}
              shadow-camera-left={-10}
              shadow-camera-right={10}
              shadow-camera-top={10}
              shadow-camera-bottom={-10}
            />
            <spotLight position={[-5, 8, 3]} angle={0.3} penumbra={1} intensity={0.6} castShadow />
            <pointLight position={[0, 10, 0]} intensity={0.3} />

            {/* Environment */}
            <Environment preset="warehouse" />

            {/* Ground */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.3, 0]} receiveShadow>
              <planeGeometry args={[20, 20]} />
              <meshStandardMaterial color="#1a1a1a" metalness={0.1} roughness={0.8} />
            </mesh>

            {/* Grid */}
            <Grid
              args={[20, 20]}
              position={[0, -1.29, 0]}
              cellSize={1}
              cellThickness={0.5}
              cellColor="#333333"
              sectionSize={5}
              sectionThickness={1}
              sectionColor="#444444"
              fadeDistance={30}
              fadeStrength={1}
            />

            {/* Robotic Arm */}
            <Suspense fallback={<LoadingFallback />}>
              <RoboticArmModel
                status={roboticArm.status}
                jointAngles={jointAngles}
                isAnimating={false}
              />
            </Suspense>
          </Canvas>
        </div>

        {/* Control Panel */}
        <div className="w-96 border-l bg-background overflow-y-auto">
          <div className="p-6 space-y-6">
            {/* Timeline Controls */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Settings className="h-4 w-4" />
                  Timeline Controls
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-2">
                  {hasCompleted && !isPlaying ? (
                    <Button
                      variant="default"
                      size="sm"
                      onClick={handleReplay}
                      className="flex-1"
                    >
                      <RotateCw className="h-4 w-4 mr-2" />
                      Replay
                    </Button>
                  ) : (
                    <>
                      <Button
                        variant={isPlaying ? "default" : "outline"}
                        size="sm"
                        onClick={handlePlay}
                        disabled={isPlaying}
                        className="flex-1"
                      >
                        <Play className="h-4 w-4 mr-2" />
                        Play
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleStop}
                        disabled={!isPlaying}
                        className="flex-1"
                      >
                        <Pause className="h-4 w-4 mr-2" />
                        Stop
                      </Button>
                    </>
                  )}
                  <Button variant="outline" size="sm" onClick={handleReset}>
                    <RotateCcw className="h-4 w-4" />
                  </Button>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm flex items-center gap-2">
                      <Gauge className="h-3 w-3" />
                      Timeline
                    </Label>
                    <span className="text-sm text-muted-foreground">{currentTime.toFixed(2)}s / 10s</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2">
                    <div
                      className="bg-primary h-2 rounded-full transition-all duration-100"
                      style={{ width: `${(currentTime / 10) * 100}%` }}
                    />
                  </div>
                </div>

                <Button variant="secondary" size="sm" onClick={handleRandomPose} className="w-full">
                  <Zap className="h-4 w-4 mr-2" />
                  Random Target Pose
                </Button>
              </CardContent>
            </Card>

            <Separator />

            {/* Servo Motor Controls */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Servo Motor Controls</CardTitle>
                <CardDescription>Configure each joint&apos;s servo parameters</CardDescription>
              </CardHeader>
              <CardContent>
                <Accordion type="multiple" className="w-full">
                  {/* Base (J1) */}
                  <AccordionItem value="base">
                    <AccordionTrigger className="text-sm font-medium">
                      <div className="flex items-center justify-between w-full pr-4">
                        <span>Base (J1)</span>
                        <span className="text-muted-foreground text-xs">
                          {jointAngles.base.toFixed(0)}° → {targetAngles.base.toFixed(0)}°
                        </span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="space-y-4 pt-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs">Target Angle</Label>
                          <span className="text-xs text-muted-foreground">{targetAngles.base.toFixed(0)}°</span>
                        </div>
                        <Slider
                          value={[targetAngles.base]}
                          onValueChange={(v) => handleTargetAngleChange("base", v)}
                          min={servoConfigs.base.minAngle}
                          max={servoConfigs.base.maxAngle}
                          step={1}
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs">Min Angle (DoF)</Label>
                          <span className="text-xs text-muted-foreground">{servoConfigs.base.minAngle}°</span>
                        </div>
                        <Slider
                          value={[servoConfigs.base.minAngle]}
                          onValueChange={(v) => handleServoConfigChange("base", "minAngle", v[0])}
                          min={-180}
                          max={0}
                          step={5}
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs">Max Angle (DoF)</Label>
                          <span className="text-xs text-muted-foreground">{servoConfigs.base.maxAngle}°</span>
                        </div>
                        <Slider
                          value={[servoConfigs.base.maxAngle]}
                          onValueChange={(v) => handleServoConfigChange("base", "maxAngle", v[0])}
                          min={0}
                          max={180}
                          step={5}
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs">Speed</Label>
                          <span className="text-xs text-muted-foreground">{servoConfigs.base.speed}°/s</span>
                        </div>
                        <Slider
                          value={[servoConfigs.base.speed]}
                          onValueChange={(v) => handleServoConfigChange("base", "speed", v[0])}
                          min={5}
                          max={120}
                          step={5}
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs">Trigger Time</Label>
                          <span className="text-xs text-muted-foreground">{servoConfigs.base.triggerTime.toFixed(1)}s</span>
                        </div>
                        <Slider
                          value={[servoConfigs.base.triggerTime]}
                          onValueChange={(v) => handleServoConfigChange("base", "triggerTime", v[0])}
                          min={0}
                          max={9}
                          step={0.1}
                        />
                      </div>
                    </AccordionContent>
                  </AccordionItem>

                  {/* Shoulder (J2) */}
                  <AccordionItem value="shoulder">
                    <AccordionTrigger className="text-sm font-medium">
                      <div className="flex items-center justify-between w-full pr-4">
                        <span>Shoulder (J2)</span>
                        <span className="text-muted-foreground text-xs">
                          {jointAngles.shoulder.toFixed(0)}° → {targetAngles.shoulder.toFixed(0)}°
                        </span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="space-y-4 pt-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs">Target Angle</Label>
                          <span className="text-xs text-muted-foreground">{targetAngles.shoulder.toFixed(0)}°</span>
                        </div>
                        <Slider
                          value={[targetAngles.shoulder]}
                          onValueChange={(v) => handleTargetAngleChange("shoulder", v)}
                          min={servoConfigs.shoulder.minAngle}
                          max={servoConfigs.shoulder.maxAngle}
                          step={1}
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs">Min Angle (DoF)</Label>
                          <span className="text-xs text-muted-foreground">{servoConfigs.shoulder.minAngle}°</span>
                        </div>
                        <Slider
                          value={[servoConfigs.shoulder.minAngle]}
                          onValueChange={(v) => handleServoConfigChange("shoulder", "minAngle", v[0])}
                          min={-90}
                          max={0}
                          step={5}
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs">Max Angle (DoF)</Label>
                          <span className="text-xs text-muted-foreground">{servoConfigs.shoulder.maxAngle}°</span>
                        </div>
                        <Slider
                          value={[servoConfigs.shoulder.maxAngle]}
                          onValueChange={(v) => handleServoConfigChange("shoulder", "maxAngle", v[0])}
                          min={0}
                          max={90}
                          step={5}
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs">Speed</Label>
                          <span className="text-xs text-muted-foreground">{servoConfigs.shoulder.speed}°/s</span>
                        </div>
                        <Slider
                          value={[servoConfigs.shoulder.speed]}
                          onValueChange={(v) => handleServoConfigChange("shoulder", "speed", v[0])}
                          min={5}
                          max={120}
                          step={5}
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs">Trigger Time</Label>
                          <span className="text-xs text-muted-foreground">{servoConfigs.shoulder.triggerTime.toFixed(1)}s</span>
                        </div>
                        <Slider
                          value={[servoConfigs.shoulder.triggerTime]}
                          onValueChange={(v) => handleServoConfigChange("shoulder", "triggerTime", v[0])}
                          min={0}
                          max={9}
                          step={0.1}
                        />
                      </div>
                    </AccordionContent>
                  </AccordionItem>

                  {/* Elbow (J3) */}
                  <AccordionItem value="elbow">
                    <AccordionTrigger className="text-sm font-medium">
                      <div className="flex items-center justify-between w-full pr-4">
                        <span>Elbow (J3)</span>
                        <span className="text-muted-foreground text-xs">
                          {jointAngles.elbow.toFixed(0)}° → {targetAngles.elbow.toFixed(0)}°
                        </span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="space-y-4 pt-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs">Target Angle</Label>
                          <span className="text-xs text-muted-foreground">{targetAngles.elbow.toFixed(0)}°</span>
                        </div>
                        <Slider
                          value={[targetAngles.elbow]}
                          onValueChange={(v) => handleTargetAngleChange("elbow", v)}
                          min={servoConfigs.elbow.minAngle}
                          max={servoConfigs.elbow.maxAngle}
                          step={1}
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs">Min Angle (DoF)</Label>
                          <span className="text-xs text-muted-foreground">{servoConfigs.elbow.minAngle}°</span>
                        </div>
                        <Slider
                          value={[servoConfigs.elbow.minAngle]}
                          onValueChange={(v) => handleServoConfigChange("elbow", "minAngle", v[0])}
                          min={-90}
                          max={0}
                          step={5}
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs">Max Angle (DoF)</Label>
                          <span className="text-xs text-muted-foreground">{servoConfigs.elbow.maxAngle}°</span>
                        </div>
                        <Slider
                          value={[servoConfigs.elbow.maxAngle]}
                          onValueChange={(v) => handleServoConfigChange("elbow", "maxAngle", v[0])}
                          min={0}
                          max={90}
                          step={5}
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs">Speed</Label>
                          <span className="text-xs text-muted-foreground">{servoConfigs.elbow.speed}°/s</span>
                        </div>
                        <Slider
                          value={[servoConfigs.elbow.speed]}
                          onValueChange={(v) => handleServoConfigChange("elbow", "speed", v[0])}
                          min={5}
                          max={120}
                          step={5}
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs">Trigger Time</Label>
                          <span className="text-xs text-muted-foreground">{servoConfigs.elbow.triggerTime.toFixed(1)}s</span>
                        </div>
                        <Slider
                          value={[servoConfigs.elbow.triggerTime]}
                          onValueChange={(v) => handleServoConfigChange("elbow", "triggerTime", v[0])}
                          min={0}
                          max={9}
                          step={0.1}
                        />
                      </div>
                    </AccordionContent>
                  </AccordionItem>

                  {/* Wrist Roll (J4) */}
                  <AccordionItem value="wristRoll">
                    <AccordionTrigger className="text-sm font-medium">
                      <div className="flex items-center justify-between w-full pr-4">
                        <span>Wrist Roll (J4)</span>
                        <span className="text-muted-foreground text-xs">
                          {jointAngles.wristRoll.toFixed(0)}° → {targetAngles.wristRoll.toFixed(0)}°
                        </span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="space-y-4 pt-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs">Target Angle</Label>
                          <span className="text-xs text-muted-foreground">{targetAngles.wristRoll.toFixed(0)}°</span>
                        </div>
                        <Slider
                          value={[targetAngles.wristRoll]}
                          onValueChange={(v) => handleTargetAngleChange("wristRoll", v)}
                          min={servoConfigs.wristRoll.minAngle}
                          max={servoConfigs.wristRoll.maxAngle}
                          step={1}
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs">Min Angle (DoF)</Label>
                          <span className="text-xs text-muted-foreground">{servoConfigs.wristRoll.minAngle}°</span>
                        </div>
                        <Slider
                          value={[servoConfigs.wristRoll.minAngle]}
                          onValueChange={(v) => handleServoConfigChange("wristRoll", "minAngle", v[0])}
                          min={-180}
                          max={0}
                          step={5}
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs">Max Angle (DoF)</Label>
                          <span className="text-xs text-muted-foreground">{servoConfigs.wristRoll.maxAngle}°</span>
                        </div>
                        <Slider
                          value={[servoConfigs.wristRoll.maxAngle]}
                          onValueChange={(v) => handleServoConfigChange("wristRoll", "maxAngle", v[0])}
                          min={0}
                          max={180}
                          step={5}
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs">Speed</Label>
                          <span className="text-xs text-muted-foreground">{servoConfigs.wristRoll.speed}°/s</span>
                        </div>
                        <Slider
                          value={[servoConfigs.wristRoll.speed]}
                          onValueChange={(v) => handleServoConfigChange("wristRoll", "speed", v[0])}
                          min={5}
                          max={120}
                          step={5}
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs">Trigger Time</Label>
                          <span className="text-xs text-muted-foreground">{servoConfigs.wristRoll.triggerTime.toFixed(1)}s</span>
                        </div>
                        <Slider
                          value={[servoConfigs.wristRoll.triggerTime]}
                          onValueChange={(v) => handleServoConfigChange("wristRoll", "triggerTime", v[0])}
                          min={0}
                          max={9}
                          step={0.1}
                        />
                      </div>
                    </AccordionContent>
                  </AccordionItem>

                  {/* Wrist Pitch (J5) */}
                  <AccordionItem value="wristPitch">
                    <AccordionTrigger className="text-sm font-medium">
                      <div className="flex items-center justify-between w-full pr-4">
                        <span>Wrist Pitch (J5)</span>
                        <span className="text-muted-foreground text-xs">
                          {jointAngles.wristPitch.toFixed(0)}° → {targetAngles.wristPitch.toFixed(0)}°
                        </span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="space-y-4 pt-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs">Target Angle</Label>
                          <span className="text-xs text-muted-foreground">{targetAngles.wristPitch.toFixed(0)}°</span>
                        </div>
                        <Slider
                          value={[targetAngles.wristPitch]}
                          onValueChange={(v) => handleTargetAngleChange("wristPitch", v)}
                          min={servoConfigs.wristPitch.minAngle}
                          max={servoConfigs.wristPitch.maxAngle}
                          step={1}
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs">Min Angle (DoF)</Label>
                          <span className="text-xs text-muted-foreground">{servoConfigs.wristPitch.minAngle}°</span>
                        </div>
                        <Slider
                          value={[servoConfigs.wristPitch.minAngle]}
                          onValueChange={(v) => handleServoConfigChange("wristPitch", "minAngle", v[0])}
                          min={-45}
                          max={0}
                          step={5}
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs">Max Angle (DoF)</Label>
                          <span className="text-xs text-muted-foreground">{servoConfigs.wristPitch.maxAngle}°</span>
                        </div>
                        <Slider
                          value={[servoConfigs.wristPitch.maxAngle]}
                          onValueChange={(v) => handleServoConfigChange("wristPitch", "maxAngle", v[0])}
                          min={0}
                          max={45}
                          step={5}
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs">Speed</Label>
                          <span className="text-xs text-muted-foreground">{servoConfigs.wristPitch.speed}°/s</span>
                        </div>
                        <Slider
                          value={[servoConfigs.wristPitch.speed]}
                          onValueChange={(v) => handleServoConfigChange("wristPitch", "speed", v[0])}
                          min={5}
                          max={120}
                          step={5}
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs">Trigger Time</Label>
                          <span className="text-xs text-muted-foreground">{servoConfigs.wristPitch.triggerTime.toFixed(1)}s</span>
                        </div>
                        <Slider
                          value={[servoConfigs.wristPitch.triggerTime]}
                          onValueChange={(v) => handleServoConfigChange("wristPitch", "triggerTime", v[0])}
                          min={0}
                          max={9}
                          step={0.1}
                        />
                      </div>
                    </AccordionContent>
                  </AccordionItem>

                  {/* Wrist Yaw (J6) */}
                  <AccordionItem value="wristYaw">
                    <AccordionTrigger className="text-sm font-medium">
                      <div className="flex items-center justify-between w-full pr-4">
                        <span>Wrist Yaw (J6)</span>
                        <span className="text-muted-foreground text-xs">
                          {jointAngles.wristYaw.toFixed(0)}° → {targetAngles.wristYaw.toFixed(0)}°
                        </span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="space-y-4 pt-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs">Target Angle</Label>
                          <span className="text-xs text-muted-foreground">{targetAngles.wristYaw.toFixed(0)}°</span>
                        </div>
                        <Slider
                          value={[targetAngles.wristYaw]}
                          onValueChange={(v) => handleTargetAngleChange("wristYaw", v)}
                          min={servoConfigs.wristYaw.minAngle}
                          max={servoConfigs.wristYaw.maxAngle}
                          step={1}
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs">Min Angle (DoF)</Label>
                          <span className="text-xs text-muted-foreground">{servoConfigs.wristYaw.minAngle}°</span>
                        </div>
                        <Slider
                          value={[servoConfigs.wristYaw.minAngle]}
                          onValueChange={(v) => handleServoConfigChange("wristYaw", "minAngle", v[0])}
                          min={-180}
                          max={0}
                          step={5}
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs">Max Angle (DoF)</Label>
                          <span className="text-xs text-muted-foreground">{servoConfigs.wristYaw.maxAngle}°</span>
                        </div>
                        <Slider
                          value={[servoConfigs.wristYaw.maxAngle]}
                          onValueChange={(v) => handleServoConfigChange("wristYaw", "maxAngle", v[0])}
                          min={0}
                          max={180}
                          step={5}
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs">Speed</Label>
                          <span className="text-xs text-muted-foreground">{servoConfigs.wristYaw.speed}°/s</span>
                        </div>
                        <Slider
                          value={[servoConfigs.wristYaw.speed]}
                          onValueChange={(v) => handleServoConfigChange("wristYaw", "speed", v[0])}
                          min={5}
                          max={120}
                          step={5}
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs">Trigger Time</Label>
                          <span className="text-xs text-muted-foreground">{servoConfigs.wristYaw.triggerTime.toFixed(1)}s</span>
                        </div>
                        <Slider
                          value={[servoConfigs.wristYaw.triggerTime]}
                          onValueChange={(v) => handleServoConfigChange("wristYaw", "triggerTime", v[0])}
                          min={0}
                          max={9}
                          step={0.1}
                        />
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </CardContent>
            </Card>

            {/* Info Card */}
            <Card className="bg-muted/50">
              <CardContent className="pt-6">
                <div className="space-y-2 text-sm text-muted-foreground">
                  <p className="font-medium text-foreground">3D Controls:</p>
                  <p>• Left drag: Rotate view</p>
                  <p>• Right drag: Pan view</p>
                  <p>• Scroll: Zoom in/out</p>
                  <p className="pt-2 text-xs">Adjust sliders to control each joint angle in real-time.</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
