import { useAuthStore } from '@/store/auth'
import { apiClient } from '@/lib/api'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5002/api'

export interface CalendarEvent {
  eventId: string
  title: string
  type: 'exam' | 'meeting' | 'event' | 'class' | 'club' | 'drill'
  date: string
  startTime: string
  endTime: string
  location: string
  participants: string[]
  description: string
  color: string
  status: 'confirmed' | 'tentative' | 'cancelled'
}

export interface CalendarFilters {
  eventType?: string
  location?: string
  startDate?: string
  endDate?: string
  search?: string
  status?: string
}

class CalendarService {
  private getAuthHeaders() {
    const token = useAuthStore.getState().token
    if (!token) {
      throw new Error('No authentication token found')
    }
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  }

  async fetchEvents(filters: CalendarFilters = {}): Promise<{ data: CalendarEvent[], pagination?: any }> {
    try {
      const params: Record<string, any> = {}

      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== '') {
          params[key] = value.toString()
        }
      })

      const response = await apiClient.getEvents(params)
      return { data: response, pagination: {} }
    } catch (error: any) {
      console.error('Error fetching calendar events:', error)
      if (error.status === 401) {
        useAuthStore.getState().logout()
        window.location.href = '/auth/login'
      }
      return { data: [] }
    }
  }

  async fetchEventById(id: string): Promise<CalendarEvent | null> {
    try {
      const response = await apiClient.getEvent(id)
      return response
    } catch (error: any) {
      console.error('Error fetching calendar event:', error)
      if (error.status === 401) {
        useAuthStore.getState().logout()
        window.location.href = '/auth/login'
        return null
      }
      throw error
    }
  }

  async createEvent(eventData: Partial<CalendarEvent>): Promise<CalendarEvent | null> {
    try {
      const payload = {
        title: eventData.title,
        eventType: eventData.type,
        description: eventData.description,
        timing: {
          startDate: new Date(`${eventData.date}T${eventData.startTime}`),
          endDate: new Date(`${eventData.date}T${eventData.endTime}`),
          startTime: eventData.startTime,
          endTime: eventData.endTime
        },
        location: {
          venue: eventData.location,
          type: 'physical'
        },
        status: eventData.status || 'confirmed',
        participants: eventData.participants?.map(p => ({
          userId: p,
          type: 'participant',
          isRequired: true
        })) || []
      }

      const response = await apiClient.createEvent(payload)
      return response
    } catch (error: any) {
      console.error('Error creating calendar event:', error)
      if (error.status === 401) {
        useAuthStore.getState().logout()
        window.location.href = '/auth/login'
        return null
      }
      throw error
    }
  }

  async updateEvent(id: string, eventData: Partial<CalendarEvent>): Promise<CalendarEvent | null> {
    try {
      const payload = {
        title: eventData.title,
        eventType: eventData.type,
        description: eventData.description,
        timing: {
          startDate: new Date(`${eventData.date}T${eventData.startTime}`),
          endDate: new Date(`${eventData.date}T${eventData.endTime}`),
          startTime: eventData.startTime,
          endTime: eventData.endTime
        },
        location: {
          venue: eventData.location,
          type: 'physical'
        },
        status: eventData.status,
        participants: eventData.participants?.map(p => ({
          userId: p,
          type: 'participant',
          isRequired: true
        })) || []
      }

      const response = await apiClient.updateEvent(id, payload)
      return response
    } catch (error: any) {
      console.error('Error updating calendar event:', error)
      if (error.status === 401) {
        useAuthStore.getState().logout()
        window.location.href = '/auth/login'
        return null
      }
      throw error
    }
  }

  async deleteEvent(id: string): Promise<boolean> {
    try {
      await apiClient.deleteEvent(id)
      return true
    } catch (error: any) {
      console.error('Error deleting calendar event:', error)
      if (error.status === 401) {
        useAuthStore.getState().logout()
        window.location.href = '/auth/login'
        return false
      }
      throw error
    }
  }

  async fetchTimetable(filters: any = {}): Promise<any> {
    try {
      const params = new URLSearchParams()

      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== '') {
          params.append(key, value.toString())
        }
      })

      const response = await fetch(`${API_BASE_URL}/calendar/timetable?${params.toString()}`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
      })

      if (!response.ok) {
        if (response.status === 401) {
          useAuthStore.getState().logout()
          window.location.href = '/auth/login'
          return null
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      return result.success ? result.data : null
    } catch (error) {
      console.error('Error fetching timetable:', error)
      throw error
    }
  }

  async fetchHolidays(year?: number): Promise<CalendarEvent[]> {
    try {
      const params = new URLSearchParams()
      if (year) {
        params.append('year', year.toString())
      }

      const response = await fetch(`${API_BASE_URL}/calendar/holidays?${params.toString()}`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
      })

      if (!response.ok) {
        if (response.status === 401) {
          useAuthStore.getState().logout()
          window.location.href = '/auth/login'
          return []
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      return result.success ? result.data.holidays : []
    } catch (error) {
      console.error('Error fetching holidays:', error)
      return []
    }
  }

  async markAttendance(eventId: string, attendance: any[]): Promise<boolean> {
    try {
      const response = await fetch(`${API_BASE_URL}/calendar/events/${eventId}/attendance`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ attendance }),
      })

      if (!response.ok) {
        if (response.status === 401) {
          useAuthStore.getState().logout()
          window.location.href = '/auth/login'
          return false
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      return result.success
    } catch (error) {
      console.error('Error marking attendance:', error)
      throw error
    }
  }

  async submitFeedback(eventId: string, rating: number, comments: string): Promise<boolean> {
    try {
      const response = await fetch(`${API_BASE_URL}/calendar/events/${eventId}/feedback`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ rating, comments }),
      })

      if (!response.ok) {
        if (response.status === 401) {
          useAuthStore.getState().logout()
          window.location.href = '/auth/login'
          return false
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      return result.success
    } catch (error) {
      console.error('Error submitting feedback:', error)
      throw error
    }
  }
}

export const calendarService = new CalendarService()