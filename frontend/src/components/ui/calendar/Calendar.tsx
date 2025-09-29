'use client'

import React, { useMemo, useCallback, useState } from 'react'
import { Calendar as BigCalendar, momentLocalizer, Views, View } from 'react-big-calendar'
import moment from 'moment'
import { CalendarEvent } from '../../../types'
import { cn } from '../../../lib/utils'
import 'react-big-calendar/lib/css/react-big-calendar.css'
import './calendar.css'

const localizer = momentLocalizer(moment)

interface CalendarProps {
  events: CalendarEvent[]
  onSelectEvent?: (event: CalendarEvent) => void
  onSelectSlot?: (slotInfo: { start: Date; end: Date; slots: Date[] }) => void
  onRangeChange?: (range: Date[] | { start: Date; end: Date }) => void
  onNavigate?: (newDate: Date, view: View, action: 'PREV' | 'NEXT' | 'TODAY' | 'DATE') => void
  view?: View
  date?: Date
  className?: string
  style?: React.CSSProperties
  selectable?: boolean
  resizable?: boolean
  dragAndDrop?: boolean
  showAllDay?: boolean
  step?: number
  timeslots?: number
  min?: Date
  max?: Date
  scrollToTime?: Date
  toolbar?: boolean
  popup?: boolean
  popupOffset?: number | { x: number; y: number }
  dayLayoutAlgorithm?: string
}

const eventStyleGetter = (event: CalendarEvent) => {
  const backgroundColor = event.color || '#3174ad'

  return {
    style: {
      backgroundColor,
      borderRadius: '4px',
      opacity: 0.9,
      color: 'white',
      border: '1px solid transparent',
      display: 'block',
      fontSize: '0.875rem',
      fontWeight: '500',
      padding: '2px 6px',
    }
  }
}

const dayPropGetter = (date: Date) => {
  const today = new Date()
  const isToday = moment(date).isSame(today, 'day')
  const isPast = moment(date).isBefore(today, 'day')

  return {
    className: cn(
      'rbc-day-bg',
      isToday && 'rbc-today',
      isPast && 'rbc-past-day'
    ),
    style: isToday ? {
      backgroundColor: 'rgba(59, 130, 246, 0.1)',
    } : {}
  }
}

const slotPropGetter = (date: Date, resourceId?: string | number) => {
  const hour = moment(date).hour()
  const isWorkingHours = hour >= 9 && hour <= 17

  return {
    className: cn(
      'rbc-time-slot',
      !isWorkingHours && 'rbc-non-working-hours'
    ),
    style: !isWorkingHours ? {
      backgroundColor: 'rgba(0, 0, 0, 0.05)',
    } : {}
  }
}

const CustomToolbar: React.FC<any> = ({ date, view, views, onNavigate, onView, label }) => {
  return (
    <div className="rbc-toolbar">
      <span className="rbc-btn-group">
        <button type="button" onClick={() => onNavigate('PREV')}>
          &lt;
        </button>
        <button type="button" onClick={() => onNavigate('TODAY')}>
          Today
        </button>
        <button type="button" onClick={() => onNavigate('NEXT')}>
          &gt;
        </button>
      </span>

      <span className="rbc-toolbar-label">
        {label}
      </span>

      <span className="rbc-btn-group">
        {Object.keys(Views).map(viewName => (
          <button
            key={viewName}
            type="button"
            className={cn(
              'rbc-btn',
              view === viewName && 'rbc-active'
            )}
            onClick={() => onView(viewName)}
          >
            {viewName}
          </button>
        ))}
      </span>
    </div>
  )
}

export const Calendar: React.FC<CalendarProps> = ({
  events,
  onSelectEvent,
  onSelectSlot,
  onRangeChange,
  onNavigate,
  view = Views.MONTH,
  date = new Date(),
  className,
  style,
  selectable = true,
  resizable = false,
  dragAndDrop = false,
  showAllDay = true,
  step = 30,
  timeslots = 2,
  min = new Date(2024, 0, 1, 8, 0), // 8:00 AM
  max = new Date(2024, 0, 1, 18, 0), // 6:00 PM
  scrollToTime = new Date(2024, 0, 1, 9, 0), // 9:00 AM
  toolbar = true,
  popup = true,
  popupOffset = 10,
  dayLayoutAlgorithm = 'overlap'
}) => {
  const [currentView, setCurrentView] = useState<View>(view)
  const [currentDate, setCurrentDate] = useState<Date>(date)

  // Transform events to the format expected by BigCalendar
  const calendarEvents = useMemo(() => {
    return events.map(event => ({
      ...event,
      start: new Date(`${event.startDate}${event.startTime ? `T${event.startTime}:00` : 'T00:00:00'}`),
      end: new Date(`${event.endDate}${event.endTime ? `T${event.endTime}:00` : 'T23:59:59'}`),
      title: event.title,
      resource: event
    }))
  }, [events])

  const handleNavigate = useCallback((newDate: Date, view: View, action: 'PREV' | 'NEXT' | 'TODAY' | 'DATE') => {
    setCurrentDate(newDate)
    onNavigate?.(newDate, view, action)
  }, [onNavigate])

  const handleViewChange = useCallback((newView: View) => {
    setCurrentView(newView)
  }, [])

  const handleSelectEvent = useCallback((event: any) => {
    onSelectEvent?.(event.resource)
  }, [onSelectEvent])

  const handleSelectSlot = useCallback((slotInfo: { start: Date; end: Date; slots: Date[] }) => {
    onSelectSlot?.(slotInfo)
  }, [onSelectSlot])

  const handleRangeChange = useCallback((range: Date[] | { start: Date; end: Date }) => {
    onRangeChange?.(range)
  }, [onRangeChange])

  const formats = useMemo(() => ({
    timeGutterFormat: 'HH:mm',
    eventTimeRangeFormat: ({ start, end }: { start: Date; end: Date }) =>
      `${moment(start).format('HH:mm')} - ${moment(end).format('HH:mm')}`,
    agendaTimeRangeFormat: ({ start, end }: { start: Date; end: Date }) =>
      `${moment(start).format('HH:mm')} - ${moment(end).format('HH:mm')}`,
    dayFormat: 'ddd DD/MM',
    dateFormat: 'DD',
    dayHeaderFormat: 'dddd DD/MM',
    monthHeaderFormat: 'MMMM YYYY',
    agendaHeaderFormat: ({ start, end }: { start: Date; end: Date }) =>
      `${moment(start).format('DD MMM')} - ${moment(end).format('DD MMM YYYY')}`,
  }), [])

  const components = useMemo(() => ({
    toolbar: toolbar ? CustomToolbar : false,
  }), [toolbar])

  return (
    <div className={cn('calendar-container', className)} style={style}>
      <BigCalendar
        localizer={localizer}
        events={calendarEvents}
        startAccessor="start"
        endAccessor="end"
        titleAccessor="title"
        view={currentView}
        date={currentDate}
        onNavigate={handleNavigate}
        onView={handleViewChange}
        onSelectEvent={handleSelectEvent}
        onSelectSlot={handleSelectSlot}
        onRangeChange={handleRangeChange}
        selectable={selectable}
        resizable={resizable}
        step={step}
        timeslots={timeslots}
        min={min}
        max={max}
        scrollToTime={scrollToTime}
        showAllDayPanel={showAllDay}
        popup={popup}
        popupOffset={popupOffset}
        dayLayoutAlgorithm={dayLayoutAlgorithm}
        eventPropGetter={eventStyleGetter}
        dayPropGetter={dayPropGetter}
        slotPropGetter={slotPropGetter}
        formats={formats}
        components={components}
        style={{ height: '600px' }}
        className="custom-calendar"
      />
    </div>
  )
}

export default Calendar