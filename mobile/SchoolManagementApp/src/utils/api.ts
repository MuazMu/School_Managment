import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';

// Configuration
const BASE_URL = __DEV__
  ? 'http://localhost:5000/api' // Development
  : 'https://your-production-domain.com/api'; // Production

// Storage keys
const STORAGE_KEYS = {
  TOKEN: 'auth_token',
  REFRESH_TOKEN: 'refresh_token',
  USER: 'user_data',
  ORGANIZATION: 'organization_data'
} as const;

// Token management
export const tokenManager = {
  async getToken(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(STORAGE_KEYS.TOKEN);
    } catch (error) {
      console.error('Error getting token:', error);
      return null;
    }
  },

  async setToken(token: string): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.TOKEN, token);
    } catch (error) {
      console.error('Error setting token:', error);
    }
  },

  async removeToken(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([
        STORAGE_KEYS.TOKEN,
        STORAGE_KEYS.REFRESH_TOKEN,
        STORAGE_KEYS.USER,
        STORAGE_KEYS.ORGANIZATION
      ]);
    } catch (error) {
      console.error('Error removing tokens:', error);
    }
  },

  async getRefreshToken(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
    } catch (error) {
      console.error('Error getting refresh token:', error);
      return null;
    }
  },

  async setRefreshToken(refreshToken: string): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, refreshToken);
    } catch (error) {
      console.error('Error setting refresh token:', error);
    }
  }
};

// User data management
export const userManager = {
  async getUser(): Promise<any | null> {
    try {
      const userData = await AsyncStorage.getItem(STORAGE_KEYS.USER);
      return userData ? JSON.parse(userData) : null;
    } catch (error) {
      console.error('Error getting user data:', error);
      return null;
    }
  },

  async setUser(user: any): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
    } catch (error) {
      console.error('Error setting user data:', error);
    }
  },

  async getOrganization(): Promise<any | null> {
    try {
      const orgData = await AsyncStorage.getItem(STORAGE_KEYS.ORGANIZATION);
      return orgData ? JSON.parse(orgData) : null;
    } catch (error) {
      console.error('Error getting organization data:', error);
      return null;
    }
  },

  async setOrganization(organization: any): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.ORGANIZATION, JSON.stringify(organization));
    } catch (error) {
      console.error('Error setting organization data:', error);
    }
  }
};

// Request interceptor
async function makeAuthenticatedRequest(url: string, options: RequestInit = {}): Promise<Response> {
  const token = await tokenManager.getToken();

  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    (headers as any)['Authorization'] = `Bearer ${token}`;
  }

  const fullUrl = url.startsWith('http') ? url : `${BASE_URL}${url}`;

  let response = await fetch(fullUrl, {
    ...options,
    headers,
  });

  // Handle token refresh
  if (response.status === 401) {
    const refreshToken = await tokenManager.getRefreshToken();

    if (refreshToken) {
      try {
        // Attempt to refresh the token
        const refreshResponse = await fetch(`${BASE_URL}/auth/refresh`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${refreshToken}`
          }
        });

        if (refreshResponse.ok) {
          const refreshData = await refreshResponse.json();
          await tokenManager.setToken(refreshData.data.token);

          if (refreshData.data.refreshToken) {
            await tokenManager.setRefreshToken(refreshData.data.refreshToken);
          }

          // Retry the original request with the new token
          (headers as any)['Authorization'] = `Bearer ${refreshData.data.token}`;
          response = await fetch(fullUrl, {
            ...options,
            headers,
          });
        } else {
          // Refresh failed, redirect to login
          await tokenManager.removeToken();
          throw new Error('Session expired. Please login again.');
        }
      } catch (refreshError) {
        await tokenManager.removeToken();
        throw new Error('Session expired. Please login again.');
      }
    } else {
      await tokenManager.removeToken();
      throw new Error('Session expired. Please login again.');
    }
  }

  return response;
}

// Main API call function
export async function apiCall(
  endpoint: string,
  options: RequestInit = {},
  showAlert: boolean = true
): Promise<any> {
  try {
    const response = await makeAuthenticatedRequest(endpoint, options);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({
        message: `HTTP ${response.status}: ${response.statusText}`
      }));

      const errorMessage = errorData.message || errorData.error || 'An unexpected error occurred';

      if (showAlert) {
        Alert.alert('Error', errorMessage);
      }

      throw new Error(errorMessage);
    }

    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      return await response.json();
    } else {
      return await response.text();
    }
  } catch (error: any) {
    console.error('API Call Error:', error);

    if (showAlert && error.message !== 'Session expired. Please login again.') {
      Alert.alert('Network Error', error.message || 'Please check your internet connection');
    }

    throw error;
  }
}

// Authentication API calls
export const authAPI = {
  async login(email: string, password: string): Promise<any> {
    return await apiCall('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  async logout(): Promise<void> {
    try {
      await apiCall('/auth/logout', { method: 'POST' }, false);
    } catch (error) {
      // Ignore logout errors, we'll clear local storage anyway
    } finally {
      await tokenManager.removeToken();
    }
  },

  async register(userData: any): Promise<any> {
    return await apiCall('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  },

  async forgotPassword(email: string): Promise<any> {
    return await apiCall('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  async resetPassword(token: string, password: string): Promise<any> {
    return await apiCall('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, password }),
    });
  }
};

// Profile API calls
export const profileAPI = {
  async getProfile(): Promise<any> {
    return await apiCall('/auth/me');
  },

  async updateProfile(profileData: any): Promise<any> {
    return await apiCall('/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(profileData),
    });
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<any> {
    return await apiCall('/auth/change-password', {
      method: 'PATCH',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  }
};

// File upload helper
export async function uploadFile(
  endpoint: string,
  file: any,
  additionalFields: Record<string, string> = {}
): Promise<any> {
  try {
    const token = await tokenManager.getToken();

    const formData = new FormData();
    formData.append('file', {
      uri: file.uri,
      type: file.type,
      name: file.name,
    } as any);

    // Add additional fields
    Object.entries(additionalFields).forEach(([key, value]) => {
      formData.append(key, value);
    });

    const headers: any = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const fullUrl = endpoint.startsWith('http') ? endpoint : `${BASE_URL}${endpoint}`;

    const response = await fetch(fullUrl, {
      method: 'POST',
      headers,
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({
        message: `Upload failed: ${response.statusText}`
      }));
      throw new Error(errorData.message || 'Upload failed');
    }

    return await response.json();
  } catch (error: any) {
    console.error('File Upload Error:', error);
    Alert.alert('Upload Error', error.message || 'Failed to upload file');
    throw error;
  }
}

// Network status helper
export function isNetworkError(error: any): boolean {
  return !!(
    error.message.includes('Network request failed') ||
    error.message.includes('fetch') ||
    error.message.includes('internet connection')
  );
}

// Request queue for offline support (basic implementation)
let requestQueue: Array<{ endpoint: string; options: RequestInit; resolve: Function; reject: Function }> = [];

export function queueRequest(endpoint: string, options: RequestInit = {}): Promise<any> {
  return new Promise((resolve, reject) => {
    requestQueue.push({ endpoint, options, resolve, reject });
  });
}

export async function processQueue(): Promise<void> {
  while (requestQueue.length > 0) {
    const request = requestQueue.shift();
    if (request) {
      try {
        const result = await apiCall(request.endpoint, request.options, false);
        request.resolve(result);
      } catch (error) {
        request.reject(error);
      }
    }
  }
}

// Export the base URL for use in other modules
export { BASE_URL };