import React, { useState, useEffect, useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Search,
  Filter,
  X,
  Calendar,
  Users,
  Briefcase,
  Clock,
  BookOpen,
  ChevronDown,
  RotateCcw
} from 'lucide-react'
import { TeacherFilters, DepartmentOption, SubjectOption } from '@/types/teacher'
import { teacherService } from '@/services/teacherService'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/Badge'
import { cn } from '@/lib/utils'
import { useDebounce } from '@/hooks/useDebounce'

interface TeacherSearchProps {
  filters: TeacherFilters
  onFiltersChange: (filters: TeacherFilters) => void
  onSearch: (query: string) => void
  isLoading?: boolean
}

const DEFAULT_FILTERS: TeacherFilters = {
  page: 1,
  limit: 30,
  search: '',
  sortBy: 'firstName',
  sortOrder: 'asc'
}

export const TeacherSearch: React.FC<TeacherSearchProps> = ({
  filters,
  onFiltersChange,
  onSearch,
  isLoading = false
}) => {
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [searchQuery, setSearchQuery] = useState(filters.search || '')
  const [localFilters, setLocalFilters] = useState<TeacherFilters>(filters)

  // Debounce search query
  const debouncedSearchQuery = useDebounce(searchQuery, 300)

  // Fetch departments and subjects for filter options
  const { data: departments = [] } = useQuery<DepartmentOption[]>({
    queryKey: ['departments'],
    queryFn: () => teacherService.fetchDepartments(),
    staleTime: 10 * 60 * 1000, // 10 minutes
  })

  const { data: subjects = [] } = useQuery<SubjectOption[]>({
    queryKey: ['subjects'],
    queryFn: () => teacherService.fetchSubjects(),
    staleTime: 10 * 60 * 1000, // 10 minutes
  })

  // Handle debounced search
  useEffect(() => {
    if (debouncedSearchQuery !== filters.search) {
      onSearch(debouncedSearchQuery)
    }
  }, [debouncedSearchQuery, filters.search, onSearch])

  // Update local filters when props change
  useEffect(() => {
    setLocalFilters(filters)
    setSearchQuery(filters.search || '')
  }, [filters])

  const handleFilterChange = useCallback((key: keyof TeacherFilters, value: any) => {
    const newFilters = { ...localFilters, [key]: value, page: 1 }
    setLocalFilters(newFilters)
    onFiltersChange(newFilters)
  }, [localFilters, onFiltersChange])

  const handleSearchChange = useCallback((value: string) => {
    setSearchQuery(value)
  }, [])

  const clearFilters = useCallback(() => {
    const clearedFilters = { ...DEFAULT_FILTERS }
    setLocalFilters(clearedFilters)
    setSearchQuery('')
    onFiltersChange(clearedFilters)
    setShowAdvanced(false)
  }, [onFiltersChange])

  const clearFilter = useCallback((key: keyof TeacherFilters) => {
    handleFilterChange(key, undefined)
  }, [handleFilterChange])

  // Calculate active filter count
  const activeFilterCount = Object.entries(localFilters).filter(([key, value]) =>
    key !== 'page' && key !== 'limit' && key !== 'search' &&
    key !== 'sortBy' && key !== 'sortOrder' &&
    value !== undefined && value !== ''
  ).length

  // Get unique specializations from subjects
  const specializations = [...new Set(subjects.map(subject => subject.name))].sort()

  // Get experience ranges
  const experienceRanges = [
    { label: 'Fresh (0-2 years)', value: '0-2' },
    { label: 'Junior (3-5 years)', value: '3-5' },
    { label: 'Mid-level (6-10 years)', value: '6-10' },
    { label: 'Senior (10+ years)', value: '10+' },
  ]

  // Get hire year options (last 20 years)
  const currentYear = new Date().getFullYear()
  const hireYears = Array.from({ length: 20 }, (_, i) => currentYear - i)

  return (
    <div className="relative">
      <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-white/5 rounded-2xl"></div>
      <div className="relative bg-white/80 backdrop-blur-glass rounded-2xl border border-white/20 shadow-premium p-6">

        {/* Main Search Bar */}
        <div className="flex items-center space-x-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
            <Input
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search teachers by name, employee ID, email, phone, or specialization..."
              className="pl-10 pr-4 py-3 text-lg"
              disabled={isLoading}
            />
            {searchQuery && (
              <button
                onClick={() => handleSearchChange('')}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>

          <Button
            variant="outline"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className={cn(
              "flex items-center space-x-2 transition-all duration-200",
              showAdvanced && "bg-blue-50 border-blue-200 text-blue-700"
            )}
          >
            <Filter className="h-4 w-4" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <Badge variant="secondary" className="ml-1">
                {activeFilterCount}
              </Badge>
            )}
            <ChevronDown className={cn(
              "h-4 w-4 transition-transform duration-200",
              showAdvanced && "transform rotate-180"
            )} />
          </Button>

          {(activeFilterCount > 0 || searchQuery) && (
            <Button
              variant="outline"
              onClick={clearFilters}
              className="flex items-center space-x-2 text-gray-600 hover:text-gray-800"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Clear All</span>
            </Button>
          )}
        </div>

        {/* Active Filters Display */}
        {(activeFilterCount > 0 || searchQuery) && (
          <div className="flex flex-wrap gap-2 mb-4">
            {searchQuery && (
              <div className="flex items-center space-x-1 bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm">
                <Search className="h-3 w-3" />
                <span>Search: "{searchQuery}"</span>
                <button
                  onClick={() => handleSearchChange('')}
                  className="text-blue-600 hover:text-blue-800"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            )}

            {localFilters.department && (
              <div className="flex items-center space-x-1 bg-purple-100 text-purple-800 px-3 py-1 rounded-full text-sm">
                <Briefcase className="h-3 w-3" />
                <span>Department: {localFilters.department}</span>
                <button
                  onClick={() => clearFilter('department')}
                  className="text-purple-600 hover:text-purple-800"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            )}

            {localFilters.specialization && (
              <div className="flex items-center space-x-1 bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm">
                <BookOpen className="h-3 w-3" />
                <span>Subject: {localFilters.specialization}</span>
                <button
                  onClick={() => clearFilter('specialization')}
                  className="text-green-600 hover:text-green-800"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            )}

            {localFilters.status && (
              <div className="flex items-center space-x-1 bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-sm">
                <Users className="h-3 w-3" />
                <span>Status: {localFilters.status}</span>
                <button
                  onClick={() => clearFilter('status')}
                  className="text-yellow-600 hover:text-yellow-800"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            )}

            {localFilters.employmentType && (
              <div className="flex items-center space-x-1 bg-indigo-100 text-indigo-800 px-3 py-1 rounded-full text-sm">
                <Clock className="h-3 w-3" />
                <span>Type: {localFilters.employmentType}</span>
                <button
                  onClick={() => clearFilter('employmentType')}
                  className="text-indigo-600 hover:text-indigo-800"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            )}

            {localFilters.experienceRange && (
              <div className="flex items-center space-x-1 bg-orange-100 text-orange-800 px-3 py-1 rounded-full text-sm">
                <Calendar className="h-3 w-3" />
                <span>Experience: {experienceRanges.find(r => r.value === localFilters.experienceRange)?.label}</span>
                <button
                  onClick={() => clearFilter('experienceRange')}
                  className="text-orange-600 hover:text-orange-800"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Advanced Filters */}
        {showAdvanced && (
          <div className="border-t pt-6 mt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">

              {/* Department Filter */}
              <div>
                <Label htmlFor="department">Department</Label>
                <Select
                  value={localFilters.department || ''}
                  onValueChange={(value) => handleFilterChange('department', value || undefined)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="All departments" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All departments</SelectItem>
                    {departments.map((dept) => (
                      <SelectItem key={dept.id} value={dept.name}>
                        {dept.name} ({dept.totalTeachers})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Subject Specialization Filter */}
              <div>
                <Label htmlFor="specialization">Subject Specialization</Label>
                <Select
                  value={localFilters.specialization || ''}
                  onValueChange={(value) => handleFilterChange('specialization', value || undefined)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="All subjects" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All subjects</SelectItem>
                    {specializations.map((spec) => (
                      <SelectItem key={spec} value={spec}>
                        {spec}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Status Filter */}
              <div>
                <Label htmlFor="status">Employment Status</Label>
                <Select
                  value={localFilters.status || ''}
                  onValueChange={(value) => handleFilterChange('status', value || undefined)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="All statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All statuses</SelectItem>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="On Leave">On Leave</SelectItem>
                    <SelectItem value="Resigned">Resigned</SelectItem>
                    <SelectItem value="Retired">Retired</SelectItem>
                    <SelectItem value="Suspended">Suspended</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Employment Type Filter */}
              <div>
                <Label htmlFor="employmentType">Employment Type</Label>
                <Select
                  value={localFilters.employmentType || ''}
                  onValueChange={(value) => handleFilterChange('employmentType', value || undefined)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="All types" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All types</SelectItem>
                    <SelectItem value="Full-time">Full-time</SelectItem>
                    <SelectItem value="Part-time">Part-time</SelectItem>
                    <SelectItem value="Contract">Contract</SelectItem>
                    <SelectItem value="Substitute">Substitute</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Experience Range Filter */}
              <div>
                <Label htmlFor="experienceRange">Experience Level</Label>
                <Select
                  value={localFilters.experienceRange || ''}
                  onValueChange={(value) => handleFilterChange('experienceRange', value || undefined)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="All levels" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All levels</SelectItem>
                    {experienceRanges.map((range) => (
                      <SelectItem key={range.value} value={range.value}>
                        {range.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Position Filter */}
              <div>
                <Label htmlFor="position">Position</Label>
                <Input
                  value={localFilters.position || ''}
                  onChange={(e) => handleFilterChange('position', e.target.value || undefined)}
                  placeholder="e.g., Head of Department"
                />
              </div>

              {/* Hire Year Filter */}
              <div>
                <Label htmlFor="hireYear">Hire Year</Label>
                <Select
                  value={localFilters.hireYear || ''}
                  onValueChange={(value) => handleFilterChange('hireYear', value || undefined)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="All years" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All years</SelectItem>
                    {hireYears.map((year) => (
                      <SelectItem key={year} value={year.toString()}>
                        {year}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Sort Options */}
              <div>
                <Label htmlFor="sortBy">Sort By</Label>
                <Select
                  value={localFilters.sortBy || 'firstName'}
                  onValueChange={(value) => handleFilterChange('sortBy', value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="firstName">First Name</SelectItem>
                    <SelectItem value="lastName">Last Name</SelectItem>
                    <SelectItem value="employeeId">Employee ID</SelectItem>
                    <SelectItem value="department">Department</SelectItem>
                    <SelectItem value="yearsOfExperience">Experience</SelectItem>
                    <SelectItem value="hireDate">Hire Date</SelectItem>
                    <SelectItem value="workloadHours">Workload</SelectItem>
                    <SelectItem value="totalStudents">Total Students</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Sort Order Toggle */}
            <div className="flex items-center space-x-4 mt-4">
              <Label htmlFor="sortOrder">Sort Order</Label>
              <div className="flex items-center space-x-2">
                <Button
                  type="button"
                  variant={localFilters.sortOrder === 'asc' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => handleFilterChange('sortOrder', 'asc')}
                >
                  Ascending
                </Button>
                <Button
                  type="button"
                  variant={localFilters.sortOrder === 'desc' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => handleFilterChange('sortOrder', 'desc')}
                >
                  Descending
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}