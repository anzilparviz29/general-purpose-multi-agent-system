"use client"

import { useEffect, useState, useRef, Suspense } from "react"
import { useRouter, useParams } from "next/navigation"
import { Canvas, useFrame } from "@react-three/fiber"
import { OrbitControls, PerspectiveCamera, Environment, Grid, Html } from "@react-three/drei"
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
  jointPowerUsage: Record<keyof JointControls, number>
  jointCO2Emissions: Record<keyof JointControls, number>
  carbonSimulating: boolean
  isPlaying: boolean
}

// 3D Robotic Arm Model with Controllable Joints
function RoboticArmModel({ status, jointAngles, isAnimating, jointPowerUsage, jointCO2Emissions, carbonSimulating, isPlaying }: RoboticArmModelProps) {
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
  
  // Helper to get emission color based on power usage
  const getEmissionColor = (power: number) => {
    if (power > 100) return "#ef4444" // Red for high power
    if (power > 50) return "#f59e0b" // Orange for medium
    if (power > 10) return "#10b981" // Green for low
    return "#6b7280" // Gray for idle
  }
  
  // Helper to get emission intensity
  const getEmissionIntensity = (power: number) => {
    return Math.min(power / 150, 1) // Normalize to 0-1 range
  }
  
  // Carbon emission indicator component
  const CarbonIndicator = ({ joint, position }: { joint: keyof JointControls; position: [number, number, number] }) => {
    // Only show when carbon simulation is active AND animation is playing
    if (!carbonSimulating || !isPlaying) return null
    
    const power = jointPowerUsage[joint]
    const co2 = jointCO2Emissions[joint]
    const color = getEmissionColor(power)
    const intensity = getEmissionIntensity(power)
    
    return (
      <group position={position}>
        {/* Emission glow effect */}
        {power > 10 && (
          <mesh>
            <sphereGeometry args={[0.15, 16, 16]} />
            <meshBasicMaterial
              color={color}
              transparent
              opacity={intensity * 0.3}
              depthWrite={false}
            />
          </mesh>
        )}
        {/* HTML label with CO2 data */}
        <Html
          center
          distanceFactor={8}
          style={{
            transition: 'all 0.2s',
            opacity: (carbonSimulating && isPlaying) ? 1 : 0,
            transform: 'translate(-50%, -50%)',
          }}
        >
          <div
            style={{
              background: 'rgba(0, 0, 0, 0.8)',
              color: color,
              padding: '6px 10px',
              borderRadius: '6px',
              fontSize: '11px',
              fontWeight: '600',
              whiteSpace: 'nowrap',
              border: `1px solid ${color}`,
              boxShadow: `0 0 10px ${color}40`,
              backdropFilter: 'blur(4px)',
            }}
          >
            <div style={{ marginBottom: '2px', textTransform: 'capitalize', fontSize: '9px', opacity: 0.8 }}>
              {joint}
            </div>
            <div style={{ fontSize: '12px', fontWeight: '700' }}>
              {co2.toFixed(4)} kg
            </div>
            <div style={{ fontSize: '9px', opacity: 0.7, marginTop: '2px' }}>
              {power.toFixed(0)}W
            </div>
          </div>
        </Html>
      </group>
    )
  }

  return (
    <group position={[0, -1, 0]}>
      {/* Base Platform (Fixed) - Heavy industrial base */}
      <mesh position={[0, 0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1, 1.2, 0.3, 64]} />
        <meshStandardMaterial 
          color="#0f0f0f" 
          metalness={0.95} 
          roughness={0.35}
          envMapIntensity={1.2}
          emissive="#0a0a0a"
          emissiveIntensity={0.05}
        />
      </mesh>
      {/* Base mounting bolts for realism */}
      {[0, 90, 180, 270].map((angle) => (
        <mesh 
          key={angle}
          position={[
            Math.cos((angle * Math.PI) / 180) * 0.9,
            0.16,
            Math.sin((angle * Math.PI) / 180) * 0.9
          ]}
          castShadow
          receiveShadow
        >
          <cylinderGeometry args={[0.05, 0.05, 0.05, 24]} />
          <meshStandardMaterial 
            color="#2a2a2a" 
            metalness={0.98} 
            roughness={0.25}
            envMapIntensity={1.3}
          />
        </mesh>
      ))}
      {/* Warning stripes on base */}
      <mesh position={[0, 0.16, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.95, 1.05, 32]} />
        <meshStandardMaterial color="#fbbf24" metalness={0.3} roughness={0.7} />
      </mesh>

      {/* Base Joint - Rotates around Y axis */}
      <group ref={baseRef} position={[0, 0.15, 0]}>
        {/* Carbon emission indicator for base */}
        <CarbonIndicator joint="base" position={[0, 0.15, 0.4]} />
        
        {/* Base Joint Sphere with improved material */}
        <mesh position={[0, 0.15, 0]} castShadow receiveShadow>
          <sphereGeometry args={[0.25, 64, 64]} />
          <meshStandardMaterial 
            color={statusColor} 
            emissive={carbonSimulating ? getEmissionColor(jointPowerUsage.base) : statusColor} 
            emissiveIntensity={carbonSimulating ? 0.6 + getEmissionIntensity(jointPowerUsage.base) * 0.4 : 0.6}
            metalness={0.3}
            roughness={0.5}
            envMapIntensity={1.4}
          />
        </mesh>
        {/* Joint housing */}
        <mesh position={[0, 0.15, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.28, 0.28, 0.15, 32]} />
          <meshStandardMaterial 
            color="#2d3748" 
            metalness={0.8} 
            roughness={0.3}
            envMapIntensity={1.0}
          />
        </mesh>
        {/* Servo motor body */}
        <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.22, 0.24, 0.18, 32]} />
          <meshStandardMaterial 
            color="#1a1a1a" 
            metalness={0.85} 
            roughness={0.35}
            envMapIntensity={1.1}
          />
        </mesh>
        {/* Encoder disk with markers */}
        <mesh position={[0, 0.16, 0]} castShadow>
          <cylinderGeometry args={[0.19, 0.19, 0.02, 64]} />
          <meshStandardMaterial 
            color="#fbbf24" 
            metalness={0.4} 
            roughness={0.6}
            emissive="#fbbf24"
            emissiveIntensity={0.2}
          />
        </mesh>
        {/* Encoder markers */}
        {[...Array(12)].map((_, i) => {
          const angle = (i * 30 * Math.PI) / 180
          return (
            <mesh 
              key={`enc-${i}`}
              position={[
                Math.cos(angle) * 0.16,
                0.17,
                Math.sin(angle) * 0.16
              ]}
              castShadow
            >
              <boxGeometry args={[0.02, 0.01, 0.03]} />
              <meshStandardMaterial color="#1a1a1a" metalness={0.9} roughness={0.2} />
            </mesh>
          )
        })}
        {/* Cooling vents */}
        {[0, 120, 240].map((angle) => (
          <mesh 
            key={`vent-${angle}`}
            position={[
              Math.cos((angle * Math.PI) / 180) * 0.26,
              0.08,
              Math.sin((angle * Math.PI) / 180) * 0.26
            ]}
            rotation={[0, (angle * Math.PI) / 180, 0]}
            castShadow
          >
            <boxGeometry args={[0.03, 0.12, 0.01]} />
            <meshStandardMaterial color="#1a1a1a" metalness={0.3} roughness={0.8} />
          </mesh>
        ))}

        {/* Connecting piece from base to shoulder with hydraulic detail */}
        <mesh position={[0, 0.4, 0]} castShadow>
          <cylinderGeometry args={[0.15, 0.15, 0.3, 16]} />
          <meshStandardMaterial 
            color="#3a4556" 
            metalness={0.85} 
            roughness={0.25}
            envMapIntensity={1.2}
          />
        </mesh>
        {/* Hydraulic pistons */}
        {[-0.15, 0.15].map((xOffset) => (
          <mesh key={xOffset} position={[xOffset, 0.4, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.03, 0.03, 0.25, 16]} />
            <meshStandardMaterial 
              color="#cbd5e1" 
              metalness={0.95} 
              roughness={0.15}
              envMapIntensity={1.5}
            />
          </mesh>
        ))}

        {/* Shoulder Group - Rotates around Z axis at shoulder joint */}
        <group ref={shoulderRef} position={[0, 0.55, 0]}>
          {/* Carbon emission indicator for shoulder */}
          <CarbonIndicator joint="shoulder" position={[0, 1.0, 0.35]} />
          
          {/* Shoulder Arm Segment - Industrial design */}
          <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.22, 1.0, 0.22]} />
            <meshStandardMaterial 
              color="#475569" 
              metalness={0.85} 
              roughness={0.3}
              envMapIntensity={1.3}
              emissive="#1e293b"
              emissiveIntensity={0.03}
            />
          </mesh>
          {/* Reinforcement plates */}
          {[0.25, 0.5, 0.75].map((yPos) => (
            <mesh key={yPos} position={[0, yPos, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.24, 0.05, 0.24]} />
              <meshStandardMaterial 
                color="#1e293b" 
                metalness={0.9} 
                roughness={0.25}
                envMapIntensity={1.4}
              />
            </mesh>
          ))}
          {/* Main cable conduit */}
          <mesh position={[0.14, 0.5, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.02, 0.02, 0.95, 16]} />
            <meshStandardMaterial 
              color="#1a1a1a" 
              metalness={0.5} 
              roughness={0.6}
              envMapIntensity={0.8}
            />
          </mesh>
          {/* Secondary cable bundle */}
          <mesh position={[-0.14, 0.5, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.015, 0.015, 0.95, 12]} />
            <meshStandardMaterial color="#374151" metalness={0.4} roughness={0.7} />
          </mesh>
          {/* Cable connectors */}
          {[0.2, 0.6].map((yPos) => (
            <mesh key={`conn-${yPos}`} position={[0.14, yPos, 0]} castShadow>
              <cylinderGeometry args={[0.03, 0.03, 0.04, 16]} />
              <meshStandardMaterial 
                color="#fbbf24" 
                metalness={0.7} 
                roughness={0.3}
                emissive="#b45309"
                emissiveIntensity={0.15}
              />
            </mesh>
          ))}
          {/* Protective bellows sections */}
          {[0.3, 0.45, 0.6, 0.75].map((yPos) => (
            <mesh key={`bellow-${yPos}`} position={[0, yPos, 0]} castShadow>
              <torusGeometry args={[0.12, 0.015, 12, 24]} />
              <meshStandardMaterial 
                color="#1a1a1a" 
                metalness={0.2} 
                roughness={0.9}
              />
            </mesh>
          ))}

          {/* Shoulder Joint Sphere with housing */}
          <mesh position={[0, 1.0, 0]} castShadow>
            <sphereGeometry args={[0.22, 32, 32]} />
            <meshStandardMaterial 
              color={statusColor} 
              emissive={carbonSimulating ? getEmissionColor(jointPowerUsage.shoulder) : statusColor} 
              emissiveIntensity={carbonSimulating ? 0.4 + getEmissionIntensity(jointPowerUsage.shoulder) * 0.6 : 0.4}
              metalness={0.5}
              roughness={0.5}
            />
          </mesh>
          {/* Joint protective cover */}
          <mesh position={[0, 1.0, 0]} castShadow>
            <cylinderGeometry args={[0.25, 0.25, 0.12, 32]} />
            <meshStandardMaterial 
              color="#2d3748" 
              metalness={0.8} 
              roughness={0.3}
              transparent={true}
              opacity={0.9}
            />
          </mesh>

          {/* Elbow Group - Rotates around Z axis at elbow joint */}
          <group ref={elbowRef} position={[0, 1.0, 0]}>
            {/* Carbon emission indicator for elbow */}
            <CarbonIndicator joint="elbow" position={[0, 1.0, 0.3]} />
            
            {/* Elbow Arm Segment - Tapered design */}
            <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.19, 1.0, 0.19]} />
              <meshStandardMaterial 
                color="#5a6c7d" 
                metalness={0.8} 
                roughness={0.3}
                envMapIntensity={1.2}
              />
            </mesh>
            {/* Reinforcement rings with sensors */}
            {[0.2, 0.8].map((yPos) => (
              <group key={yPos}>
                <mesh position={[0, yPos, 0]} castShadow receiveShadow>
                  <cylinderGeometry args={[0.11, 0.11, 0.04, 32]} />
                  <meshStandardMaterial 
                    color="#2d3748" 
                    metalness={0.9} 
                    roughness={0.25}
                    envMapIntensity={1.3}
                  />
                </mesh>
                {/* Strain gauge sensors */}
                {[0, 90, 180, 270].map((angle) => (
                  <mesh 
                    key={`strain-${angle}`}
                    position={[
                      Math.cos((angle * Math.PI) / 180) * 0.11,
                      yPos,
                      Math.sin((angle * Math.PI) / 180) * 0.11
                    ]}
                    rotation={[0, (angle * Math.PI) / 180, 0]}
                    castShadow
                  >
                    <boxGeometry args={[0.025, 0.015, 0.005]} />
                    <meshStandardMaterial 
                      color="#10b981" 
                      metalness={0.6} 
                      roughness={0.4}
                      emissive="#059669"
                      emissiveIntensity={0.3}
                    />
                  </mesh>
                ))}
              </group>
            ))}
            {/* Pneumatic tubes */}
            <mesh position={[-0.12, 0.5, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.015, 0.015, 0.95, 16]} />
              <meshStandardMaterial 
                color="#dc2626" 
                metalness={0.6} 
                roughness={0.3}
                envMapIntensity={1.1}
                emissive="#991b1b"
                emissiveIntensity={0.1}
              />
            </mesh>
            <mesh position={[0.12, 0.5, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.015, 0.015, 0.95, 16]} />
              <meshStandardMaterial 
                color="#2563eb" 
                metalness={0.6} 
                roughness={0.3}
                envMapIntensity={1.1}
                emissive="#1e40af"
                emissiveIntensity={0.1}
              />
            </mesh>

            {/* Elbow Joint Sphere with enhanced detail */}
            <mesh position={[0, 1.0, 0]} castShadow receiveShadow>
              <sphereGeometry args={[0.2, 64, 64]} />
              <meshPhysicalMaterial 
                color={statusColor} 
                emissive={carbonSimulating ? getEmissionColor(jointPowerUsage.elbow) : statusColor} 
                emissiveIntensity={carbonSimulating ? 0.5 + getEmissionIntensity(jointPowerUsage.elbow) * 0.5 : 0.5}
                metalness={0.5}
                roughness={0.3}
                clearcoat={1.0}
                clearcoatRoughness={0.1}
                envMapIntensity={1.5}
              />
            </mesh>
            {/* Joint cover ring */}
            <mesh position={[0, 1.0, 0]} castShadow>
              <torusGeometry args={[0.21, 0.03, 16, 32]} />
              <meshStandardMaterial color="#1a1a1a" metalness={0.95} roughness={0.2} />
            </mesh>

            {/* Wrist Roll Group - Rotates around X axis */}
            <group ref={wristRollRef} position={[0, 1.0, 0]}>
              {/* Carbon emission indicator for wrist roll */}
              <CarbonIndicator joint="wristRoll" position={[0.2, 0.4, 0]} />
              
              {/* Wrist Roll Segment - Precision component */}
              <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[0.09, 0.07, 0.4, 24]} />
                <meshStandardMaterial 
                  color="#6b7c8d" 
                  metalness={0.85} 
                  roughness={0.2}
                  envMapIntensity={1.3}
                />
              </mesh>
              {/* Wiring harness */}
              <mesh position={[0, 0.2, 0]} castShadow>
                <torusGeometry args={[0.085, 0.01, 8, 24]} />
                <meshStandardMaterial color="#1a1a1a" metalness={0.4} roughness={0.7} />
              </mesh>
              {/* Rotation markers with LEDs */}
              {[0, 90, 180, 270].map((angle) => (
                <group key={angle}>
                  <mesh 
                    position={[
                      Math.cos((angle * Math.PI) / 180) * 0.09,
                      0.38,
                      Math.sin((angle * Math.PI) / 180) * 0.09
                    ]}
                    castShadow
                  >
                    <boxGeometry args={[0.01, 0.02, 0.01]} />
                    <meshStandardMaterial color="#fbbf24" metalness={0.3} roughness={0.6} />
                  </mesh>
                  {/* Status LED */}
                  <mesh 
                    position={[
                      Math.cos((angle * Math.PI) / 180) * 0.095,
                      0.35,
                      Math.sin((angle * Math.PI) / 180) * 0.095
                    ]}
                  >
                    <sphereGeometry args={[0.005, 12, 12]} />
                    <meshStandardMaterial 
                      color="#22c55e" 
                      emissive="#22c55e" 
                      emissiveIntensity={1.0}
                      metalness={0.1}
                      roughness={0.2}
                    />
                  </mesh>
                </group>
              ))}
              {/* Circuit board compartment */}
              <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
                <boxGeometry args={[0.12, 0.08, 0.12]} />
                <meshStandardMaterial 
                  color="#1a1a1a" 
                  metalness={0.85} 
                  roughness={0.3}
                  envMapIntensity={1.1}
                />
              </mesh>
              {/* PCB access panel */}
              <mesh position={[0, 0.25, 0.061]} castShadow>
                <boxGeometry args={[0.1, 0.06, 0.002]} />
                <meshStandardMaterial 
                  color="#065f46" 
                  metalness={0.3} 
                  roughness={0.7}
                />
              </mesh>

              {/* Wrist Pitch Group - Rotates around Z axis */}
              <group ref={wristPitchRef} position={[0, 0.4, 0]}>
                {/* Carbon emission indicator for wrist pitch */}
                <CarbonIndicator joint="wristPitch" position={[0.2, 0.3, 0]} />
                
                {/* Wrist Pitch Segment - Compact actuator */}
                <mesh position={[0, 0.15, 0]} castShadow receiveShadow>
                  <boxGeometry args={[0.13, 0.3, 0.13]} />
                  <meshStandardMaterial 
                    color="#7b8c9d" 
                    metalness={0.85} 
                    roughness={0.25}
                    envMapIntensity={1.25}
                  />
                </mesh>
                {/* Sensor band with pressure sensors */}
                <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
                  <boxGeometry args={[0.14, 0.03, 0.14]} />
                  <meshStandardMaterial 
                    color="#1a1a1a" 
                    metalness={0.9} 
                    roughness={0.3}
                    envMapIntensity={1.2}
                  />
                </mesh>
                {/* Pressure sensors */}
                {[45, 135, 225, 315].map((angle) => (
                  <mesh 
                    key={`pressure-${angle}`}
                    position={[
                      Math.cos((angle * Math.PI) / 180) * 0.06,
                      0.25,
                      Math.sin((angle * Math.PI) / 180) * 0.06
                    ]}
                    castShadow
                  >
                    <cylinderGeometry args={[0.008, 0.008, 0.032, 16]} />
                    <meshStandardMaterial 
                      color="#3b82f6" 
                      metalness={0.8} 
                      roughness={0.2}
                      emissive="#1d4ed8"
                      emissiveIntensity={0.2}
                    />
                  </mesh>
                ))}
                {/* Emergency stop button */}
                <mesh position={[0, 0.28, 0.08]} castShadow>
                  <cylinderGeometry args={[0.02, 0.02, 0.015, 24]} />
                  <meshStandardMaterial 
                    color="#dc2626" 
                    metalness={0.4} 
                    roughness={0.5}
                    emissive="#991b1b"
                    emissiveIntensity={0.3}
                  />
                </mesh>

                {/* Wrist Yaw Group - Rotates around Y axis */}
                <group ref={wristYawRef} position={[0, 0.3, 0]}>
                  {/* Carbon emission indicator for wrist yaw */}
                  <CarbonIndicator joint="wristYaw" position={[0, 0.2, 0.2]} />
                  
                  {/* Wrist Yaw Segment - Precision bearing */}
                  <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
                    <cylinderGeometry args={[0.11, 0.09, 0.2, 24]} />
                    <meshStandardMaterial 
                      color="#8b9aab" 
                      metalness={0.9} 
                      roughness={0.2}
                      envMapIntensity={1.4}
                    />
                  </mesh>
                  {/* Mounting flange with quick-change system */}
                  <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
                    <cylinderGeometry args={[0.12, 0.12, 0.04, 32]} />
                    <meshStandardMaterial 
                      color="#2d3748" 
                      metalness={0.85} 
                      roughness={0.3}
                      envMapIntensity={1.3}
                    />
                  </mesh>
                  {/* Quick-change locating pins */}
                  {[0, 120, 240].map((angle) => (
                    <mesh 
                      key={`pin-${angle}`}
                      position={[
                        Math.cos((angle * Math.PI) / 180) * 0.09,
                        0.18,
                        Math.sin((angle * Math.PI) / 180) * 0.09
                      ]}
                      castShadow
                    >
                      <cylinderGeometry args={[0.008, 0.008, 0.045, 16]} />
                      <meshStandardMaterial 
                        color="#e5e7eb" 
                        metalness={0.95} 
                        roughness={0.15}
                        envMapIntensity={1.5}
                      />
                    </mesh>
                  ))}
                  {/* Pneumatic connectors */}
                  {[60, 180, 300].map((angle) => (
                    <group key={`pneum-${angle}`}>
                      <mesh 
                        position={[
                          Math.cos((angle * Math.PI) / 180) * 0.11,
                          0.195,
                          Math.sin((angle * Math.PI) / 180) * 0.11
                        ]}
                        castShadow
                      >
                        <cylinderGeometry args={[0.01, 0.012, 0.02, 16]} />
                        <meshStandardMaterial 
                          color="#fbbf24" 
                          metalness={0.8} 
                          roughness={0.25}
                        />
                      </mesh>
                    </group>
                  ))}

                  {/* End Effector Joint - Tool mount */}
                  <mesh position={[0, 0.2, 0]} castShadow>
                    <sphereGeometry args={[0.13, 24, 24]} />
                    <meshStandardMaterial 
                      color={statusColor} 
                      emissive={carbonSimulating ? getEmissionColor(jointPowerUsage.wristYaw) : statusColor} 
                      emissiveIntensity={carbonSimulating ? 0.3 + getEmissionIntensity(jointPowerUsage.wristYaw) * 0.4 : 0.3}
                      metalness={0.7}
                      roughness={0.3}
                    />
                  </mesh>
                  {/* LED indicator ring */}
                  <mesh position={[0, 0.2, 0]}>
                    <torusGeometry args={[0.135, 0.01, 12, 32]} />
                    <meshStandardMaterial 
                      color={statusColor} 
                      emissive={statusColor} 
                      emissiveIntensity={0.8}
                    />
                  </mesh>

                  {/* Gripper - Parallel jaw design with sensors */}
                  <group position={[0, 0.3, 0]}>
                    {/* Gripper servo motor */}
                    <mesh position={[0, -0.02, 0]} castShadow receiveShadow>
                      <boxGeometry args={[0.08, 0.06, 0.08]} />
                      <meshStandardMaterial 
                        color="#1a1a1a" 
                        metalness={0.9} 
                        roughness={0.25}
                        envMapIntensity={1.3}
                      />
                    </mesh>
                    {/* Servo motor cooling fan */}
                    <mesh position={[0, -0.02, 0.041]} castShadow>
                      <cylinderGeometry args={[0.025, 0.025, 0.005, 8]} />
                      <meshStandardMaterial 
                        color="#374151" 
                        metalness={0.5} 
                        roughness={0.6}
                      />
                    </mesh>
                    {/* Left jaw with articulation */}
                    <mesh position={[-0.08, 0.1, 0]} castShadow receiveShadow>
                      <boxGeometry args={[0.05, 0.3, 0.09]} />
                      <meshStandardMaterial 
                        color="#94a3b8" 
                        metalness={0.85} 
                        roughness={0.25}
                        envMapIntensity={1.2}
                      />
                    </mesh>
                    {/* Left jaw grip pad with texture */}
                    <mesh position={[-0.06, 0.1, 0]} castShadow receiveShadow>
                      <boxGeometry args={[0.01, 0.25, 0.08]} />
                      <meshStandardMaterial 
                        color="#1a1a1a" 
                        metalness={0.1} 
                        roughness={0.95}
                      />
                    </mesh>
                    {/* Force sensors on left jaw */}
                    {[0.05, 0.15].map((yOffset) => (
                      <mesh key={`lforce-${yOffset}`} position={[-0.055, yOffset, 0]} castShadow>
                        <boxGeometry args={[0.008, 0.015, 0.015]} />
                        <meshStandardMaterial 
                          color="#3b82f6" 
                          metalness={0.7} 
                          roughness={0.3}
                          emissive="#2563eb"
                          emissiveIntensity={0.4}
                        />
                      </mesh>
                    ))}
                    {/* Finger joint pin */}
                    <mesh position={[-0.08, 0.24, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
                      <cylinderGeometry args={[0.008, 0.008, 0.06, 16]} />
                      <meshStandardMaterial 
                        color="#cbd5e1" 
                        metalness={0.95} 
                        roughness={0.15}
                      />
                    </mesh>
                    
                    {/* Right jaw with articulation */}
                    <mesh position={[0.08, 0.1, 0]} castShadow receiveShadow>
                      <boxGeometry args={[0.05, 0.3, 0.09]} />
                      <meshStandardMaterial 
                        color="#94a3b8" 
                        metalness={0.85} 
                        roughness={0.25}
                        envMapIntensity={1.2}
                      />
                    </mesh>
                    {/* Right jaw grip pad with texture */}
                    <mesh position={[0.06, 0.1, 0]} castShadow receiveShadow>
                      <boxGeometry args={[0.01, 0.25, 0.08]} />
                      <meshStandardMaterial 
                        color="#1a1a1a" 
                        metalness={0.1} 
                        roughness={0.95}
                      />
                    </mesh>
                    {/* Force sensors on right jaw */}
                    {[0.05, 0.15].map((yOffset) => (
                      <mesh key={`rforce-${yOffset}`} position={[0.055, yOffset, 0]} castShadow>
                        <boxGeometry args={[0.008, 0.015, 0.015]} />
                        <meshStandardMaterial 
                          color="#3b82f6" 
                          metalness={0.7} 
                          roughness={0.3}
                          emissive="#2563eb"
                          emissiveIntensity={0.4}
                        />
                      </mesh>
                    ))}
                    {/* Finger joint pin */}
                    <mesh position={[0.08, 0.24, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
                      <cylinderGeometry args={[0.008, 0.008, 0.06, 16]} />
                      <meshStandardMaterial 
                        color="#cbd5e1" 
                        metalness={0.95} 
                        roughness={0.15}
                      />
                    </mesh>
                    
                    {/* Gripper mounting bracket */}
                    <mesh position={[0, 0, 0]} castShadow receiveShadow>
                      <boxGeometry args={[0.18, 0.05, 0.1]} />
                      <meshStandardMaterial 
                        color="#475569" 
                        metalness={0.8} 
                        roughness={0.3}
                        envMapIntensity={1.2}
                      />
                    </mesh>
                    {/* Linear guide rails */}
                    {[-0.07, 0.07].map((xOffset) => (
                      <mesh key={`rail-${xOffset}`} position={[xOffset, 0.02, 0]} castShadow>
                        <boxGeometry args={[0.012, 0.008, 0.095]} />
                        <meshStandardMaterial 
                          color="#e5e7eb" 
                          metalness={0.95} 
                          roughness={0.1}
                          envMapIntensity={1.4}
                        />
                      </mesh>
                    ))}
                    {/* Cable routing channels */}
                    <mesh position={[0, 0.026, -0.052]} castShadow>
                      <boxGeometry args={[0.16, 0.004, 0.006]} />
                      <meshStandardMaterial 
                        color="#1a1a1a" 
                        metalness={0.3} 
                        roughness={0.8}
                      />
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
  
  // Carbon footprint simulation states
  const [carbonData, setCarbonData] = useState({
    totalCO2: 0, // kg CO2
    energyConsumed: 0, // kWh
    operatingTime: 0, // hours
    avgPower: 0, // watts
    carbonRate: 0.417, // US average kg CO2/kWh
    isSimulating: false,
    sessionStartTime: null as number | null,
  })
  const [jointPowerUsage, setJointPowerUsage] = useState<Record<keyof JointControls, number>>({
    base: 0,
    shoulder: 0,
    elbow: 0,
    wristRoll: 0,
    wristPitch: 0,
    wristYaw: 0,
  })
  const [jointCO2Emissions, setJointCO2Emissions] = useState<Record<keyof JointControls, number>>({
    base: 0,
    shoulder: 0,
    elbow: 0,
    wristRoll: 0,
    wristPitch: 0,
    wristYaw: 0,
  })
  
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

  // Use refs to store latest values without triggering effect re-runs
  const targetAnglesRef = useRef(targetAngles)
  const servoConfigsRef = useRef(servoConfigs)

  // Update refs whenever state changes
  useEffect(() => {
    targetAnglesRef.current = targetAngles
  }, [targetAngles])

  useEffect(() => {
    servoConfigsRef.current = servoConfigs
  }, [servoConfigs])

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

  // Carbon footprint simulation system
  useEffect(() => {
    if (!isPlaying || !carbonData.isSimulating) return

    const carbonInterval = setInterval(() => {
      setCarbonData((prev) => {
        const deltaTime = 0.05 / 3600 // Convert 50ms to hours
        const currentPower = Object.values(jointPowerUsage).reduce((sum, power) => sum + power, 0)
        const energyDelta = (currentPower / 1000) * deltaTime // Convert watts to kWh
        const co2Delta = energyDelta * prev.carbonRate
        
        return {
          ...prev,
          energyConsumed: prev.energyConsumed + energyDelta,
          totalCO2: prev.totalCO2 + co2Delta,
          operatingTime: prev.operatingTime + deltaTime,
          avgPower: currentPower,
        }
      })
      
      // Update per-joint CO2 emissions
      setJointCO2Emissions((prev) => {
        const deltaTime = 0.05 / 3600 // Convert 50ms to hours
        const newEmissions = { ...prev }
        Object.keys(jointPowerUsage).forEach((joint) => {
          const key = joint as keyof JointControls
          const power = jointPowerUsage[key]
          const energy = (power / 1000) * deltaTime // kWh
          const co2 = energy * carbonData.carbonRate
          newEmissions[key] = prev[key] + co2
        })
        return newEmissions
      })
    }, 50)

    return () => clearInterval(carbonInterval)
  }, [isPlaying, carbonData.isSimulating, jointPowerUsage, carbonData.carbonRate])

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
        const newPowerUsage: Record<keyof JointControls, number> = {
          base: 0,
          shoulder: 0,
          elbow: 0,
          wristRoll: 0,
          wristPitch: 0,
          wristYaw: 0,
        }
        let hasActiveMovement = false
        
        setCurrentTime((currentTime) => {
          Object.keys(servoConfigsRef.current).forEach((jointKey) => {
            const key = jointKey as keyof ServoConfigs
            const config = servoConfigsRef.current[key]
            const target = targetAnglesRef.current[key]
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
              
              // Calculate power consumption based on speed and load
              // Base power: 50W, Speed multiplier, Load factor based on joint
              const loadFactors = {
                base: 1.5,
                shoulder: 2.0,
                elbow: 1.8,
                wristRoll: 0.8,
                wristPitch: 0.6,
                wristYaw: 0.5,
              }
              const basePower = 50
              const speedFactor = Math.abs(moveAmount) / maxMove
              newPowerUsage[key] = basePower * loadFactors[key] * speedFactor
            } else if (Math.abs(diff) <= 0.5) {
              // Snap to target when very close to prevent wobbling
              newAngles[key] = target
              newPowerUsage[key] = 10 // Holding power
            } else {
              newPowerUsage[key] = 10 // Idle power
            }
          })
          
          // Update power usage for carbon calculation
          setJointPowerUsage(newPowerUsage)
          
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
  }, [isPlaying])

  const handleServoConfigChange = (
    joint: keyof ServoConfigs,
    field: keyof ServoMotorConfig,
    value: number
  ) => {
    // Update servo config with functional update to get latest state
    setServoConfigs((prev) => {
      const updated = {
        ...prev,
        [joint]: { ...prev[joint], [field]: value },
      }
      
      // Update ref immediately with new config
      servoConfigsRef.current = updated
      
      return updated
    })

    // Stop animation and reset for fresh start when parameters change
    setIsPlaying(false)
    setCurrentTime(0)
    setHasCompleted(false)

    // Auto-adjust target angle if it's outside the new DoF range
    if (field === "minAngle" || field === "maxAngle") {
      // Use setTimeout to ensure we're working with the updated servoConfigs state
      setTimeout(() => {
        setTargetAngles((prevTargets) => {
          const newTargets = { ...prevTargets }
          let hasChanges = false
          
          // Use the ref which has the latest values
          const currentConfigs = servoConfigsRef.current
          
          // Check all joints and clamp targets to their DoF ranges
          Object.keys(currentConfigs).forEach((jointKey) => {
            const key = jointKey as keyof ServoConfigs
            const config = currentConfigs[key]
            const currentTarget = prevTargets[key]
            
            // Clamp target to DoF range
            if (currentTarget < config.minAngle) {
              newTargets[key] = config.minAngle
              hasChanges = true
            } else if (currentTarget > config.maxAngle) {
              newTargets[key] = config.maxAngle
              hasChanges = true
            }
          })
          
          return hasChanges ? newTargets : prevTargets
        })
      }, 0)
    }
  }

  const handleTargetAngleChange = (joint: keyof JointControls, value: number[]) => {
    setTargetAngles((prev) => ({ ...prev, [joint]: value[0] }))
    // Stop animation and reset for fresh start when target changes
    setIsPlaying(false)
    setCurrentTime(0)
    setHasCompleted(false)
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
    // Generate random angles within current DoF constraints
    const randomAngles = {
      base: Math.random() * (servoConfigs.base.maxAngle - servoConfigs.base.minAngle) + servoConfigs.base.minAngle,
      shoulder: Math.random() * (servoConfigs.shoulder.maxAngle - servoConfigs.shoulder.minAngle) + servoConfigs.shoulder.minAngle,
      elbow: Math.random() * (servoConfigs.elbow.maxAngle - servoConfigs.elbow.minAngle) + servoConfigs.elbow.minAngle,
      wristRoll: Math.random() * (servoConfigs.wristRoll.maxAngle - servoConfigs.wristRoll.minAngle) + servoConfigs.wristRoll.minAngle,
      wristPitch: Math.random() * (servoConfigs.wristPitch.maxAngle - servoConfigs.wristPitch.minAngle) + servoConfigs.wristPitch.minAngle,
      wristYaw: Math.random() * (servoConfigs.wristYaw.maxAngle - servoConfigs.wristYaw.minAngle) + servoConfigs.wristYaw.minAngle,
    }
    setTargetAngles(randomAngles)
    // Stop animation and reset for fresh start
    setIsPlaying(false)
    setCurrentTime(0)
    setHasCompleted(false)
  }

  const handlePlay = () => {
    setCurrentTime(0)
    setHasCompleted(false)
    setIsPlaying(true)
    
    // Start carbon simulation if enabled
    if (carbonData.isSimulating && !carbonData.sessionStartTime) {
      setCarbonData((prev) => ({
        ...prev,
        sessionStartTime: Date.now(),
      }))
    }
  }

  const toggleCarbonSimulation = () => {
    setCarbonData((prev) => {
      if (prev.isSimulating) {
        // Stop simulation
        return {
          ...prev,
          isSimulating: false,
          sessionStartTime: null,
        }
      } else {
        // Start simulation
        return {
          ...prev,
          isSimulating: true,
          sessionStartTime: isPlaying ? Date.now() : null,
        }
      }
    })
  }

  const resetCarbonData = () => {
    setCarbonData({
      totalCO2: 0,
      energyConsumed: 0,
      operatingTime: 0,
      avgPower: 0,
      carbonRate: 0.417,
      isSimulating: carbonData.isSimulating,
      sessionStartTime: null,
    })
    setJointPowerUsage({
      base: 0,
      shoulder: 0,
      elbow: 0,
      wristRoll: 0,
      wristPitch: 0,
      wristYaw: 0,
    })
    setJointCO2Emissions({
      base: 0,
      shoulder: 0,
      elbow: 0,
      wristRoll: 0,
      wristPitch: 0,
      wristYaw: 0,
    })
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
          <Canvas 
            shadows="soft" 
            dpr={[1, 2]} 
            camera={{ position: [5, 4, 5], fov: 50 }}
            gl={{
              antialias: true,
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.2
            }}
          >
            <PerspectiveCamera makeDefault position={[5, 4, 5]} />
            <OrbitControls
              enablePan={true}
              enableZoom={true}
              enableRotate={true}
              minDistance={3}
              maxDistance={12}
              maxPolarAngle={Math.PI / 2}
            />

            {/* Lighting - Enhanced PBR setup */}
            <ambientLight intensity={0.3} color="#ffffff" />
            <hemisphereLight
              args={["#87ceeb", "#1a1a1a", 0.5]}
              position={[0, 10, 0]}
            />
            <directionalLight
              position={[8, 10, 6]}
              intensity={2.0}
              castShadow
              shadow-mapSize={[4096, 4096]}
              shadow-camera-far={50}
              shadow-camera-left={-10}
              shadow-camera-right={10}
              shadow-camera-top={10}
              shadow-camera-bottom={-10}
              shadow-bias={-0.0001}
              shadow-normalBias={0.02}
            />
            <spotLight 
              position={[-5, 8, 3]} 
              angle={0.4} 
              penumbra={0.8} 
              intensity={1.5}
              color="#ffffff"
              castShadow
              shadow-mapSize={[2048, 2048]}
            />
            <pointLight position={[0, 8, 0]} intensity={0.4} color="#fef3c7" />
            <pointLight position={[5, 3, -5]} intensity={0.3} color="#93c5fd" />

            {/* Environment */}
            <Environment preset="warehouse" />

            {/* Ground */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.3, 0]} receiveShadow>
              <planeGeometry args={[20, 20]} />
              <meshStandardMaterial 
                color="#0a0a0a" 
                metalness={0.05} 
                roughness={0.9}
                envMapIntensity={0.3}
              />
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
                jointPowerUsage={jointPowerUsage}
                jointCO2Emissions={jointCO2Emissions}
                carbonSimulating={carbonData.isSimulating}
                isPlaying={isPlaying}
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

            {/* Carbon Footprint Simulation */}
            <Card className={carbonData.isSimulating ? "border-green-500" : ""}>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83" />
                  </svg>
                  Carbon Footprint Simulation
                  {carbonData.isSimulating && (
                    <Badge variant="outline" className="ml-auto">
                      <span className="animate-pulse">●</span>
                      <span className="ml-1">Active</span>
                    </Badge>
                  )}
                </CardTitle>
                <CardDescription>Real-time CO₂ emissions tracking</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-2">
                  <Button
                    variant={carbonData.isSimulating ? "destructive" : "default"}
                    size="sm"
                    onClick={toggleCarbonSimulation}
                    className="flex-1"
                  >
                    {carbonData.isSimulating ? "Stop Simulation" : "Start Simulation"}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={resetCarbonData}
                    disabled={carbonData.totalCO2 === 0}
                  >
                    <RotateCcw className="h-4 w-4" />
                  </Button>
                </div>

                {/* CO2 Emissions Display */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs text-muted-foreground">Total CO₂ Emissions</Label>
                    <span className="text-2xl font-bold text-green-600">
                      {carbonData.totalCO2.toFixed(4)} kg
                    </span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2">
                    <div
                      className="bg-gradient-to-r from-green-500 to-emerald-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${Math.min((carbonData.totalCO2 / 0.1) * 100, 100)}%` }}
                    />
                  </div>
                </div>

                {/* Metrics Grid */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1 p-3 bg-muted/50 rounded-lg">
                    <Label className="text-xs text-muted-foreground">Energy Used</Label>
                    <div className="text-lg font-semibold">
                      {carbonData.energyConsumed.toFixed(4)} kWh
                    </div>
                  </div>
                  <div className="space-y-1 p-3 bg-muted/50 rounded-lg">
                    <Label className="text-xs text-muted-foreground">Avg Power</Label>
                    <div className="text-lg font-semibold">
                      {carbonData.avgPower.toFixed(1)} W
                    </div>
                  </div>
                  <div className="space-y-1 p-3 bg-muted/50 rounded-lg">
                    <Label className="text-xs text-muted-foreground">Operating Time</Label>
                    <div className="text-lg font-semibold">
                      {(carbonData.operatingTime * 60).toFixed(2)} min
                    </div>
                  </div>
                  <div className="space-y-1 p-3 bg-muted/50 rounded-lg">
                    <Label className="text-xs text-muted-foreground">CO₂ Rate</Label>
                    <div className="text-lg font-semibold">
                      {carbonData.carbonRate} kg/kWh
                    </div>
                  </div>
                </div>

                {/* Joint Power Consumption & CO2 Emissions */}
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Joint Power & CO₂ Emissions</Label>
                  <div className="space-y-2">
                    {Object.entries(jointPowerUsage).map(([joint, power]) => {
                      const co2 = jointCO2Emissions[joint as keyof JointControls]
                      const emissionColor = power > 100 ? 'from-red-500 to-red-600' : power > 50 ? 'from-orange-500 to-amber-500' : power > 10 ? 'from-green-500 to-emerald-500' : 'from-gray-500 to-gray-600'
                      return (
                        <div key={joint} className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs w-20 text-muted-foreground capitalize font-medium">
                              {joint}
                            </span>
                            <div className="flex-1 bg-muted rounded-full h-2">
                              <div
                                className={`bg-gradient-to-r ${emissionColor} h-2 rounded-full transition-all duration-200`}
                                style={{ width: `${Math.min((power / 150) * 100, 100)}%` }}
                              />
                            </div>
                            <span className="text-xs font-mono w-12 text-right">
                              {power.toFixed(1)}W
                            </span>
                          </div>
                          <div className="flex items-center justify-end gap-2 pl-24">
                            <span className="text-[10px] text-muted-foreground">
                              CO₂:
                            </span>
                            <span className="text-[10px] font-mono font-semibold text-green-600 dark:text-green-400">
                              {co2.toFixed(4)} kg
                            </span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* Environmental Impact */}
                <div className="p-3 bg-green-500/10 border border-green-500/20 rounded-lg space-y-1">
                  <div className="text-xs font-medium text-green-700 dark:text-green-400">
                    Environmental Impact
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Equivalent to {(carbonData.totalCO2 * 4.5).toFixed(2)} km driven in a car
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {(carbonData.totalCO2 * 0.021).toFixed(3)} trees needed to offset
                  </div>
                </div>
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
