import React from 'react';
import { ComponentPlaceholder } from '../placeholder/ComponentPlaceholder';
import { Bell } from 'lucide-react';

export const NotificationsManagement: React.FC = () => (
  <div className="relative">
    <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-white/5 rounded-2xl"></div>
    <div className="relative bg-white/80 backdrop-blur-glass rounded-2xl border border-white/20 shadow-premium p-6">
      <ComponentPlaceholder
        title="Notifications Management"
        description="Send and manage notifications to students, teachers, and parents."
        icon={Bell}
      />
    </div>
  </div>
);