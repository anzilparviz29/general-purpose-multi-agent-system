import { z } from "zod"
import { ArmStatus } from "../types/robotic-arm"

/**
 * Zod schema for Robotic Arm validation
 * Provides client-side validation with detailed error messages
 */
export const roboticArmSchema = z.object({
  // Required fields
  name: z
    .string()
    .min(1, "Arm name is required")
    .min(3, "Arm name must be at least 3 characters")
    .max(100, "Arm name must not exceed 100 characters")
    .trim(),

  model: z
    .string()
    .min(1, "Model is required")
    .min(2, "Model must be at least 2 characters")
    .max(100, "Model must not exceed 100 characters")
    .trim(),

  manufacturer: z
    .string()
    .min(1, "Manufacturer is required")
    .min(2, "Manufacturer must be at least 2 characters")
    .max(100, "Manufacturer must not exceed 100 characters")
    .trim(),

  serialNumber: z
    .string()
    .min(1, "Serial number is required")
    .min(5, "Serial number must be at least 5 characters")
    .max(50, "Serial number must not exceed 50 characters")
    .regex(/^[A-Z0-9-]+$/, "Serial number must contain only uppercase letters, numbers, and hyphens")
    .transform(val => val.toUpperCase()),

  status: z.nativeEnum(ArmStatus).optional(),

  installationDate: z
    .string()
    .min(1, "Installation date is required")
    .refine((date) => {
      const d = new Date(date)
      return !isNaN(d.getTime())
    }, "Invalid date format")
    .refine((date) => {
      const d = new Date(date)
      const today = new Date()
      return d <= today
    }, "Installation date cannot be in the future"),

  location: z
    .string()
    .min(1, "Location is required")
    .min(3, "Location must be at least 3 characters")
    .max(200, "Location must not exceed 200 characters")
    .trim(),

  // Optional fields
  lastMaintenanceAt: z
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
    }, "Maintenance date cannot be in the future"),

  // Numeric fields with validation
  operationalHours: z
    .string()
    .optional()
    .transform(val => val === "" ? undefined : val)
    .refine((val) => {
      if (val === undefined) return true
      const num = parseFloat(val)
      return !isNaN(num) && num >= 0
    }, "Operational hours must be a positive number")
    .refine((val) => {
      if (val === undefined) return true
      const num = parseFloat(val)
      return num <= 100000
    }, "Operational hours seems unrealistic (max 100,000)"),

  maxReach: z
    .string()
    .min(1, "Max reach is required")
    .refine((val) => {
      const num = parseFloat(val)
      return !isNaN(num) && num > 0
    }, "Max reach must be a positive number")
    .refine((val) => {
      const num = parseFloat(val)
      return num >= 100 && num <= 10000
    }, "Max reach must be between 100mm and 10,000mm"),

  payload: z
    .string()
    .min(1, "Payload is required")
    .refine((val) => {
      const num = parseFloat(val)
      return !isNaN(num) && num > 0
    }, "Payload must be a positive number")
    .refine((val) => {
      const num = parseFloat(val)
      return num >= 0.1 && num <= 1000
    }, "Payload must be between 0.1kg and 1,000kg"),

  repeatability: z
    .string()
    .min(1, "Repeatability is required")
    .refine((val) => {
      const num = parseFloat(val)
      return !isNaN(num) && num > 0
    }, "Repeatability must be a positive number")
    .refine((val) => {
      const num = parseFloat(val)
      return num >= 0.001 && num <= 10
    }, "Repeatability must be between 0.001mm and 10mm"),

  ipRating: z
    .string()
    .optional()
    .refine((val) => {
      if (!val || val === "") return true
      return /^IP\d{2}$/.test(val.toUpperCase())
    }, "IP rating must be in format IP## (e.g., IP65)")
    .transform(val => val ? val.toUpperCase() : undefined),

  voltage: z
    .string()
    .min(1, "Voltage is required")
    .refine((val) => {
      const num = parseFloat(val)
      return !isNaN(num) && num > 0
    }, "Voltage must be a positive number")
    .refine((val) => {
      const num = parseFloat(val)
      return num >= 12 && num <= 690
    }, "Voltage must be between 12V and 690V"),

  powerConsumption: z
    .string()
    .min(1, "Power consumption is required")
    .refine((val) => {
      const num = parseFloat(val)
      return !isNaN(num) && num > 0
    }, "Power consumption must be a positive number")
    .refine((val) => {
      const num = parseFloat(val)
      return num >= 10 && num <= 50000
    }, "Power consumption must be between 10W and 50,000W"),

  description: z
    .string()
    .max(1000, "Description must not exceed 1,000 characters")
    .optional()
    .transform(val => val === "" ? undefined : val),
})

export type RoboticArmFormData = z.infer<typeof roboticArmSchema>
