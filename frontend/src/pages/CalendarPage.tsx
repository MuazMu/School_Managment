import React from 'react';
import { PlaceholderPage } from '@/components/placeholder/PlaceholderPage';
import { Calendar } from 'lucide-react';

const CalendarPage: React.FC = () => {
  return (
    <PlaceholderPage
      title="Academic Calendar"
      description="Manage school events, holidays, and important dates"
      icon={Calendar}
      features={[
        'Academic year planning',
        'Event scheduling and management',
        'Holiday calendar management',
        'Important date notifications',
        'Calendar sharing and sync',
        'Recurring event management'
      ]}
    />
  );
};

export default CalendarPage;