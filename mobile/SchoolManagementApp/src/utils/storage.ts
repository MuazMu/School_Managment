import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

// Storage keys
export const STORAGE_KEYS = {
  // Secure storage (for sensitive data)
  ACCESS_TOKEN: 'access_token',
  REFRESH_TOKEN: 'refresh_token',
  BIOMETRIC_ENABLED: 'biometric_enabled',

  // Regular storage
  USER_PREFERENCES: 'user_preferences',
  LAST_SYNC: 'last_sync',
  PENDING_DATA: 'pending_data',
  OFFLINE_DATA: 'offline_data',
  THEME_PREFERENCE: 'theme_preference',
  LANGUAGE_PREFERENCE: 'language_preference',
  NOTIFICATION_SETTINGS: 'notification_settings',
  ONBOARDING_COMPLETED: 'onboarding_completed',
};

class StorageService {
  // Secure storage methods (for sensitive data)
  async setSecureItem(key: string, value: string): Promise<void> {
    try {
      await SecureStore.setItemAsync(key, value);
    } catch (error) {
      console.error(`Error setting secure item ${key}:`, error);
      throw error;
    }
  }

  async getSecureItem(key: string): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(key);
    } catch (error) {
      console.error(`Error getting secure item ${key}:`, error);
      return null;
    }
  }

  async deleteSecureItem(key: string): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(key);
    } catch (error) {
      console.error(`Error deleting secure item ${key}:`, error);
      throw error;
    }
  }

  // Regular storage methods
  async setItem(key: string, value: any): Promise<void> {
    try {
      const stringValue = typeof value === 'string' ? value : JSON.stringify(value);
      await AsyncStorage.setItem(key, stringValue);
    } catch (error) {
      console.error(`Error setting item ${key}:`, error);
      throw error;
    }
  }

  async getItem<T = any>(key: string): Promise<T | null> {
    try {
      const value = await AsyncStorage.getItem(key);
      if (value === null) return null;

      try {
        return JSON.parse(value);
      } catch {
        return value as T;
      }
    } catch (error) {
      console.error(`Error getting item ${key}:`, error);
      return null;
    }
  }

  async removeItem(key: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(key);
    } catch (error) {
      console.error(`Error removing item ${key}:`, error);
      throw error;
    }
  }

  async clear(): Promise<void> {
    try {
      await AsyncStorage.clear();
    } catch (error) {
      console.error('Error clearing storage:', error);
      throw error;
    }
  }

  // Helper methods for specific data types
  async setUserPreferences(preferences: any): Promise<void> {
    return this.setItem(STORAGE_KEYS.USER_PREFERENCES, preferences);
  }

  async getUserPreferences(): Promise<any> {
    return this.getItem(STORAGE_KEYS.USER_PREFERENCES);
  }

  async setOfflineData(data: any): Promise<void> {
    return this.setItem(STORAGE_KEYS.OFFLINE_DATA, data);
  }

  async getOfflineData(): Promise<any> {
    return this.getItem(STORAGE_KEYS.OFFLINE_DATA);
  }

  async setPendingData(data: any): Promise<void> {
    return this.setItem(STORAGE_KEYS.PENDING_DATA, data);
  }

  async getPendingData(): Promise<any> {
    return this.getItem(STORAGE_KEYS.PENDING_DATA);
  }

  async setLastSync(timestamp: string): Promise<void> {
    return this.setItem(STORAGE_KEYS.LAST_SYNC, timestamp);
  }

  async getLastSync(): Promise<string | null> {
    return this.getItem(STORAGE_KEYS.LAST_SYNC);
  }

  async setNotificationSettings(settings: any): Promise<void> {
    return this.setItem(STORAGE_KEYS.NOTIFICATION_SETTINGS, settings);
  }

  async getNotificationSettings(): Promise<any> {
    return this.getItem(STORAGE_KEYS.NOTIFICATION_SETTINGS);
  }

  async setOnboardingCompleted(completed: boolean): Promise<void> {
    return this.setItem(STORAGE_KEYS.ONBOARDING_COMPLETED, completed);
  }

  async getOnboardingCompleted(): Promise<boolean> {
    const completed = await this.getItem(STORAGE_KEYS.ONBOARDING_COMPLETED);
    return completed === true;
  }

  // Auth-specific methods
  async setTokens(accessToken: string, refreshToken: string): Promise<void> {
    await Promise.all([
      this.setSecureItem(STORAGE_KEYS.ACCESS_TOKEN, accessToken),
      this.setSecureItem(STORAGE_KEYS.REFRESH_TOKEN, refreshToken),
    ]);
  }

  async getTokens(): Promise<{ accessToken: string | null; refreshToken: string | null }> {
    const [accessToken, refreshToken] = await Promise.all([
      this.getSecureItem(STORAGE_KEYS.ACCESS_TOKEN),
      this.getSecureItem(STORAGE_KEYS.REFRESH_TOKEN),
    ]);

    return { accessToken, refreshToken };
  }

  async clearTokens(): Promise<void> {
    await Promise.all([
      this.deleteSecureItem(STORAGE_KEYS.ACCESS_TOKEN),
      this.deleteSecureItem(STORAGE_KEYS.REFRESH_TOKEN),
    ]);
  }

  async setBiometricEnabled(enabled: boolean): Promise<void> {
    return this.setSecureItem(STORAGE_KEYS.BIOMETRIC_ENABLED, enabled.toString());
  }

  async getBiometricEnabled(): Promise<boolean> {
    const enabled = await this.getSecureItem(STORAGE_KEYS.BIOMETRIC_ENABLED);
    return enabled === 'true';
  }

  // Data migration helper
  async migrateData(migrations: Array<() => Promise<void>>): Promise<void> {
    for (const migration of migrations) {
      try {
        await migration();
      } catch (error) {
        console.error('Migration failed:', error);
        throw error;
      }
    }
  }

  // Storage health check
  async checkStorageHealth(): Promise<{ secure: boolean; regular: boolean }> {
    try {
      // Test secure storage
      const testSecureKey = 'health_check_secure';
      const testSecureValue = 'test_value';
      await this.setSecureItem(testSecureKey, testSecureValue);
      const secureResult = await this.getSecureItem(testSecureKey);
      await this.deleteSecureItem(testSecureKey);
      const secureHealthy = secureResult === testSecureValue;

      // Test regular storage
      const testRegularKey = 'health_check_regular';
      const testRegularValue = { test: 'value' };
      await this.setItem(testRegularKey, testRegularValue);
      const regularResult = await this.getItem(testRegularKey);
      await this.removeItem(testRegularKey);
      const regularHealthy = JSON.stringify(regularResult) === JSON.stringify(testRegularValue);

      return {
        secure: secureHealthy,
        regular: regularHealthy,
      };
    } catch (error) {
      console.error('Storage health check failed:', error);
      return {
        secure: false,
        regular: false,
      };
    }
  }
}

export const storageService = new StorageService();
export default storageService;