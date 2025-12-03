"use client"

import { useState, useEffect } from "react"
import { LucideIcon } from "lucide-react"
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
}

export function DynamicFormDialog({ 
  config, 
  onSubmit, 
  open: controlledOpen, 
  onOpenChange, 
  initialValues 
}: DynamicFormDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false)
  const [formData, setFormData] = useState<Record<string, string>>(() => {
    // Initialize form data with initial values or empty strings
    const initialData: Record<string, string> = {}
    config.fields.forEach(field => {
      initialData[field.name] = initialValues?.[field.name] || ""
    })
    return initialData
  })
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Use controlled open state if provided, otherwise use internal state
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen
  const setOpen = onOpenChange || setInternalOpen

  // Update form data when initialValues change or dialog opens
  useEffect(() => {
    if (open && initialValues) {
      const updatedData: Record<string, string> = {}
      config.fields.forEach(field => {
        updatedData[field.name] = initialValues[field.name] || ""
      })
      setFormData(updatedData)
    }
  }, [open, initialValues, config.fields])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (onSubmit) {
      setIsSubmitting(true)
      try {
        await onSubmit(formData)
        
        // Reset form and close dialog
        const resetData: Record<string, string> = {}
        config.fields.forEach(field => {
          resetData[field.name] = ""
        })
        setFormData(resetData)
        setOpen(false)
      } catch (error) {
        console.error("Form submission error:", error)
      } finally {
        setIsSubmitting(false)
      }
    }
  }

  const handleChange = (fieldName: string, value: string) => {
    setFormData(prev => ({ ...prev, [fieldName]: value }))
  }

  // Check if all required fields are filled
  const isFormValid = config.fields
    .filter(field => field.required)
    .every(field => formData[field.name]?.trim() !== "")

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
        
        <form onSubmit={handleSubmit} className="space-y-6 py-4">
          <div className="grid gap-6 md:grid-cols-2">
            {config.fields.map((field) => {
              const isFullWidth = field.type === "textarea"
              
              return (
                <div 
                  key={field.name} 
                  className={`space-y-2 ${isFullWidth ? "md:col-span-2" : ""}`}
                >
                  <Label htmlFor={field.name}>
                    {field.label} {field.required && "*"}
                  </Label>
                  
                  {field.type === "select" && field.options ? (
                    <Select
                      value={formData[field.name]}
                      onValueChange={(value) => handleChange(field.name, value)}
                      required={field.required}
                    >
                      <SelectTrigger id={field.name}>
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
                  ) : field.type === "textarea" ? (
                    <Textarea
                      id={field.name}
                      placeholder={field.placeholder}
                      value={formData[field.name]}
                      onChange={(e) => handleChange(field.name, e.target.value)}
                      required={field.required}
                      rows={field.rows || 4}
                      className="resize-none"
                    />
                  ) : (
                    <Input
                      id={field.name}
                      type={field.type}
                      placeholder={field.placeholder}
                      value={formData[field.name]}
                      onChange={(e) => handleChange(field.name, e.target.value)}
                      required={field.required}
                    />
                  )}
                </div>
              )
            })}
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={!isFormValid || isSubmitting}>
              {isSubmitting ? "Submitting..." : (config.submitLabel || "Submit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
