import React from 'react';
import { ComponentPlaceholder } from '../placeholder/ComponentPlaceholder';
import { Users } from 'lucide-react';

export const ParentPortal: React.FC = () => (
  <div className="relative">
    <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-white/5 rounded-2xl"></div>
    <div className="relative bg-white/80 backdrop-blur-glass rounded-2xl border border-white/20 shadow-premium p-6">
      <ComponentPlaceholder
        title="Parent Portal"
        description="Parent access to student information, grades, and communication."
        icon={Users}
      />
    </div>
  </div>
);