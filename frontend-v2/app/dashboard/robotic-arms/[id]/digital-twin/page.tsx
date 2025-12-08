"use client"

import { useEffect, useState, useRef, Suspense } from "react"
import { useRouter, useParams } from "next/navigation"
import { Canvas, useFrame } from "@react-three/fiber"
import { OrbitControls, PerspectiveCamera, Environment, Grid } from "@react-three/drei"
import { ArrowLeft, Play, Pause, RotateCcw, Settings, Zap, Gauge } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { roboticArmService } from "@/lib/api/robotic-arm.service"
import { RoboticArm, ArmStatus } from "@/lib/types/robotic-arm"
import * as THREE from "three"

interface JointControls {
  base: number
  shoulder: number
  elbow: number
  wristRoll: number
  wristPitch: number
  wristYaw: number
}

interface RoboticArmModelProps {
  status: ArmStatus
  jointAngles: JointControls
  animationSpeed: number
  isAnimating: boolean
}

// 3D Robotic Arm Model with Controllable Joints
function RoboticArmModel({ status, jointAngles, animationSpeed, isAnimating }: RoboticArmModelProps) {
  const baseRef = useRef<THREE.Group>(null)
  const shoulderRef = useRef<THREE.Group>(null)
  const elbowRef = useRef<THREE.Group>(null)
  const wristRollRef = useRef<THREE.Group>(null)
  const wristPitchRef = useRef<THREE.Group>(null)
  const wristYawRef = useRef<THREE.Group>(null)

  // Apply joint angles from controls
  useFrame((state, delta) => {
    // Convert degrees to radians
    const toRad = (deg: number) => (deg * Math.PI) / 180

    if (isAnimating) {
      // Smooth animation with lerp
      const speed = animationSpeed * delta * 5 // Multiply for smoother interpolation
      if (baseRef.current) {
        baseRef.current.rotation.y = THREE.MathUtils.lerp(
          baseRef.current.rotation.y,
          toRad(jointAngles.base),
          speed
        )
      }
      if (shoulderRef.current) {
        shoulderRef.current.rotation.z = THREE.MathUtils.lerp(
          shoulderRef.current.rotation.z,
          toRad(jointAngles.shoulder),
          speed
        )
      }
      if (elbowRef.current) {
        elbowRef.current.rotation.z = THREE.MathUtils.lerp(
          elbowRef.current.rotation.z,
          toRad(jointAngles.elbow),
          speed
        )
      }
      if (wristRollRef.current) {
        wristRollRef.current.rotation.x = THREE.MathUtils.lerp(
          wristRollRef.current.rotation.x,
          toRad(jointAngles.wristRoll),
          speed
        )
      }
      if (wristPitchRef.current) {
        wristPitchRef.current.rotation.z = THREE.MathUtils.lerp(
          wristPitchRef.current.rotation.z,
          toRad(jointAngles.wristPitch),
          speed
        )
      }
      if (wristYawRef.current) {
        wristYawRef.current.rotation.y = THREE.MathUtils.lerp(
          wristYawRef.current.rotation.y,
          toRad(jointAngles.wristYaw),
          speed
        )
      }
    } else {
      // Instant positioning
      if (baseRef.current) baseRef.current.rotation.y = toRad(jointAngles.base)
      if (shoulderRef.current) shoulderRef.current.rotation.z = toRad(jointAngles.shoulder)
      if (elbowRef.current) elbowRef.current.rotation.z = toRad(jointAngles.elbow)
      if (wristRollRef.current) wristRollRef.current.rotation.x = toRad(jointAngles.wristRoll)
      if (wristPitchRef.current) wristPitchRef.current.rotation.z = toRad(jointAngles.wristPitch)
      if (wristYawRef.current) wristYawRef.current.rotation.y = toRad(jointAngles.wristYaw)
    }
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
  const [isAnimating, setIsAnimating] = useState(true)
  const [animationSpeed, setAnimationSpeed] = useState(2)
  
  const [jointAngles, setJointAngles] = useState<JointControls>({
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

  const handleJointChange = (joint: keyof JointControls, value: number[]) => {
    setJointAngles((prev) => ({ ...prev, [joint]: value[0] }))
  }

  const handleReset = () => {
    setJointAngles({
      base: 0,
      shoulder: 45,
      elbow: -30,
      wristRoll: 0,
      wristPitch: 20,
      wristYaw: 0,
    })
  }

  const handleRandomPose = () => {
    setJointAngles({
      base: Math.random() * 360 - 180,
      shoulder: Math.random() * 180 - 90,
      elbow: Math.random() * 180 - 90,
      wristRoll: Math.random() * 360 - 180,
      wristPitch: Math.random() * 90 - 45,
      wristYaw: Math.random() * 360 - 180,
    })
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
                animationSpeed={animationSpeed}
                isAnimating={isAnimating}
              />
            </Suspense>
          </Canvas>
        </div>

        {/* Control Panel */}
        <div className="w-96 border-l bg-background overflow-y-auto">
          <div className="p-6 space-y-6">
            {/* Animation Controls */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Settings className="h-4 w-4" />
                  Animation Controls
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-2">
                  <Button
                    variant={isAnimating ? "default" : "outline"}
                    size="sm"
                    onClick={() => setIsAnimating(!isAnimating)}
                    className="flex-1"
                  >
                    {isAnimating ? (
                      <>
                        <Pause className="h-4 w-4 mr-2" />
                        Pause
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4 mr-2" />
                        Play
                      </>
                    )}
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleReset}>
                    <RotateCcw className="h-4 w-4" />
                  </Button>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm flex items-center gap-2">
                      <Gauge className="h-3 w-3" />
                      Speed
                    </Label>
                    <span className="text-sm text-muted-foreground">{animationSpeed.toFixed(1)}x</span>
                  </div>
                  <Slider
                    value={[animationSpeed]}
                    onValueChange={(v) => setAnimationSpeed(v[0])}
                    min={0.1}
                    max={5}
                    step={0.1}
                    className="w-full"
                  />
                </div>

                <Button variant="secondary" size="sm" onClick={handleRandomPose} className="w-full">
                  <Zap className="h-4 w-4 mr-2" />
                  Random Pose
                </Button>
              </CardContent>
            </Card>

            <Separator />

            {/* Joint Controls */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Joint Controls</CardTitle>
                <CardDescription>Adjust individual joint angles</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Base Rotation */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium">Base (J1)</Label>
                    <span className="text-sm text-muted-foreground">{jointAngles.base.toFixed(0)}°</span>
                  </div>
                  <Slider
                    value={[jointAngles.base]}
                    onValueChange={(v) => handleJointChange("base", v)}
                    min={-180}
                    max={180}
                    step={1}
                  />
                </div>

                {/* Shoulder */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium">Shoulder (J2)</Label>
                    <span className="text-sm text-muted-foreground">{jointAngles.shoulder.toFixed(0)}°</span>
                  </div>
                  <Slider
                    value={[jointAngles.shoulder]}
                    onValueChange={(v) => handleJointChange("shoulder", v)}
                    min={-90}
                    max={90}
                    step={1}
                  />
                </div>

                {/* Elbow */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium">Elbow (J3)</Label>
                    <span className="text-sm text-muted-foreground">{jointAngles.elbow.toFixed(0)}°</span>
                  </div>
                  <Slider
                    value={[jointAngles.elbow]}
                    onValueChange={(v) => handleJointChange("elbow", v)}
                    min={-90}
                    max={90}
                    step={1}
                  />
                </div>

                {/* Wrist Roll */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium">Wrist Roll (J4)</Label>
                    <span className="text-sm text-muted-foreground">{jointAngles.wristRoll.toFixed(0)}°</span>
                  </div>
                  <Slider
                    value={[jointAngles.wristRoll]}
                    onValueChange={(v) => handleJointChange("wristRoll", v)}
                    min={-180}
                    max={180}
                    step={1}
                  />
                </div>

                {/* Wrist Pitch */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium">Wrist Pitch (J5)</Label>
                    <span className="text-sm text-muted-foreground">{jointAngles.wristPitch.toFixed(0)}°</span>
                  </div>
                  <Slider
                    value={[jointAngles.wristPitch]}
                    onValueChange={(v) => handleJointChange("wristPitch", v)}
                    min={-45}
                    max={45}
                    step={1}
                  />
                </div>

                {/* Wrist Yaw */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium">Wrist Yaw (J6)</Label>
                    <span className="text-sm text-muted-foreground">{jointAngles.wristYaw.toFixed(0)}°</span>
                  </div>
                  <Slider
                    value={[jointAngles.wristYaw]}
                    onValueChange={(v) => handleJointChange("wristYaw", v)}
                    min={-180}
                    max={180}
                    step={1}
                  />
                </div>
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
