import React from 'react'
import { FileText } from 'lucide-react'
import { ExamManagement } from '@/components/academics/ExamManagement'

const ExamsPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="relative">
        <div className="absolute inset-0 bg-gradient-to-r from-purple-500/10 to-indigo-500/10 rounded-3xl"></div>
        <div className="relative bg-white/80 backdrop-blur-glass rounded-3xl border border-white/20 shadow-premium p-6">
          <div className="flex items-center space-x-4">
            <div className="flex items-center justify-center w-16 h-16 bg-gradient-to-r from-purple-500 to-indigo-600 rounded-2xl shadow-glow-purple">
              <FileText className="h-8 w-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Exam Management</h1>
              <p className="text-lg text-gray-600 mt-1">
                Comprehensive exam scheduling and assessment management
              </p>
            </div>
          </div>
        </div>
      </div>

      <ExamManagement />
    </div>
  )
}

export default ExamsPage