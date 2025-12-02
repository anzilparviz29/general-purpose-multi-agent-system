// 🎯 SIDE-BY-SIDE COMPARISON
// See how the same dialog can be used for different purposes

import { DynamicFormDialog } from "@/components/dynamic-form-dialog"
import { roboticArmFormConfig, servoMotorFormConfig } from "@/components/form-configs"

// ===============================================
// ROBOTIC ARM DIALOG
// ===============================================
export function RoboticArmDialog() {
  const handleSubmit = async (formData: Record<string, string>) => {
    console.log("Robotic Arm Data:", {
      name: formData.name,              // "Assembly Arm Alpha"
      armId: formData.armId,            // "RA-01"
      line: formData.line,              // "Line A - Assembly"
      model: formData.model,            // "ABB IRB 6700"
      manufacturer: formData.manufacturer,
      serialNumber: formData.serialNumber,
      installationDate: formData.installationDate,
      specifications: formData.specifications
    })
    
    // Make API call
    await fetch('/api/robotic-arms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    })
  }

  return (
    <DynamicFormDialog 
      config={roboticArmFormConfig} 
      onSubmit={handleSubmit} 
    />
  )
}

// ===============================================
// SERVO MOTOR DIALOG (Same component, different config!)
// ===============================================
export function ServoMotorDialog() {
  const handleSubmit = async (formData: Record<string, string>) => {
    console.log("Servo Motor Data:", {
      motorId: formData.motorId,        // "SM-001"
      motorName: formData.motorName,    // "Joint 1 Servo"
      roboticArmId: formData.roboticArmId, // "RA-01"
      jointPosition: formData.jointPosition, // "J1"
      model: formData.model,            // "Yaskawa SGM7G"
      manufacturer: formData.manufacturer,
      ratedPower: formData.ratedPower,  // "750"
      ratedTorque: formData.ratedTorque, // "2.39"
      maxSpeed: formData.maxSpeed,      // "3000"
      serialNumber: formData.serialNumber,
      installationDate: formData.installationDate,
      notes: formData.notes
    })
    
    // Make API call
    await fetch('/api/servo-motors', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    })
  }

  return (
    <DynamicFormDialog 
      config={servoMotorFormConfig} 
      onSubmit={handleSubmit} 
    />
  )
}

// ===============================================
// SIDE-BY-SIDE USAGE
// ===============================================
export function DashboardWithBothDialogs() {
  const handleAddArm = (data: Record<string, string>) => {
    console.log("Adding Robotic Arm:", data)
  }

  const handleAddMotor = (data: Record<string, string>) => {
    console.log("Adding Servo Motor:", data)
  }

  return (
    <div className="space-y-8">
      {/* Section 1: Robotic Arms */}
      <div>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold">Robotic Arms</h2>
          <DynamicFormDialog 
            config={roboticArmFormConfig} 
            onSubmit={handleAddArm} 
          />
        </div>
        {/* Robotic arms list/grid here */}
      </div>

      {/* Section 2: Servo Motors */}
      <div>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold">Servo Motors</h2>
          <DynamicFormDialog 
            config={servoMotorFormConfig} 
            onSubmit={handleAddMotor} 
          />
        </div>
        {/* Servo motors list/grid here */}
      </div>
    </div>
  )
}

// ===============================================
// THE MAGIC: Same Component, Different Results! ✨
// ===============================================

/*
  🎯 Key Points:
  
  1. ONE component: DynamicFormDialog
  2. TWO configs: roboticArmFormConfig, servoMotorFormConfig
  3. INFINITE possibilities: Create any form type
  
  The component automatically:
  ✅ Renders correct fields
  ✅ Handles validation
  ✅ Shows proper icons
  ✅ Uses correct labels
  ✅ Manages form state
  ✅ Calls your submit handler
  
  You just:
  1. Pick a config (or create one)
  2. Pass it to the component
  3. Done! 🎉
*/
