import React, { useState } from 'react'
import { BookOpen, Grid3X3, List } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { ClassManagement } from '@/components/academics/ClassManagement'
import EnhancedClassPage from '@/components/academics/EnhancedClassPage'

const ClassesPage: React.FC = () => {
  const [viewMode, setViewMode] = useState<'classic' | 'enhanced'>('enhanced')

  return (
    <div className="space-y-6">
      <div className="relative">
        <div className="absolute inset-0 bg-gradient-to-r from-academic-500/10 to-blue-500/10 rounded-3xl"></div>
        <div className="relative bg-white/80 backdrop-blur-glass rounded-3xl border border-white/20 shadow-premium p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="flex items-center justify-center w-16 h-16 bg-gradient-to-r from-academic-500 to-blue-600 rounded-2xl shadow-glow-academic">
                <BookOpen className="h-8 w-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Class Management</h1>
                <p className="text-lg text-gray-600 mt-1">
                  Comprehensive class management and academic organization
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 bg-white/60 backdrop-blur-sm border border-white/40 rounded-xl p-1">
              <Button
                variant={viewMode === 'enhanced' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('enhanced')}
                className={`h-8 px-3 rounded-lg ${viewMode === 'enhanced' ? 'bg-blue-600 text-white' : 'text-slate-600'}`}
              >
                <Grid3X3 className="h-4 w-4 mr-1" />
                Enhanced
              </Button>
              <Button
                variant={viewMode === 'classic' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('classic')}
                className={`h-8 px-3 rounded-lg ${viewMode === 'classic' ? 'bg-blue-600 text-white' : 'text-slate-600'}`}
              >
                <List className="h-4 w-4 mr-1" />
                Classic
              </Button>
            </div>
          </div>
        </div>
      </div>

      {viewMode === 'enhanced' ? (
        <EnhancedClassPage />
      ) : (
        <ClassManagement />
      )}
    </div>
  )
}

export default ClassesPage