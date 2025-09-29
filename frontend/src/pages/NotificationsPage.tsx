import React from 'react'
import { Bell } from 'lucide-react'

const NotificationsPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="relative">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 to-cyan-500/10 rounded-3xl"></div>
        <div className="relative bg-white/80 backdrop-blur-glass rounded-3xl border border-white/20 shadow-premium p-6">
          <div className="flex items-center space-x-4">
            <div className="flex items-center justify-center w-16 h-16 bg-gradient-to-r from-blue-500 to-cyan-600 rounded-2xl shadow-glow-blue">
              <Bell className="h-8 w-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Notifications</h1>
              <p className="text-lg text-gray-600 mt-1">
                Manage school announcements and communication
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white/80 backdrop-blur-glass rounded-3xl border border-white/20 shadow-premium p-6">
        <div className="text-center py-12">
          <Bell className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">Notifications System</h3>
          <p className="text-gray-600 mb-6">
            The notification management system will be implemented here.
          </p>
          <div className="text-sm text-gray-500">
            This feature is coming soon and will include:
            <ul className="mt-2 space-y-1">
              <li>• School-wide announcements</li>
              <li>• Parent-teacher communication</li>
              <li>• Event notifications</li>
              <li>• Academic alerts</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

export default NotificationsPage