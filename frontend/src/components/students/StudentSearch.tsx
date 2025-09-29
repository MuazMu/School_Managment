import React, { useState, useCallback, useEffect, useRef } from 'react'
import { Search, Filter, X, ChevronDown } from 'lucide-react'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { StudentFilters } from '@/types/student'
import { cn } from '@/lib/utils'

interface StudentSearchProps {
  filters: StudentFilters
  onFiltersChange: (filters: StudentFilters) => void
  onSearch: (query: string) => void
  isLoading?: boolean
  className?: string
}

const GRADE_LEVELS = [
  'Kindergarten',
  'Grade 1',
  'Grade 2',
  'Grade 3',
  'Grade 4',
  'Grade 5',
  'Grade 6',
  'Grade 7',
  'Grade 8',
  'Grade 9',
  'Grade 10',
  'Grade 11',
  'Grade 12'
]

const STUDENT_STATUSES = [
  'Active',
  'Graduated',
  'Transferred',
  'Dropped Out',
  'On Leave'
]

const BLOOD_GROUPS = [
  'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'
]

const GENDERS = ['Male', 'Female', 'Other']

export const StudentSearch: React.FC<StudentSearchProps> = ({
  filters,
  onFiltersChange,
  onSearch,
  isLoading = false,
  className
}) => {
  const [searchQuery, setSearchQuery] = useState(filters.search || '')
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false)
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  // Debounced search effect
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current)
    }

    // Only trigger search if the query has actually changed
    if (searchQuery === (filters.search || '')) {
      return
    }

    searchTimeoutRef.current = setTimeout(() => {
      onSearch(searchQuery)
      // Use a functional update to avoid stale closure
      onFiltersChange(prevFilters => ({ ...prevFilters, search: searchQuery, page: 1 }))
    }, 300)

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current)
      }
    }
  }, [searchQuery, onSearch, onFiltersChange, filters.search])

  const handleFilterChange = (key: keyof StudentFilters, value: string | undefined) => {
    const newFilters = { ...filters, [key]: value, page: 1 }
    if (!value || value === '' || value === 'all') {
      delete newFilters[key]
    }
    onFiltersChange(newFilters)
  }

  const clearAllFilters = () => {
    setSearchQuery('')
    onSearch('')
    onFiltersChange({ page: 1, limit: filters.limit })
    setShowAdvancedFilters(false)
  }

  const getActiveFiltersCount = () => {
    const filterKeys = ['gradeLevel', 'section', 'status', 'gender', 'bloodGroup'] as const
    return filterKeys.filter(key => filters[key] && filters[key] !== '').length
  }

  const activeFiltersCount = getActiveFiltersCount()
  const hasActiveFilters = activeFiltersCount > 0 || searchQuery

  return (
    <div className={cn('space-y-4', className)}>
      {/* Main Search Bar */}
      <div className="relative">
        <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-white/5 rounded-2xl"></div>
        <div className="relative bg-white/80 backdrop-blur-glass rounded-2xl border border-white/20 shadow-premium p-6">
          <div className="flex items-center space-x-4">
            {/* Search Input */}
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                type="text"
                placeholder="Search by name, student ID, phone, email, mother's name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 pr-4 bg-white/80 backdrop-blur-sm border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
                disabled={isLoading}
              />
              {isLoading && (
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                  <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                </div>
              )}
            </div>

            {/* Advanced Filters Toggle */}
            <Button
              variant="outline"
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              className={cn(
                'flex items-center px-4 py-2 border border-gray-300 rounded-lg hover:bg-white/50 transition-all duration-200',
                showAdvancedFilters && 'bg-blue-50 border-blue-300 text-blue-700'
              )}
              disabled={isLoading}
            >
              <Filter className="h-4 w-4 mr-2" />
              Filters
              {activeFiltersCount > 0 && (
                <Badge variant="secondary" className="ml-2 h-5 w-5 p-0 flex items-center justify-center text-xs">
                  {activeFiltersCount}
                </Badge>
              )}
              <ChevronDown className={cn(
                'h-4 w-4 ml-2 transition-transform duration-200',
                showAdvancedFilters && 'rotate-180'
              )} />
            </Button>

            {/* Clear Filters */}
            {hasActiveFilters && (
              <Button
                variant="ghost"
                onClick={clearAllFilters}
                className="text-gray-500 hover:text-gray-700 px-3"
                disabled={isLoading}
              >
                <X className="h-4 w-4 mr-1" />
                Clear
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Advanced Filters */}
      {showAdvancedFilters && (
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-white/5 rounded-2xl"></div>
          <div className="relative bg-white/80 backdrop-blur-glass rounded-2xl border border-white/20 shadow-premium p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
              {/* Grade Level Filter */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Grade Level</label>
                <Select
                  value={filters.gradeLevel || 'all'}
                  onValueChange={(value) => handleFilterChange('gradeLevel', value)}
                >
                  <SelectTrigger className="bg-white/80 backdrop-blur-sm">
                    <SelectValue placeholder="All Grades" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Grades</SelectItem>
                    {GRADE_LEVELS.map((grade) => (
                      <SelectItem key={grade} value={grade}>
                        {grade}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Section Filter */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Section</label>
                <Select
                  value={filters.section || 'all'}
                  onValueChange={(value) => handleFilterChange('section', value)}
                >
                  <SelectTrigger className="bg-white/80 backdrop-blur-sm">
                    <SelectValue placeholder="All Sections" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Sections</SelectItem>
                    <SelectItem value="A">Section A</SelectItem>
                    <SelectItem value="B">Section B</SelectItem>
                    <SelectItem value="C">Section C</SelectItem>
                    <SelectItem value="D">Section D</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Status Filter */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Status</label>
                <Select
                  value={filters.status || 'all'}
                  onValueChange={(value) => handleFilterChange('status', value)}
                >
                  <SelectTrigger className="bg-white/80 backdrop-blur-sm">
                    <SelectValue placeholder="All Statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    {STUDENT_STATUSES.map((status) => (
                      <SelectItem key={status} value={status}>
                        {status}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Gender Filter */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Gender</label>
                <Select
                  value={filters.gender || 'all'}
                  onValueChange={(value) => handleFilterChange('gender', value)}
                >
                  <SelectTrigger className="bg-white/80 backdrop-blur-sm">
                    <SelectValue placeholder="All Genders" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Genders</SelectItem>
                    {GENDERS.map((gender) => (
                      <SelectItem key={gender} value={gender}>
                        {gender}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Blood Group Filter */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Blood Group</label>
                <Select
                  value={filters.bloodGroup || 'all'}
                  onValueChange={(value) => handleFilterChange('bloodGroup', value)}
                >
                  <SelectTrigger className="bg-white/80 backdrop-blur-sm">
                    <SelectValue placeholder="All Blood Groups" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Blood Groups</SelectItem>
                    {BLOOD_GROUPS.map((bloodGroup) => (
                      <SelectItem key={bloodGroup} value={bloodGroup}>
                        {bloodGroup}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Active Filters Display */}
            {activeFiltersCount > 0 && (
              <div className="flex items-center space-x-2 mt-4 pt-4 border-t border-gray-200">
                <span className="text-sm font-medium text-gray-700">Active filters:</span>
                <div className="flex flex-wrap gap-2">
                  {filters.gradeLevel && (
                    <Badge variant="secondary" className="flex items-center gap-1">
                      Grade: {filters.gradeLevel}
                      <X
                        className="h-3 w-3 cursor-pointer hover:text-red-500"
                        onClick={() => handleFilterChange('gradeLevel', '')}
                      />
                    </Badge>
                  )}
                  {filters.section && (
                    <Badge variant="secondary" className="flex items-center gap-1">
                      Section: {filters.section}
                      <X
                        className="h-3 w-3 cursor-pointer hover:text-red-500"
                        onClick={() => handleFilterChange('section', '')}
                      />
                    </Badge>
                  )}
                  {filters.status && (
                    <Badge variant="secondary" className="flex items-center gap-1">
                      Status: {filters.status}
                      <X
                        className="h-3 w-3 cursor-pointer hover:text-red-500"
                        onClick={() => handleFilterChange('status', '')}
                      />
                    </Badge>
                  )}
                  {filters.gender && (
                    <Badge variant="secondary" className="flex items-center gap-1">
                      Gender: {filters.gender}
                      <X
                        className="h-3 w-3 cursor-pointer hover:text-red-500"
                        onClick={() => handleFilterChange('gender', '')}
                      />
                    </Badge>
                  )}
                  {filters.bloodGroup && (
                    <Badge variant="secondary" className="flex items-center gap-1">
                      Blood: {filters.bloodGroup}
                      <X
                        className="h-3 w-3 cursor-pointer hover:text-red-500"
                        onClick={() => handleFilterChange('bloodGroup', '')}
                      />
                    </Badge>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default StudentSearch