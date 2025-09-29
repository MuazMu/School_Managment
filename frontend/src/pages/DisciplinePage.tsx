import React from 'react'
import { AlertTriangle } from 'lucide-react'
import { DisciplinaryManagement } from '@/components/discipline/DisciplinaryManagement'

const DisciplinePage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="relative">
        <div className="absolute inset-0 bg-gradient-to-r from-red-500/10 to-orange-500/10 rounded-3xl"></div>
        <div className="relative bg-white/80 backdrop-blur-glass rounded-3xl border border-white/20 shadow-premium p-6">
          <div className="flex items-center space-x-4">
            <div className="flex items-center justify-center w-16 h-16 bg-gradient-to-r from-red-500 to-orange-600 rounded-2xl shadow-glow-red">
              <AlertTriangle className="h-8 w-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Discipline Management</h1>
              <p className="text-lg text-gray-600 mt-1">
                Student behavior tracking and disciplinary action management
              </p>
            </div>
          </div>
        </div>
      </div>

      <DisciplinaryManagement />
    </div>
  )
}

export default DisciplinePage