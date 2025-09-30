import React, { useState } from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/Badge';
import { Building2, ChevronDown, CheckCircle, Globe } from 'lucide-react';
import { useBranch } from '@/contexts/BranchContext';
import { useAuth } from '@/contexts/AuthContext';

const BranchSelector: React.FC = () => {
  const { branches, selectedBranch, selectBranch, isAllBranchesSelected } = useBranch();
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);

  // Check if user can see all branches
  const canSeeAllBranches = user?.role === 'superadmin' ||
    user?.role === 'admin' ||
    user?.role === 'super_admin' ||
    (user?.branchIds && user.branchIds.length > 1);

  if (!branches || branches.length === 0) {
    return null;
  }

  // If user has access to only one branch, don't show selector
  if (!canSeeAllBranches && branches.length === 2) { // 2 because of "All Branches" option
    const userBranch = branches.find(b => b.id !== 'all');
    return (
      <div className="flex items-center space-x-2 px-3 py-2 bg-white/60 backdrop-blur-sm rounded-lg border border-white/50">
        <Building2 className="w-4 h-4 text-gray-600" />
        <span className="text-sm font-medium text-gray-900">{userBranch?.name}</span>
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="group flex items-center space-x-3 px-4 py-2.5 bg-gradient-to-r from-white/80 via-white/70 to-white/60 backdrop-blur-sm rounded-xl border border-white/50 hover:border-blue-200 transition-all duration-300 hover:shadow-lg"
      >
        <div className="flex items-center space-x-2">
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
            isAllBranchesSelected
              ? 'bg-gradient-to-br from-purple-100 to-indigo-100'
              : 'bg-gradient-to-br from-blue-100 to-cyan-100'
          }`}>
            {isAllBranchesSelected ? (
              <Globe className="w-4 h-4 text-purple-600" />
            ) : (
              <Building2 className="w-4 h-4 text-blue-600" />
            )}
          </div>
          <div className="text-left">
            <p className="text-xs text-gray-500 font-medium">Current Branch</p>
            <p className="text-sm font-semibold text-gray-900">
              {selectedBranch === 'all' ? 'All Branches' : branches.find(b => b.id === selectedBranch)?.name || 'Select Branch'}
            </p>
          </div>
        </div>
        <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Custom Dropdown */}
      {isOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />

          {/* Dropdown Content */}
          <div className="absolute top-full mt-2 w-72 bg-white/95 backdrop-blur-sm rounded-xl border border-white/50 shadow-2xl z-50 overflow-hidden animate-fadeInDown">
            <div className="p-2">
              <div className="px-3 py-2 mb-2 border-b border-gray-100">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Select Branch</p>
              </div>

              <div className="max-h-64 overflow-y-auto">
                {branches.map((branch) => {
                  const isSelected = branch.id === selectedBranch ||
                    (branch.id === 'all' && isAllBranchesSelected);

                  return (
                    <button
                      key={branch.id}
                      onClick={() => {
                        selectBranch(branch.id);
                        setIsOpen(false);
                      }}
                      className={`w-full px-3 py-2.5 rounded-lg flex items-center justify-between group transition-all duration-200 ${
                        isSelected
                          ? 'bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200'
                          : 'hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                          branch.id === 'all'
                            ? 'bg-gradient-to-br from-purple-100 to-indigo-100'
                            : 'bg-gradient-to-br from-blue-100 to-cyan-100'
                        }`}>
                          {branch.id === 'all' ? (
                            <Globe className="w-4 h-4 text-purple-600" />
                          ) : (
                            <Building2 className="w-4 h-4 text-blue-600" />
                          )}
                        </div>
                        <div className="text-left">
                          <p className={`text-sm font-medium ${
                            isSelected ? 'text-blue-900' : 'text-gray-900'
                          }`}>
                            {branch.name}
                          </p>
                          {branch.location && branch.id !== 'all' && (
                            <p className="text-xs text-gray-500">{branch.location}</p>
                          )}
                        </div>
                      </div>

                      {isSelected && (
                        <CheckCircle className="w-4 h-4 text-blue-600" />
                      )}

                      {branch.id !== 'all' && branch.isActive && (
                        <Badge className="ml-2 bg-green-100 text-green-800 border-green-200 text-xs">
                          Active
                        </Badge>
                      )}
                    </button>
                  );
                })}
              </div>

              {canSeeAllBranches && (
                <div className="mt-2 pt-2 border-t border-gray-100">
                  <div className="px-3 py-2 flex items-center justify-between text-xs text-gray-500">
                    <span>Access Level: {user?.role === 'superadmin' || user?.role === 'admin' ? 'Full Access' : 'Limited Access'}</span>
                    {branches.filter(b => b.id !== 'all' && b.isActive).length > 0 && (
                      <span>{branches.filter(b => b.id !== 'all' && b.isActive).length} Active</span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      <style jsx>{`
        @keyframes fadeInDown {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .animate-fadeInDown {
          animation: fadeInDown 0.2s ease-out;
        }
      `}</style>
    </div>
  );
};

export default BranchSelector;