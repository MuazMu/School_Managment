import React from 'react';
import { PlaceholderPage } from '@/components/placeholder/PlaceholderPage';
import { GraduationCap } from 'lucide-react';

const TeacherDashboardPage: React.FC = () => {
  return (
    <PlaceholderPage
      title="Teacher Dashboard"
      description="Dedicated dashboard for teacher activities and management"
      icon={GraduationCap}
      features={[
        'Class schedule overview',
        'Student attendance tracking',
        'Grade and assignment management',
        'Communication with parents',
        'Lesson plan management',
        'Performance analytics'
      ]}
    />
  );
};

export default TeacherDashboardPage;