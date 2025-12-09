import { z } from "zod"

/**
 * Zod validation schema for Production Line form
 * Matches backend CreateProductionLineDto validation rules
 * Provides client-side validation with type safety
 */
export const productionLineSchema = z.object({
  lineId: z
    .string()
    .min(3, "Line ID must be at least 3 characters")
    .max(50, "Line ID must not exceed 50 characters")
    .regex(/^[a-z0-9-]+$/, "Line ID must contain only lowercase letters, numbers, and hyphens")
    .transform(val => val.toLowerCase()),

  lineName: z
    .string()
    .min(3, "Line name must be at least 3 characters")
    .max(200, "Line name must not exceed 200 characters")
    .trim(),

  lineType: z
    .string()
    .min(2, "Line type must be at least 2 characters")
    .max(100, "Line type must not exceed 100 characters"),

  status: z
    .enum(["ACTIVE", "OFFLINE", "MAINTENANCE", "IDLE"])
    .optional(),

  location: z
    .string()
    .min(3, "Location must be at least 3 characters")
    .max(300, "Location must not exceed 300 characters")
    .trim(),

  targetOutput: z.coerce
    .number()
    .min(1, "Target output must be at least 1")
    .max(100000, "Target output must not exceed 100,000"),

  currentOutput: z.preprocess(
    (val) => (val === "" || val === undefined ? undefined : val),
    z.coerce.number().min(0, "Current output cannot be negative").max(100000, "Current output must not exceed 100,000").optional()
  ),

  efficiency: z.preprocess(
    (val) => (val === "" || val === undefined ? undefined : val),
    z.coerce.number().min(0, "Efficiency cannot be negative").max(100, "Efficiency cannot exceed 100%").optional()
  ),

  numberOfStations: z.preprocess(
    (val) => (val === "" || val === undefined ? undefined : val),
    z.coerce.number().int("Number of stations must be a whole number").min(1, "Number of stations must be at least 1").max(100, "Number of stations must not exceed 100").optional()
  ),

  shiftSchedule: z
    .string()
    .min(3, "Shift schedule must be at least 3 characters")
    .max(50, "Shift schedule must not exceed 50 characters")
    .optional()
    .or(z.literal("").transform(() => undefined)),

  supervisor: z
    .string()
    .min(2, "Supervisor name must be at least 2 characters")
    .max(200, "Supervisor name must not exceed 200 characters")
    .optional()
    .or(z.literal("").transform(() => undefined)),

  commissionDate: z
    .string()
    .optional()
    .refine(
      (date) => {
        if (!date) return true
        const selectedDate = new Date(date)
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        return selectedDate <= today
      },
      { message: "Commission date cannot be in the future" }
    )
    .or(z.literal("").transform(() => undefined)),

  specifications: z
    .string()
    .max(2000, "Specifications must not exceed 2000 characters")
    .optional()
    .or(z.literal("").transform(() => undefined)),
})

/**
 * TypeScript type inferred from the Zod schema
 * Use this type for form data throughout the application
 */
export type ProductionLineFormData = z.infer<typeof productionLineSchema>
