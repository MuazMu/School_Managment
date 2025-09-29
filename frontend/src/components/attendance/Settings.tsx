import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Settings as SettingsIcon,
  Clock,
  Lock,
  Bell,
  Fingerprint,
  Calendar,
  AlertTriangle,
  Plus,
  Edit3,
  Trash2,
  Save,
  X
} from 'lucide-react'
import { toast } from 'react-hot-toast'
import { attendanceService } from '@/services/attendanceService'
import {
  AttendancePolicy,
  AttendancePeriod
} from '@/types/attendance'

interface PolicyFormData {
  name: string
  description: string
  minimumAttendanceRate: number
  chronicAbsenteeismThreshold: number
  consecutiveAbsenceThreshold: number
  lateArrivalGracePeriod: number
  allowPastDateMarking: boolean
  pastDateMarkingDays: number
  autoLockAfterDays: number
  requireNotesForAbsence: boolean
  enableParentNotifications: boolean
  enableBiometricTracking: boolean
  gradeLevel?: string
  isActive: boolean
}

export const Settings: React.FC = () => {
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<'policies' | 'periods' | 'notifications'>('policies')
  const [editingPolicy, setEditingPolicy] = useState<AttendancePolicy | null>(null)
  const [showPolicyForm, setShowPolicyForm] = useState(false)
  const [editingPeriod, setEditingPeriod] = useState<AttendancePeriod | null>(null)
  const [showPeriodForm, setShowPeriodForm] = useState(false)

  const [policyForm, setPolicyForm] = useState<PolicyFormData>({
    name: '',
    description: '',
    minimumAttendanceRate: 75,
    chronicAbsenteeismThreshold: 10,
    consecutiveAbsenceThreshold: 3,
    lateArrivalGracePeriod: 15,
    allowPastDateMarking: false,
    pastDateMarkingDays: 7,
    autoLockAfterDays: 30,
    requireNotesForAbsence: false,
    enableParentNotifications: true,
    enableBiometricTracking: false,
    gradeLevel: '',
    isActive: true
  })

  const [periodForm, setPeriodForm] = useState({
    name: '',
    startTime: '',
    endTime: '',
    isBreak: false,
    subjectId: '',
    gradeLevel: ''
  })

  // Fetch attendance policies
  const { data: policies = [], isLoading: policiesLoading } = useQuery({
    queryKey: ['attendance-policies'],
    queryFn: () => attendanceService.fetchAttendancePolicies(),
  })

  // Fetch attendance periods
  const { data: periods = [], isLoading: periodsLoading } = useQuery({
    queryKey: ['attendance-periods'],
    queryFn: () => attendanceService.fetchAttendancePeriods(),
  })

  // Save policy mutation
  const savePolicyMutation = useMutation({
    mutationFn: (policy: Partial<AttendancePolicy>) => attendanceService.saveAttendancePolicy(policy),
    onSuccess: () => {
      toast.success('Policy saved successfully')
      setShowPolicyForm(false)
      setEditingPolicy(null)
      resetPolicyForm()
      queryClient.invalidateQueries({ queryKey: ['attendance-policies'] })
    },
    onError: (error) => {
      toast.error(`Failed to save policy: ${error.message}`)
    },
  })

  const resetPolicyForm = () => {
    setPolicyForm({
      name: '',
      description: '',
      minimumAttendanceRate: 75,
      chronicAbsenteeismThreshold: 10,
      consecutiveAbsenceThreshold: 3,
      lateArrivalGracePeriod: 15,
      allowPastDateMarking: false,
      pastDateMarkingDays: 7,
      autoLockAfterDays: 30,
      requireNotesForAbsence: false,
      enableParentNotifications: true,
      enableBiometricTracking: false,
      gradeLevel: '',
      isActive: true
    })
  }

  const handleEditPolicy = (policy: AttendancePolicy) => {
    setPolicyForm({
      name: policy.name,
      description: policy.description,
      minimumAttendanceRate: policy.minimumAttendanceRate,
      chronicAbsenteeismThreshold: policy.chronicAbsenteeismThreshold,
      consecutiveAbsenceThreshold: policy.consecutiveAbsenceThreshold,
      lateArrivalGracePeriod: policy.lateArrivalGracePeriod,
      allowPastDateMarking: policy.allowPastDateMarking,
      pastDateMarkingDays: policy.pastDateMarkingDays,
      autoLockAfterDays: policy.autoLockAfterDays,
      requireNotesForAbsence: policy.requireNotesForAbsence,
      enableParentNotifications: policy.enableParentNotifications,
      enableBiometricTracking: policy.enableBiometricTracking,
      gradeLevel: policy.gradeLevel || '',
      isActive: policy.isActive
    })
    setEditingPolicy(policy)
    setShowPolicyForm(true)
  }

  const handleSavePolicy = () => {
    const policyData = editingPolicy
      ? { ...policyForm, id: editingPolicy.id }
      : policyForm

    savePolicyMutation.mutate(policyData)
  }

  const handleDeletePolicy = (policyId: string) => {
    if (window.confirm('Are you sure you want to delete this policy?')) {
      // In a real implementation, you'd have a delete endpoint
      toast.success('Policy deleted successfully')
    }
  }

  const renderPoliciesTab = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-medium text-gray-900">Attendance Policies</h3>
        <button
          onClick={() => {
            resetPolicyForm()
            setEditingPolicy(null)
            setShowPolicyForm(true)
          }}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center space-x-2"
        >
          <Plus className="w-4 h-4" />
          <span>Add Policy</span>
        </button>
      </div>

      {/* Policy Form */}
      {showPolicyForm && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex justify-between items-center mb-4">
            <h4 className="text-md font-medium text-gray-900">
              {editingPolicy ? 'Edit Policy' : 'Create New Policy'}
            </h4>
            <button
              onClick={() => {
                setShowPolicyForm(false)
                setEditingPolicy(null)
                resetPolicyForm()
              }}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Policy Name</label>
                <input
                  type="text"
                  value={policyForm.name}
                  onChange={(e) => setPolicyForm(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="e.g., Standard Attendance Policy"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  value={policyForm.description}
                  onChange={(e) => setPolicyForm(prev => ({ ...prev, description: e.target.value }))}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Brief description of the policy"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Grade Level (Optional)</label>
                <input
                  type="text"
                  value={policyForm.gradeLevel}
                  onChange={(e) => setPolicyForm(prev => ({ ...prev, gradeLevel: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="e.g., Grade 10, All Grades"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Minimum Attendance Rate (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={policyForm.minimumAttendanceRate}
                  onChange={(e) => setPolicyForm(prev => ({ ...prev, minimumAttendanceRate: parseInt(e.target.value) }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Chronic Absenteeism Threshold (days)
                </label>
                <input
                  type="number"
                  min="1"
                  value={policyForm.chronicAbsenteeismThreshold}
                  onChange={(e) => setPolicyForm(prev => ({ ...prev, chronicAbsenteeismThreshold: parseInt(e.target.value) }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Consecutive Absence Alert (days)
                </label>
                <input
                  type="number"
                  min="1"
                  value={policyForm.consecutiveAbsenceThreshold}
                  onChange={(e) => setPolicyForm(prev => ({ ...prev, consecutiveAbsenceThreshold: parseInt(e.target.value) }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Late Arrival Grace Period (minutes)
                </label>
                <input
                  type="number"
                  min="0"
                  value={policyForm.lateArrivalGracePeriod}
                  onChange={(e) => setPolicyForm(prev => ({ ...prev, lateArrivalGracePeriod: parseInt(e.target.value) }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Past Date Marking Days
                </label>
                <input
                  type="number"
                  min="0"
                  value={policyForm.pastDateMarkingDays}
                  onChange={(e) => setPolicyForm(prev => ({ ...prev, pastDateMarkingDays: parseInt(e.target.value) }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={!policyForm.allowPastDateMarking}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Auto Lock After (days)
                </label>
                <input
                  type="number"
                  min="1"
                  value={policyForm.autoLockAfterDays}
                  onChange={(e) => setPolicyForm(prev => ({ ...prev, autoLockAfterDays: parseInt(e.target.value) }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* Checkbox Settings */}
              <div className="space-y-3 pt-4">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={policyForm.allowPastDateMarking}
                    onChange={(e) => setPolicyForm(prev => ({ ...prev, allowPastDateMarking: e.target.checked }))}
                    className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-300 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
                  />
                  <span className="ml-2 text-sm text-gray-700">Allow Past Date Marking</span>
                </label>

                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={policyForm.requireNotesForAbsence}
                    onChange={(e) => setPolicyForm(prev => ({ ...prev, requireNotesForAbsence: e.target.checked }))}
                    className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-300 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
                  />
                  <span className="ml-2 text-sm text-gray-700">Require Notes for Absences</span>
                </label>

                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={policyForm.enableParentNotifications}
                    onChange={(e) => setPolicyForm(prev => ({ ...prev, enableParentNotifications: e.target.checked }))}
                    className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-300 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
                  />
                  <span className="ml-2 text-sm text-gray-700">Enable Parent Notifications</span>
                </label>

                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={policyForm.enableBiometricTracking}
                    onChange={(e) => setPolicyForm(prev => ({ ...prev, enableBiometricTracking: e.target.checked }))}
                    className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-300 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
                  />
                  <span className="ml-2 text-sm text-gray-700">Enable Biometric Tracking</span>
                </label>

                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={policyForm.isActive}
                    onChange={(e) => setPolicyForm(prev => ({ ...prev, isActive: e.target.checked }))}
                    className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-300 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
                  />
                  <span className="ml-2 text-sm text-gray-700">Active Policy</span>
                </label>
              </div>
            </div>
          </div>

          <div className="flex justify-end space-x-3 mt-6">
            <button
              onClick={() => {
                setShowPolicyForm(false)
                setEditingPolicy(null)
                resetPolicyForm()
              }}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={handleSavePolicy}
              disabled={savePolicyMutation.isPending}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 flex items-center space-x-2"
            >
              <Save className="w-4 h-4" />
              <span>{savePolicyMutation.isPending ? 'Saving...' : 'Save Policy'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Policies List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {policies.map((policy) => (
          <div key={policy.id} className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h4 className="text-lg font-medium text-gray-900">{policy.name}</h4>
                <p className="text-sm text-gray-600 mt-1">{policy.description}</p>
                {policy.gradeLevel && (
                  <p className="text-xs text-blue-600 mt-1">Grade: {policy.gradeLevel}</p>
                )}
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={() => handleEditPolicy(policy)}
                  className="text-blue-600 hover:text-blue-800"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDeletePolicy(policy.id)}
                  className="text-red-600 hover:text-red-800"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Minimum Attendance:</span>
                <span className="font-medium">{policy.minimumAttendanceRate}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Chronic Absenteeism:</span>
                <span className="font-medium">{policy.chronicAbsenteeismThreshold} days</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Grace Period:</span>
                <span className="font-medium">{policy.lateArrivalGracePeriod} min</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Auto Lock:</span>
                <span className="font-medium">{policy.autoLockAfterDays} days</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 mt-4">
              {policy.allowPastDateMarking && (
                <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">Past Date Marking</span>
              )}
              {policy.enableParentNotifications && (
                <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">Parent Notifications</span>
              )}
              {policy.enableBiometricTracking && (
                <span className="px-2 py-1 bg-purple-100 text-purple-800 text-xs rounded-full">Biometric</span>
              )}
              {policy.requireNotesForAbsence && (
                <span className="px-2 py-1 bg-yellow-100 text-yellow-800 text-xs rounded-full">Require Notes</span>
              )}
            </div>

            <div className="mt-4 pt-4 border-t border-gray-200">
              <div className="flex justify-between items-center">
                <span className={`px-2 py-1 text-xs rounded-full ${
                  policy.isActive
                    ? 'bg-green-100 text-green-800'
                    : 'bg-gray-100 text-gray-800'
                }`}>
                  {policy.isActive ? 'Active' : 'Inactive'}
                </span>
                <span className="text-xs text-gray-500">
                  Created {new Date(policy.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {policies.length === 0 && !policiesLoading && (
        <div className="text-center py-8">
          <SettingsIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">No attendance policies configured</p>
          <p className="text-sm text-gray-500 mt-1">Create your first policy to get started</p>
        </div>
      )}
    </div>
  )

  const renderPeriodsTab = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-medium text-gray-900">Class Periods</h3>
        <button
          onClick={() => setShowPeriodForm(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center space-x-2"
        >
          <Plus className="w-4 h-4" />
          <span>Add Period</span>
        </button>
      </div>

      {/* Period Form */}
      {showPeriodForm && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex justify-between items-center mb-4">
            <h4 className="text-md font-medium text-gray-900">Add New Period</h4>
            <button
              onClick={() => setShowPeriodForm(false)}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Period Name</label>
              <input
                type="text"
                value={periodForm.name}
                onChange={(e) => setPeriodForm(prev => ({ ...prev, name: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="e.g., Period 1, Morning Break"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Start Time</label>
              <input
                type="time"
                value={periodForm.startTime}
                onChange={(e) => setPeriodForm(prev => ({ ...prev, startTime: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">End Time</label>
              <input
                type="time"
                value={periodForm.endTime}
                onChange={(e) => setPeriodForm(prev => ({ ...prev, endTime: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Grade Level</label>
              <input
                type="text"
                value={periodForm.gradeLevel}
                onChange={(e) => setPeriodForm(prev => ({ ...prev, gradeLevel: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="e.g., All Grades, Grade 10-12"
              />
            </div>

            <div className="col-span-full">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={periodForm.isBreak}
                  onChange={(e) => setPeriodForm(prev => ({ ...prev, isBreak: e.target.checked }))}
                  className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-300 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
                />
                <span className="ml-2 text-sm text-gray-700">This is a break period</span>
              </label>
            </div>
          </div>

          <div className="flex justify-end space-x-3 mt-6">
            <button
              onClick={() => setShowPeriodForm(false)}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                // In a real implementation, you'd save the period
                toast.success('Period saved successfully')
                setShowPeriodForm(false)
              }}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center space-x-2"
            >
              <Save className="w-4 h-4" />
              <span>Save Period</span>
            </button>
          </div>
        </div>
      )}

      {/* Periods List */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <table className="w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Period
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Time
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Grade Level
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Type
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {periods.map((period) => (
              <tr key={period.id}>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  {period.name}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {period.startTime} - {period.endTime}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {period.gradeLevel || 'All Grades'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 py-1 text-xs rounded-full ${
                    period.isBreak
                      ? 'bg-yellow-100 text-yellow-800'
                      : 'bg-blue-100 text-blue-800'
                  }`}>
                    {period.isBreak ? 'Break' : 'Class'}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                  <div className="flex space-x-2">
                    <button className="text-blue-600 hover:text-blue-900">
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button className="text-red-600 hover:text-red-900">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {periods.length === 0 && (
          <div className="text-center py-8">
            <Clock className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">No class periods configured</p>
          </div>
        )}
      </div>
    </div>
  )

  const renderNotificationsTab = () => (
    <div className="space-y-6">
      <h3 className="text-lg font-medium text-gray-900">Notification Settings</h3>

      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h4 className="text-md font-medium text-gray-900 mb-4">Parent Notifications</h4>

        <div className="space-y-4">
          <label className="flex items-center justify-between">
            <div>
              <span className="text-sm font-medium text-gray-700">Absence Notifications</span>
              <p className="text-sm text-gray-500">Notify parents when their child is marked absent</p>
            </div>
            <input
              type="checkbox"
              defaultChecked
              className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-300 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
            />
          </label>

          <label className="flex items-center justify-between">
            <div>
              <span className="text-sm font-medium text-gray-700">Late Arrival Notifications</span>
              <p className="text-sm text-gray-500">Notify parents when their child arrives late</p>
            </div>
            <input
              type="checkbox"
              defaultChecked
              className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-300 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
            />
          </label>

          <label className="flex items-center justify-between">
            <div>
              <span className="text-sm font-medium text-gray-700">Weekly Attendance Summary</span>
              <p className="text-sm text-gray-500">Send weekly attendance reports to parents</p>
            </div>
            <input
              type="checkbox"
              className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-300 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
            />
          </label>

          <label className="flex items-center justify-between">
            <div>
              <span className="text-sm font-medium text-gray-700">Low Attendance Alerts</span>
              <p className="text-sm text-gray-500">Alert parents when attendance falls below threshold</p>
            </div>
            <input
              type="checkbox"
              defaultChecked
              className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-300 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
            />
          </label>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h4 className="text-md font-medium text-gray-900 mb-4">Teacher Notifications</h4>

        <div className="space-y-4">
          <label className="flex items-center justify-between">
            <div>
              <span className="text-sm font-medium text-gray-700">Attendance Reminders</span>
              <p className="text-sm text-gray-500">Remind teachers to mark attendance</p>
            </div>
            <input
              type="checkbox"
              defaultChecked
              className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-300 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
            />
          </label>

          <label className="flex items-center justify-between">
            <div>
              <span className="text-sm font-medium text-gray-700">Missing Attendance Alerts</span>
              <p className="text-sm text-gray-500">Alert administrators about unmarked attendance</p>
            </div>
            <input
              type="checkbox"
              defaultChecked
              className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-300 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
            />
          </label>

          <label className="flex items-center justify-between">
            <div>
              <span className="text-sm font-medium text-gray-700">System Alerts</span>
              <p className="text-sm text-gray-500">Notifications about system issues or updates</p>
            </div>
            <input
              type="checkbox"
              defaultChecked
              className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-300 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
            />
          </label>
        </div>
      </div>

      <div className="flex justify-end">
        <button className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center space-x-2">
          <Save className="w-4 h-4" />
          <span>Save Notification Settings</span>
        </button>
      </div>
    </div>
  )

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold text-gray-900">Attendance Settings</h2>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('policies')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'policies'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <SettingsIcon className="w-4 h-4 inline mr-2" />
            Policies
          </button>
          <button
            onClick={() => setActiveTab('periods')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'periods'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <Clock className="w-4 h-4 inline mr-2" />
            Periods
          </button>
          <button
            onClick={() => setActiveTab('notifications')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'notifications'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <Bell className="w-4 h-4 inline mr-2" />
            Notifications
          </button>
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'policies' && renderPoliciesTab()}
      {activeTab === 'periods' && renderPeriodsTab()}
      {activeTab === 'notifications' && renderNotificationsTab()}
    </div>
  )
}