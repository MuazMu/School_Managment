import React from 'react';
import { ComponentPlaceholder } from '../placeholder/ComponentPlaceholder';
import { Settings } from 'lucide-react';

export const SystemAdministration: React.FC = () => (
  <div className="relative">
    <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-white/5 rounded-2xl"></div>
    <div className="relative bg-white/80 backdrop-blur-glass rounded-2xl border border-white/20 shadow-premium p-6">
      <ComponentPlaceholder
        title="System Administration"
        description="System settings, user management, and administrative controls."
        icon={Settings}
      />
    </div>
  </div>
);