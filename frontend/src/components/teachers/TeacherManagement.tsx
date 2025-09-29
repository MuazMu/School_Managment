import React from 'react';
import { useNavigate } from 'react-router-dom';
import { GraduationCap, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export const TeacherManagement: React.FC = () => {
  const navigate = useNavigate();

  const handleNavigateToTeachers = () => {
    navigate('/teachers');
  };

  return (
    <div className="relative">
      <div className="absolute inset-0 bg-gradient-to-r from-purple-500/10 to-blue-500/10 rounded-2xl"></div>
      <div className="relative bg-white/80 backdrop-blur-glass rounded-2xl border border-white/20 shadow-premium p-6">
        <div className="text-center space-y-6">
          <div className="flex items-center justify-center w-16 h-16 bg-gradient-to-r from-purple-500 to-blue-600 rounded-2xl shadow-glow-purple mx-auto">
            <GraduationCap className="h-8 w-8 text-white" />
          </div>

          <div>
            <h3 className="text-2xl font-bold text-gray-900 mb-2">Teacher Management</h3>
            <p className="text-gray-600 mb-6">
              Comprehensive teacher management system with profiles, assignments, and performance tracking.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
                <h4 className="font-semibold text-purple-900 mb-2">Teacher Profiles</h4>
                <p className="text-sm text-purple-700">
                  Complete teacher information, qualifications, and contact details
                </p>
              </div>

              <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                <h4 className="font-semibold text-blue-900 mb-2">Class Assignments</h4>
                <p className="text-sm text-blue-700">
                  Manage class and subject assignments with workload tracking
                </p>
              </div>

              <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                <h4 className="font-semibold text-green-900 mb-2">Analytics & Reports</h4>
                <p className="text-sm text-green-700">
                  Performance metrics, statistics, and comprehensive reports
                </p>
              </div>
            </div>

            <Button
              onClick={handleNavigateToTeachers}
              className="bg-gradient-to-r from-purple-500 to-blue-600 text-white px-8 py-3 rounded-xl hover:shadow-glow-purple transition-all duration-200 hover:scale-105"
            >
              <ExternalLink className="h-5 w-5 mr-2" />
              Open Teacher Management
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};