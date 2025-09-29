import React, { createContext, useContext, useState, useEffect } from 'react';

interface Branch {
  id: string;
  name: string;
  location?: string;
  isActive: boolean;
}

interface BranchContextType {
  currentBranch: Branch | null;
  branches: Branch[];
  selectBranch: (branchId: string) => void;
  loading: boolean;
  selectedBranch: string | null;
  isHQRole: boolean;
  isAllBranchesSelected: boolean;
}

const BranchContext = createContext<BranchContextType | undefined>(undefined);

export const useBranch = () => {
  const context = useContext(BranchContext);
  if (context === undefined) {
    throw new Error('useBranch must be used within a BranchProvider');
  }
  return context;
};

interface BranchProviderProps {
  children: React.ReactNode;
}

export const BranchProvider: React.FC<BranchProviderProps> = ({ children }) => {
  const [currentBranch, setCurrentBranch] = useState<Branch | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBranch, setSelectedBranch] = useState<string | null>(null);
  const [isHQRole, setIsHQRole] = useState<boolean>(false);

  useEffect(() => {
    // Load branches and current branch selection
    const loadBranches = async () => {
      try {
        // TODO: Replace with actual API call
        const actualBranches: Branch[] = [
          { id: '1', name: 'Main Campus', location: 'Downtown', isActive: true },
          { id: '2', name: 'North Branch', location: 'North District', isActive: true },
          { id: '3', name: 'South Branch', location: 'South District', isActive: true },
        ];

        // Add "All Branches" as the default option
        const allBranchesOption: Branch = {
          id: 'all',
          name: 'All Branches',
          location: 'All Locations',
          isActive: true
        };

        const branchesWithAll = [allBranchesOption, ...actualBranches];
        setBranches(branchesWithAll);

        // Set default branch or load from localStorage
        const savedBranchId = localStorage.getItem('selected_branch_id');
        const defaultBranch = savedBranchId
          ? branchesWithAll.find(b => b.id === savedBranchId) || allBranchesOption
          : allBranchesOption;

        setCurrentBranch(defaultBranch);
        setSelectedBranch(defaultBranch.id);

        // Set isHQRole based on some logic (for now, default to true)
        setIsHQRole(true);
      } catch (error) {
        console.error('Failed to load branches:', error);
      } finally {
        setLoading(false);
      }
    };

    loadBranches();
  }, []);

  const selectBranch = (branchId: string) => {
    const branch = branches.find(b => b.id === branchId);
    if (branch) {
      setCurrentBranch(branch);
      setSelectedBranch(branchId);
      localStorage.setItem('selected_branch_id', branchId);
    }
  };

  const value: BranchContextType = {
    currentBranch,
    branches,
    selectBranch,
    loading,
    selectedBranch,
    isHQRole,
    isAllBranchesSelected: selectedBranch === 'all',
  };

  return (
    <BranchContext.Provider value={value}>
      {children}
    </BranchContext.Provider>
  );
};