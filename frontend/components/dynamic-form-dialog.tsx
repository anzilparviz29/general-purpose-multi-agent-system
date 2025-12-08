"use client"

import { useState, useEffect } from "react"
import { LucideIcon, AlertCircle } from "lucide-react"
import { useForm, Controller } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"

// Field types supported by the dynamic form
export type FieldType = "text" | "number" | "date" | "email" | "select" | "textarea"

// Field configuration
export interface FormField {
  name: string
  label: string
  type: FieldType
  placeholder?: string
  required?: boolean
  options?: { value: string; label: string }[] // For select fields
  rows?: number // For textarea fields
}

// Dialog configuration
export interface DynamicFormDialogConfig {
  title: string
  description: string
  icon?: LucideIcon
  fields: FormField[]
  submitLabel?: string
  trigger?: React.ReactNode
  defaultTriggerLabel?: string
}

export interface DynamicFormDialogProps {
  config: DynamicFormDialogConfig
  onSubmit?: (formData: Record<string, string>) => void | Promise<void>
  open?: boolean // Controlled open state
  onOpenChange?: (open: boolean) => void // Controlled open state handler
  initialValues?: Record<string, string> // Initial form values for editing
  validationSchema?: z.ZodObject<any, any> // Zod validation schema
}

export function DynamicFormDialog({ 
  config, 
  onSubmit, 
  open: controlledOpen, 
  onOpenChange, 
  initialValues,
  validationSchema
}: DynamicFormDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Use controlled open state if provided, otherwise use internal state
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen
  const setOpen = onOpenChange || setInternalOpen

  // Initialize form with React Hook Form and Zod validation
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isValid, isDirty },
    setValue,
    trigger,
  } = useForm({
    resolver: validationSchema ? zodResolver(validationSchema) : undefined,
    mode: "onChange", // Validate on change for real-time feedback
    reValidateMode: "onChange",
    defaultValues: initialValues || {},
  })

  // Update form values when initialValues change or dialog opens
  useEffect(() => {
    if (open && initialValues) {
      // Reset form with initial values
      reset(initialValues)
      // Trigger validation after a short delay to ensure form is ready
      setTimeout(() => {
        trigger()
      }, 100)
    } else if (!open) {
      // Reset form when dialog closes
      reset()
    }
  }, [open, initialValues, reset, trigger])

  const onFormSubmit = async (formData: Record<string, unknown>) => {
    if (onSubmit) {
      setIsSubmitting(true)
      try {
        // Convert unknown values to strings for backward compatibility
        const stringFormData: Record<string, string> = {}
        Object.entries(formData).forEach(([key, value]) => {
          stringFormData[key] = value === null || value === undefined ? "" : String(value)
        })
        
        await onSubmit(stringFormData)
        
        // Reset form and close dialog
        reset()
        setOpen(false)
      } catch (error) {
        console.error("Form submission error:", error)
      } finally {
        setIsSubmitting(false)
      }
    }
  }

  const Icon = config.icon

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {config.trigger || (
          <Button size="lg" className="gap-2">
            {Icon && <Icon className="h-5 w-5" />}
            {config.defaultTriggerLabel || "Open Form"}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3">
            {Icon && (
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <Icon className="h-5 w-5 text-primary" />
              </div>
            )}
            <div>
              <DialogTitle>{config.title}</DialogTitle>
              <DialogDescription>{config.description}</DialogDescription>
            </div>
          </div>
        </DialogHeader>
        
        <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-6 py-4">
          <div className="grid gap-6 md:grid-cols-2">
            {config.fields.map((field) => {
              const isFullWidth = field.type === "textarea"
              const fieldError = errors[field.name]
              
              return (
                <div 
                  key={field.name} 
                  className={`space-y-2 ${isFullWidth ? "md:col-span-2" : ""}`}
                >
                  <Label htmlFor={field.name} className={fieldError ? "text-destructive" : ""}>
                    {field.label} {field.required && "*"}
                  </Label>
                  
                  <Controller
                    name={field.name}
                    control={control}
                    render={({ field: controllerField }) => {
                      if (field.type === "select" && field.options) {
                        return (
                          <Select
                            value={String(controllerField.value || "")}
                            onValueChange={controllerField.onChange}
                          >
                            <SelectTrigger 
                              id={field.name}
                              className={fieldError ? "border-destructive focus:ring-destructive" : ""}
                            >
                              <SelectValue placeholder={field.placeholder || `Select ${field.label.toLowerCase()}`} />
                            </SelectTrigger>
                            <SelectContent>
                              {field.options.map((option) => (
                                <SelectItem key={option.value} value={option.value}>
                                  {option.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )
                      }
                      
                      if (field.type === "textarea") {
                        return (
                          <Textarea
                            id={field.name}
                            placeholder={field.placeholder}
                            value={String(controllerField.value || "")}
                            onChange={controllerField.onChange}
                            onBlur={controllerField.onBlur}
                            name={controllerField.name}
                            rows={field.rows || 4}
                            className={`resize-none ${fieldError ? "border-destructive focus-visible:ring-destructive" : ""}`}
                          />
                        )
                      }
                      
                      return (
                        <Input
                          id={field.name}
                          type={field.type}
                          placeholder={field.placeholder}
                          value={String(controllerField.value || "")}
                          onChange={controllerField.onChange}
                          onBlur={controllerField.onBlur}
                          name={controllerField.name}
                          className={fieldError ? "border-destructive focus-visible:ring-destructive" : ""}
                        />
                      )
                    }}
                  />
                  
                  {fieldError && (
                    <div className="flex items-center gap-1 text-sm text-destructive">
                      <AlertCircle className="h-3 w-3" />
                      <span>{fieldError.message as string}</span>
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          <DialogFooter className="gap-2 mt-6">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={isSubmitting || (validationSchema && !isValid && isDirty)}
            >
              {isSubmitting ? "Submitting..." : (config.submitLabel || "Submit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
