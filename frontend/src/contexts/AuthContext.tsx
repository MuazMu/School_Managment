import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, Organization } from '@/types';
import { apiClient } from '@/lib/api';

interface AuthContextType {
  user: User | null;
  organization: Organization | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  loading: boolean;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: React.ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for existing auth token and validate
    const checkAuth = async () => {
      try {
        const token = localStorage.getItem('auth_token');
        const storedOrganization = localStorage.getItem('organization');

        if (token) {
          // TODO: Validate token with backend
          // For now, check if we have stored organization data
          if (storedOrganization) {
            try {
              const org = JSON.parse(storedOrganization);
              setOrganization(org);
            } catch (e) {
              console.error('Failed to parse stored organization:', e);
            }
          }

          // You would normally validate the token with the backend here
          // and get fresh user data. For now, we'll rely on the login flow
          // to set proper user data.
        } else {
          // For demo purposes, create a mock admin user if no token exists
          const mockAdminUser: User = {
            id: 'demo-admin-1',
            email: 'admin@demo.com',
            name: 'Demo Administrator',
            role: 'superadmin',
            organizationId: 'demo-org-1',
            branchId: 'demo-branch-1',
            branchIds: ['demo-branch-1']
          };

          const mockOrganization: Organization = {
            id: 'demo-org-1',
            name: 'Demo School',
            slug: 'demo-school',
            logo: null,
            address: '123 Demo Street, Demo City',
            phone: '+1-555-DEMO',
            email: 'contact@demo.school',
            website: 'https://demo.school',
            description: 'A demonstration school for testing',
            isActive: true,
            settings: {
              theme: 'default',
              language: 'en',
              timezone: 'UTC',
              academicYear: {
                start: '2024-09-01',
                end: '2025-06-30'
              }
            }
          };

          setUser(mockAdminUser);
          setOrganization(mockOrganization);

          // Store mock data
          localStorage.setItem('auth_token', 'demo-token-admin');
          localStorage.setItem('organization', JSON.stringify(mockOrganization));
        }
      } catch (error) {
        console.error('Auth check failed:', error);
        localStorage.removeItem('auth_token');
        localStorage.removeItem('organization');
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  const login = async (email: string, password: string) => {
    try {
      setLoading(true);

      const data = await apiClient.login({ email, password });

      if (!data.success) {
        throw new Error(data.message || 'Login failed');
      }

      const user: User = {
        id: data.data?.user?.userId || data.user?.userId || data.user?.id || data.user?._id,
        email: data.data?.user?.email || data.user?.email,
        name: data.data?.user?.name || data.user?.name || `${data.user?.firstName || ''} ${data.user?.lastName || ''}`.trim(),
        role: data.data?.user?.role || data.user?.role,
        organizationId: data.data?.user?.organizationId || data.user?.organizationId,
        branchId: data.data?.user?.branchId || data.user?.branchId,
        branchIds: data.data?.user?.branchIds || data.user?.branchIds || [],
      };

      const organization: Organization | null = data.data?.organization || data.organization ? {
        id: data.data?.organization?.organizationId || data.organization?.organizationId || data.organization?.id,
        name: data.data?.organization?.name || data.organization?.name,
        slug: data.data?.organization?.slug || data.organization?.slug || '',
        logo: data.data?.organization?.logo || data.organization?.logo,
        address: data.data?.organization?.address || data.organization?.address || '',
        phone: data.data?.organization?.phone || data.organization?.phone || '',
        email: data.data?.organization?.email || data.organization?.email || '',
        website: data.data?.organization?.website || data.organization?.website,
        description: data.data?.organization?.description || data.organization?.description,
        isActive: data.data?.organization?.isActive ?? data.organization?.isActive ?? true,
        settings: data.data?.organization?.settings || data.organization?.settings || {
          theme: 'default',
          timeZone: 'UTC',
          currency: 'USD',
          language: 'en',
          academicYear: '2024-25',
          features: []
        },
        createdAt: data.data?.organization?.createdAt || data.organization?.createdAt || new Date().toISOString(),
        updatedAt: data.data?.organization?.updatedAt || data.organization?.updatedAt || new Date().toISOString()
      } : null;

      localStorage.setItem('auth_token', data.data?.tokens?.accessToken || data.tokens?.accessToken || data.token);
      localStorage.setItem('refresh_token', data.data?.tokens?.refreshToken || data.tokens?.refreshToken || '');

      if (organization) {
        localStorage.setItem('organization', JSON.stringify(organization));
      }

      setUser(user);
      setOrganization(organization);
    } catch (error) {
      console.error('Login failed:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      // Call logout API to invalidate server-side tokens
      await apiClient.logout();
    } catch (error) {
      console.error('Logout API call failed:', error);
      // Continue with local logout even if API call fails
    } finally {
      // Clean up local storage
      localStorage.removeItem('auth_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('organization');
      setUser(null);
      setOrganization(null);
    }
  };

  const value: AuthContextType = {
    user,
    organization,
    login,
    logout,
    loading,
    isAuthenticated: !!user,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};