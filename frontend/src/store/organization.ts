import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { Organization, Branch } from '@/types'

interface OrganizationState {
  currentOrganization: Organization | null
  currentBranch: Branch | null
  branches: Branch[]
  isLoading: boolean
}

interface OrganizationStore extends OrganizationState {
  setCurrentOrganization: (organization: Organization) => void
  setCurrentBranch: (branch: Branch) => void
  setBranches: (branches: Branch[]) => void
  setLoading: (loading: boolean) => void
  fetchBranches: (organizationId: string) => Promise<void>
  switchBranch: (branchId: string) => void
  clearOrganization: () => void
}

export const useOrganizationStore = create<OrganizationStore>()(
  persist(
    (set, get) => ({
      currentOrganization: null,
      currentBranch: null,
      branches: [],
      isLoading: false,

      setCurrentOrganization: (organization: Organization) => {
        set({ currentOrganization: organization })
      },

      setCurrentBranch: (branch: Branch) => {
        set({ currentBranch: branch })
      },

      setBranches: (branches: Branch[]) => {
        set({ branches })
      },

      setLoading: (loading: boolean) => {
        set({ isLoading: loading })
      },

      fetchBranches: async (organizationId: string) => {
        set({ isLoading: true })
        try {
          // TODO: Replace with actual API call
          const response = await fetch(`/api/organizations/${organizationId}/branches`)

          if (!response.ok) {
            throw new Error('Failed to fetch branches')
          }

          const data = await response.json()
          set({ branches: data.branches, isLoading: false })
        } catch (error) {
          set({ isLoading: false })
          throw error
        }
      },

      switchBranch: (branchId: string) => {
        const { branches } = get()
        const branch = branches.find(b => b.id === branchId)
        if (branch) {
          set({ currentBranch: branch })
        }
      },

      clearOrganization: () => {
        set({
          currentOrganization: null,
          currentBranch: null,
          branches: [],
          isLoading: false,
        })
      },
    }),
    {
      name: 'organization-storage',
      partialize: (state) => ({
        currentOrganization: state.currentOrganization,
        currentBranch: state.currentBranch,
        branches: state.branches,
      }),
    }
  )
)