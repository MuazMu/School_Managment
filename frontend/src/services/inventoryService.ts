import { useAuthStore } from '@/store/auth'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5002/api'

export interface InventoryItem {
  _id: string
  itemName: string
  category: string
  subcategory: string
  sku: string
  currentStock: number
  minStockLevel: number
  maxStockLevel: number
  unitPrice: number
  totalValue: number
  supplier: string
  location: string
  status: 'In Stock' | 'Low Stock' | 'Out of Stock' | 'Damaged' | 'Discontinued'
  lastUpdated: string
  description: string
  condition: 'New' | 'Good' | 'Fair' | 'Poor' | 'Damaged'
  purchaseDate: string
}

export interface InventoryFilters {
  page?: number
  limit?: number
  search?: string
  category?: string
  status?: string
  location?: string
  condition?: string
  sortBy?: 'name' | 'stock' | 'value' | 'updated'
  sortOrder?: 'asc' | 'desc'
}

export interface InventoryStats {
  totalItems: number
  totalValue: number
  lowStockItems: number
  outOfStockItems: number
  statusBreakdown: { _id: string; count: number; totalValue: number }[]
}

export interface AssetTransaction {
  _id: string
  type: 'created' | 'assigned' | 'returned' | 'status_change' | 'location_change' | 'disposed'
  performedBy: any
  assignedTo?: any
  assignedFrom?: any
  fromStatus?: string
  toStatus?: string
  fromLocation?: any
  toLocation?: any
  transactionDate: string
  description: string
  notes?: string
}

class InventoryService {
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

  async fetchInventory(filters: InventoryFilters = {}): Promise<{ data: { assets: InventoryItem[], statistics: any }, pagination: any }> {
    try {
      const params = new URLSearchParams()

      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== '') {
          params.append(key, value.toString())
        }
      })

      const response = await fetch(`${API_BASE_URL}/inventory?${params.toString()}`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
      })

      if (!response.ok) {
        if (response.status === 401) {
          useAuthStore.getState().logout()
          window.location.href = '/auth/login'
          return { data: { assets: [], statistics: [] }, pagination: {} }
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      return result.success ? result : { data: { assets: [], statistics: [] }, pagination: {} }
    } catch (error) {
      console.error('Error fetching inventory:', error)
      throw error
    }
  }

  async fetchInventoryById(id: string): Promise<{ asset: InventoryItem, transactions: AssetTransaction[] } | null> {
    try {
      const response = await fetch(`${API_BASE_URL}/inventory/${id}`, {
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
      console.error('Error fetching inventory item:', error)
      throw error
    }
  }

  async createInventoryItem(itemData: Partial<InventoryItem>, files?: { images?: File[], documents?: File[] }): Promise<InventoryItem | null> {
    try {
      const formData = new FormData()

      // Append item data
      Object.entries(itemData).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          if (typeof value === 'object') {
            formData.append(key, JSON.stringify(value))
          } else {
            formData.append(key, value.toString())
          }
        }
      })

      // Append files
      if (files?.images) {
        files.images.forEach(file => {
          formData.append('images', file)
        })
      }

      if (files?.documents) {
        files.documents.forEach(file => {
          formData.append('documents', file)
        })
      }

      const token = useAuthStore.getState().token
      const response = await fetch(`${API_BASE_URL}/inventory`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData,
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
      console.error('Error creating inventory item:', error)
      throw error
    }
  }

  async updateInventoryItem(id: string, itemData: Partial<InventoryItem>, files?: { images?: File[], documents?: File[] }): Promise<InventoryItem | null> {
    try {
      const formData = new FormData()

      // Append item data
      Object.entries(itemData).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          if (typeof value === 'object') {
            formData.append(key, JSON.stringify(value))
          } else {
            formData.append(key, value.toString())
          }
        }
      })

      // Append files
      if (files?.images) {
        files.images.forEach(file => {
          formData.append('images', file)
        })
      }

      if (files?.documents) {
        files.documents.forEach(file => {
          formData.append('documents', file)
        })
      }

      const token = useAuthStore.getState().token
      const response = await fetch(`${API_BASE_URL}/inventory/${id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData,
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
      console.error('Error updating inventory item:', error)
      throw error
    }
  }

  async deleteInventoryItem(id: string): Promise<boolean> {
    try {
      const response = await fetch(`${API_BASE_URL}/inventory/${id}`, {
        method: 'DELETE',
        headers: this.getAuthHeaders(),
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
      console.error('Error deleting inventory item:', error)
      throw error
    }
  }

  async assignItem(id: string, assignedTo: string, expectedReturnDate?: string, notes?: string): Promise<boolean> {
    try {
      const response = await fetch(`${API_BASE_URL}/inventory/${id}/assign`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          assignedTo,
          expectedReturnDate,
          notes
        }),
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
      console.error('Error assigning inventory item:', error)
      throw error
    }
  }

  async returnItem(id: string, condition?: string, notes?: string): Promise<boolean> {
    try {
      const response = await fetch(`${API_BASE_URL}/inventory/${id}/return`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          condition,
          notes
        }),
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
      console.error('Error returning inventory item:', error)
      throw error
    }
  }

  async fetchTransactionHistory(filters: any = {}): Promise<{ data: { transactions: AssetTransaction[] }, pagination: any }> {
    try {
      const params = new URLSearchParams()

      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== '') {
          params.append(key, value.toString())
        }
      })

      const response = await fetch(`${API_BASE_URL}/inventory/transactions/history?${params.toString()}`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
      })

      if (!response.ok) {
        if (response.status === 401) {
          useAuthStore.getState().logout()
          window.location.href = '/auth/login'
          return { data: { transactions: [] }, pagination: {} }
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      return result.success ? result : { data: { transactions: [] }, pagination: {} }
    } catch (error) {
      console.error('Error fetching transaction history:', error)
      throw error
    }
  }

  async fetchDashboardStats(): Promise<InventoryStats | null> {
    try {
      const response = await fetch(`${API_BASE_URL}/inventory/dashboard`, {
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
      console.error('Error fetching dashboard stats:', error)
      throw error
    }
  }

  async fetchOverdueItems(): Promise<any[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/inventory/reports/overdue`, {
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
      return result.success ? result.data : []
    } catch (error) {
      console.error('Error fetching overdue items:', error)
      return []
    }
  }

  async fetchMaintenanceItems(): Promise<any[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/inventory/reports/maintenance`, {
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
      return result.success ? result.data : []
    } catch (error) {
      console.error('Error fetching maintenance items:', error)
      return []
    }
  }
}

export const inventoryService = new InventoryService()