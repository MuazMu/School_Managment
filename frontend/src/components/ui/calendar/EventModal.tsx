'use client'

import React, { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { CalendarEvent, EventFormData } from '../../../types'
import { Button } from '../Button'
import { Input } from '../Input'
import { Label } from '../label'
import { Textarea } from '../textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../select'
import { Switch } from '../switch'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../dialog'
import { Checkbox } from '../checkbox'
import { Calendar as CalendarIcon, Clock, MapPin, Users, Repeat } from 'lucide-react'
import { cn } from '../../../lib/utils'

const eventFormSchema = z.object({
  title: z.string().min(1, 'Event title is required'),
  description: z.string().optional(),
  type: z.enum(['holiday', 'exam', 'meeting', 'sports', 'cultural', 'academic', 'other']),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().min(1, 'End date is required'),
  startTime: z.string().optional(),
  endTime: z.string().optional(),
  allDay: z.boolean().default(false),
  location: z.string().optional(),
  attendees: z.array(z.string()).default([]),
  isRecurring: z.boolean().default(false),
  recurrencePattern: z.object({
    type: z.enum(['daily', 'weekly', 'monthly', 'yearly']),
    interval: z.number().min(1).max(365),
    endDate: z.string().optional(),
    occurrences: z.number().optional()
  }).optional(),
  branchId: z.string().optional()
})

type EventFormValues = z.infer<typeof eventFormSchema>

interface EventModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (event: EventFormData) => void
  event?: CalendarEvent | null
  defaultDate?: Date
  defaultEndDate?: Date
}

const eventTypes = [
  { value: 'holiday', label: 'Holiday', color: '#ef4444' },
  { value: 'exam', label: 'Exam', color: '#f97316' },
  { value: 'meeting', label: 'Meeting', color: '#3b82f6' },
  { value: 'sports', label: 'Sports', color: '#10b981' },
  { value: 'cultural', label: 'Cultural', color: '#8b5cf6' },
  { value: 'academic', label: 'Academic', color: '#06b6d4' },
  { value: 'other', label: 'Other', color: '#6b7280' }
]

const recurrenceTypes = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' }
]

export const EventModal: React.FC<EventModalProps> = ({
  isOpen,
  onClose,
  onSave,
  event,
  defaultDate,
  defaultEndDate
}) => {
  const [showRecurrence, setShowRecurrence] = useState(false)
  const [selectedAttendees, setSelectedAttendees] = useState<string[]>([])

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
    watch,
    reset
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      title: '',
      description: '',
      type: 'other',
      startDate: defaultDate ? defaultDate.toISOString().split('T')[0] : '',
      endDate: defaultEndDate ? defaultEndDate.toISOString().split('T')[0] : '',
      startTime: '',
      endTime: '',
      allDay: false,
      location: '',
      attendees: [],
      isRecurring: false,
      branchId: ''
    }
  })

  const allDay = watch('allDay')
  const isRecurring = watch('isRecurring')

  useEffect(() => {
    if (event) {
      reset({
        title: event.title,
        description: event.description || '',
        type: event.type as any,
        startDate: event.startDate,
        endDate: event.endDate,
        startTime: event.startTime || '',
        endTime: event.endTime || '',
        allDay: event.allDay || false,
        location: event.location || '',
        attendees: event.attendees || [],
        isRecurring: event.isRecurring,
        recurrencePattern: event.recurrencePattern || undefined,
        branchId: event.branchId || ''
      })
      setSelectedAttendees(event.attendees || [])
      setShowRecurrence(event.isRecurring)
    } else {
      reset({
        title: '',
        description: '',
        type: 'other',
        startDate: defaultDate ? defaultDate.toISOString().split('T')[0] : '',
        endDate: defaultEndDate ? defaultEndDate.toISOString().split('T')[0] : '',
        startTime: '',
        endTime: '',
        allDay: false,
        location: '',
        attendees: [],
        isRecurring: false,
        branchId: ''
      })
      setSelectedAttendees([])
      setShowRecurrence(false)
    }
  }, [event, defaultDate, defaultEndDate, reset])

  const onSubmit = (data: EventFormValues) => {
    const formData: EventFormData = {
      ...data,
      attendees: selectedAttendees,
      recurrencePattern: isRecurring ? data.recurrencePattern : undefined
    }
    onSave(formData)
  }

  const handleClose = () => {
    reset()
    setSelectedAttendees([])
    setShowRecurrence(false)
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {event ? 'Edit Event' : 'Create New Event'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 gap-6">
            {/* Basic Information */}
            <div className="space-y-4">
              <div>
                <Label htmlFor="title">Event Title *</Label>
                <Input
                  id="title"
                  {...register('title')}
                  placeholder="Enter event title"
                  className={cn(errors.title && 'border-red-500')}
                />
                {errors.title && (
                  <p className="text-red-500 text-sm mt-1">{errors.title.message}</p>
                )}
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  {...register('description')}
                  placeholder="Enter event description"
                  rows={3}
                />
              </div>

              <div>
                <Label htmlFor="type">Event Type *</Label>
                <Select
                  onValueChange={(value) => setValue('type', value as any)}
                  defaultValue={watch('type')}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select event type" />
                  </SelectTrigger>
                  <SelectContent>
                    {eventTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        <div className="flex items-center gap-2">
                          <div
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: type.color }}
                          />
                          {type.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.type && (
                  <p className="text-red-500 text-sm mt-1">{errors.type.message}</p>
                )}
              </div>
            </div>

            {/* Date and Time */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <CalendarIcon className="w-4 h-4" />
                <h3 className="text-sm font-medium">Date & Time</h3>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="allDay"
                  checked={allDay}
                  onCheckedChange={(checked) => setValue('allDay', checked as boolean)}
                />
                <Label htmlFor="allDay">All Day Event</Label>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="startDate">Start Date *</Label>
                  <Input
                    id="startDate"
                    type="date"
                    {...register('startDate')}
                    className={cn(errors.startDate && 'border-red-500')}
                  />
                  {errors.startDate && (
                    <p className="text-red-500 text-sm mt-1">{errors.startDate.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="endDate">End Date *</Label>
                  <Input
                    id="endDate"
                    type="date"
                    {...register('endDate')}
                    className={cn(errors.endDate && 'border-red-500')}
                  />
                  {errors.endDate && (
                    <p className="text-red-500 text-sm mt-1">{errors.endDate.message}</p>
                  )}
                </div>
              </div>

              {!allDay && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="startTime">Start Time</Label>
                    <Input
                      id="startTime"
                      type="time"
                      {...register('startTime')}
                    />
                  </div>

                  <div>
                    <Label htmlFor="endTime">End Time</Label>
                    <Input
                      id="endTime"
                      type="time"
                      {...register('endTime')}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Location */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <MapPin className="w-4 h-4" />
                <Label htmlFor="location">Location</Label>
              </div>
              <Input
                id="location"
                {...register('location')}
                placeholder="Enter event location"
              />
            </div>

            {/* Recurrence */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Repeat className="w-4 h-4" />
                <h3 className="text-sm font-medium">Recurrence</h3>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="isRecurring"
                  checked={isRecurring}
                  onCheckedChange={(checked) => {
                    setValue('isRecurring', checked as boolean)
                    setShowRecurrence(checked as boolean)
                  }}
                />
                <Label htmlFor="isRecurring">Recurring Event</Label>
              </div>

              {isRecurring && (
                <div className="grid grid-cols-2 gap-4 p-4 border rounded-lg bg-gray-50">
                  <div>
                    <Label htmlFor="recurrenceType">Repeat</Label>
                    <Select
                      onValueChange={(value) =>
                        setValue('recurrencePattern.type', value as any)
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select repeat type" />
                      </SelectTrigger>
                      <SelectContent>
                        {recurrenceTypes.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="recurrenceInterval">Every</Label>
                    <Input
                      id="recurrenceInterval"
                      type="number"
                      min="1"
                      max="365"
                      {...register('recurrencePattern.interval', { valueAsNumber: true })}
                      placeholder="1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="recurrenceEndDate">End Date (Optional)</Label>
                    <Input
                      id="recurrenceEndDate"
                      type="date"
                      {...register('recurrencePattern.endDate')}
                    />
                  </div>

                  <div>
                    <Label htmlFor="recurrenceOccurrences">Occurrences (Optional)</Label>
                    <Input
                      id="recurrenceOccurrences"
                      type="number"
                      min="1"
                      {...register('recurrencePattern.occurrences', { valueAsNumber: true })}
                      placeholder="Number of times"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : event ? 'Update Event' : 'Create Event'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default EventModal