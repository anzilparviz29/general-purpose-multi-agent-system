import { Bot, Cpu, Plus } from "lucide-react"
import { DynamicFormDialogConfig } from "./dynamic-form-dialog"

// Robotic Arm Form Configuration
export const roboticArmFormConfig: DynamicFormDialogConfig = {
  title: "Add New Robotic Arm",
  description: "Enter the details for the new robotic arm to add it to your production line",
  icon: Bot,
  defaultTriggerLabel: "Add Robotic Arm",
  submitLabel: "Add Robotic Arm",
  fields: [
    {
      name: "name",
      label: "Arm Name",
      type: "text",
      placeholder: "e.g., Assembly Arm Alpha",
      required: true,
    },
    {
      name: "armId",
      label: "Arm ID",
      type: "text",
      placeholder: "e.g., RA-01",
      required: true,
    },
    {
      name: "line",
      label: "Production Line",
      type: "select",
      required: true,
      options: [
        { value: "Line A - Assembly", label: "Line A - Assembly" },
        { value: "Line B - Welding", label: "Line B - Welding" },
        { value: "Line C - Packaging", label: "Line C - Packaging" },
        { value: "Line D - Quality Check", label: "Line D - Quality Check" },
      ],
    },
    {
      name: "model",
      label: "Model",
      type: "text",
      placeholder: "e.g., ABB IRB 6700",
      required: true,
    },
    {
      name: "manufacturer",
      label: "Manufacturer",
      type: "text",
      placeholder: "e.g., ABB Robotics",
      required: false,
    },
    {
      name: "serialNumber",
      label: "Serial Number",
      type: "text",
      placeholder: "e.g., SN-2025-001234",
      required: false,
    },
    {
      name: "installationDate",
      label: "Installation Date",
      type: "date",
      required: false,
    },
    {
      name: "specifications",
      label: "Specifications / Notes",
      type: "textarea",
      placeholder: "Enter technical specifications, operating conditions, or any additional notes...",
      required: false,
      rows: 4,
    },
  ],
}

// Servo Motor Form Configuration
export const servoMotorFormConfig: DynamicFormDialogConfig = {
  title: "Add New Servo Motor",
  description: "Enter the details for the new servo motor to register it in the system",
  icon: Cpu,
  defaultTriggerLabel: "Add Servo Motor",
  submitLabel: "Add Servo Motor",
  fields: [
    {
      name: "motorId",
      label: "Motor ID",
      type: "text",
      placeholder: "e.g., SM-001",
      required: true,
    },
    {
      name: "motorName",
      label: "Motor Name",
      type: "text",
      placeholder: "e.g., Joint 1 Servo",
      required: true,
    },
    {
      name: "roboticArmId",
      label: "Robotic Arm",
      type: "select",
      required: true,
      options: [
        { value: "RA-01", label: "Assembly Arm Alpha (RA-01)" },
        { value: "RA-03", label: "Assembly Arm Charlie (RA-03)" },
        { value: "RA-07", label: "Welding Arm Beta (RA-07)" },
        { value: "RA-12", label: "Packaging Arm Delta (RA-12)" },
        { value: "RA-15", label: "QC Arm Echo (RA-15)" },
        { value: "RA-21", label: "Assembly Arm Foxtrot (RA-21)" },
      ],
    },
    {
      name: "jointPosition",
      label: "Joint Position",
      type: "select",
      required: true,
      options: [
        { value: "J1", label: "Joint 1 (Base)" },
        { value: "J2", label: "Joint 2 (Shoulder)" },
        { value: "J3", label: "Joint 3 (Elbow)" },
        { value: "J4", label: "Joint 4 (Wrist 1)" },
        { value: "J5", label: "Joint 5 (Wrist 2)" },
        { value: "J6", label: "Joint 6 (Wrist 3)" },
      ],
    },
    {
      name: "model",
      label: "Motor Model",
      type: "text",
      placeholder: "e.g., Yaskawa SGM7G",
      required: true,
    },
    {
      name: "manufacturer",
      label: "Manufacturer",
      type: "text",
      placeholder: "e.g., Yaskawa",
      required: false,
    },
    {
      name: "ratedPower",
      label: "Rated Power (W)",
      type: "number",
      placeholder: "e.g., 750",
      required: false,
    },
    {
      name: "ratedTorque",
      label: "Rated Torque (Nm)",
      type: "number",
      placeholder: "e.g., 2.39",
      required: false,
    },
    {
      name: "maxSpeed",
      label: "Max Speed (RPM)",
      type: "number",
      placeholder: "e.g., 3000",
      required: false,
    },
    {
      name: "serialNumber",
      label: "Serial Number",
      type: "text",
      placeholder: "e.g., YSK-2025-5678",
      required: false,
    },
    {
      name: "installationDate",
      label: "Installation Date",
      type: "date",
      required: false,
    },
    {
      name: "notes",
      label: "Additional Notes",
      type: "textarea",
      placeholder: "Enter any additional information about the servo motor...",
      required: false,
      rows: 3,
    },
  ],
}

// You can easily add more configurations here
// Example: Sensor Form Configuration
export const sensorFormConfig: DynamicFormDialogConfig = {
  title: "Add New Sensor",
  description: "Register a new sensor for monitoring system parameters",
  icon: Plus,
  defaultTriggerLabel: "Add Sensor",
  submitLabel: "Add Sensor",
  fields: [
    {
      name: "sensorId",
      label: "Sensor ID",
      type: "text",
      placeholder: "e.g., SENS-001",
      required: true,
    },
    {
      name: "sensorType",
      label: "Sensor Type",
      type: "select",
      required: true,
      options: [
        { value: "temperature", label: "Temperature Sensor" },
        { value: "vibration", label: "Vibration Sensor" },
        { value: "pressure", label: "Pressure Sensor" },
        { value: "proximity", label: "Proximity Sensor" },
        { value: "current", label: "Current Sensor" },
      ],
    },
    {
      name: "location",
      label: "Location",
      type: "text",
      placeholder: "e.g., Motor Housing",
      required: true,
    },
    {
      name: "model",
      label: "Sensor Model",
      type: "text",
      placeholder: "e.g., PT100-RTD",
      required: false,
    },
    {
      name: "calibrationDate",
      label: "Last Calibration Date",
      type: "date",
      required: false,
    },
    {
      name: "notes",
      label: "Notes",
      type: "textarea",
      placeholder: "Additional information...",
      required: false,
      rows: 3,
    },
  ],
}
