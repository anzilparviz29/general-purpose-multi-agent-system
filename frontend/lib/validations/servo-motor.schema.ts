import { z } from "zod"

/**
 * Zod schema for Servo Motor validation
 * Provides client-side validation with detailed error messages
 */
export const servoMotorSchema = z.object({
  // Required fields
  motorId: z
    .string()
    .min(1, "Motor ID is required")
    .min(3, "Motor ID must be at least 3 characters")
    .max(50, "Motor ID must not exceed 50 characters")
    .trim(),

  motorName: z
    .string()
    .min(1, "Motor name is required")
    .min(3, "Motor name must be at least 3 characters")
    .max(100, "Motor name must not exceed 100 characters")
    .trim(),

  roboticArmId: z
    .string()
    .min(1, "Robotic arm is required")
    .trim(),

  jointPosition: z
    .string()
    .min(1, "Joint position is required")
    .regex(/^J[1-6]$/, "Joint position must be in format J1-J6")
    .trim(),

  model: z
    .string()
    .min(1, "Model is required")
    .min(2, "Model must be at least 2 characters")
    .max(100, "Model must not exceed 100 characters")
    .trim(),

  // Optional fields
  manufacturer: z
    .string()
    .min(2, "Manufacturer must be at least 2 characters")
    .max(100, "Manufacturer must not exceed 100 characters")
    .optional()
    .or(z.literal(""))
    .transform(val => val === "" ? undefined : val),

  maxTorque: z
    .string()
    .optional()
    .transform(val => val === "" ? undefined : val)
    .refine((val) => {
      if (val === undefined) return true
      const num = parseFloat(val)
      return !isNaN(num) && num > 0
    }, "Max torque must be a positive number")
    .refine((val) => {
      if (val === undefined) return true
      const num = parseFloat(val)
      return num >= 0.1 && num <= 1000
    }, "Max torque must be between 0.1 Nm and 1,000 Nm"),

  maxSpeed: z
    .string()
    .optional()
    .transform(val => val === "" ? undefined : val)
    .refine((val) => {
      if (val === undefined) return true
      const num = parseFloat(val)
      return !isNaN(num) && num > 0
    }, "Max speed must be a positive number")
    .refine((val) => {
      if (val === undefined) return true
      const num = parseFloat(val)
      return num >= 1 && num <= 10000
    }, "Max speed must be between 1 RPM and 10,000 RPM"),

  ratedVoltage: z
    .string()
    .optional()
    .refine((val) => {
      if (!val || val === "") return true
      return /^\d+(\.\d+)?\s*V?$/i.test(val)
    }, "Voltage must be a number optionally followed by 'V' (e.g., 24V)")
    .transform(val => val === "" ? undefined : val),

  ratedCurrent: z
    .string()
    .optional()
    .refine((val) => {
      if (!val || val === "") return true
      return /^\d+(\.\d+)?\s*A?$/i.test(val)
    }, "Current must be a number optionally followed by 'A' (e.g., 3.5A)")
    .transform(val => val === "" ? undefined : val),

  encoderResolution: z
    .string()
    .optional()
    .refine((val) => {
      if (!val || val === "") return true
      return /^\d+(\s*ppr)?$/i.test(val)
    }, "Encoder resolution must be a number optionally followed by 'ppr' (e.g., 4096 ppr)")
    .transform(val => val === "" ? undefined : val),

  gearRatio: z
    .string()
    .optional()
    .refine((val) => {
      if (!val || val === "") return true
      return /^\d+:\d+$/.test(val)
    }, "Gear ratio must be in format X:Y (e.g., 100:1)")
    .transform(val => val === "" ? undefined : val),

  serialNumber: z
    .string()
    .min(5, "Serial number must be at least 5 characters")
    .max(100, "Serial number must not exceed 100 characters")
    .optional()
    .transform(val => val === "" ? undefined : val),

  installationDate: z
    .string()
    .optional()
    .refine((date) => {
      if (!date || date === "") return true
      const d = new Date(date)
      return !isNaN(d.getTime())
    }, "Invalid date format")
    .refine((date) => {
      if (!date || date === "") return true
      const d = new Date(date)
      const today = new Date()
      return d <= today
    }, "Installation date cannot be in the future")
    .transform(val => val === "" ? undefined : val),

  notes: z
    .string()
    .max(1000, "Notes must not exceed 1,000 characters")
    .optional()
    .transform(val => val === "" ? undefined : val),
})

export type ServoMotorFormData = z.infer<typeof servoMotorSchema>
