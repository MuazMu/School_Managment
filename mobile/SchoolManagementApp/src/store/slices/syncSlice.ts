import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SyncStatus } from '../../types';
import { apiService } from '../../services/api';

interface SyncState extends SyncStatus {
  isSyncing: boolean;
  syncError: string | null;
  pendingData: {
    assignments: any[];
    messages: any[];
    attendance: any[];
    grades: any[];
  };
}

const initialState: SyncState = {
  lastSync: null,
  pendingUploads: 0,
  isOffline: false,
  isSyncing: false,
  syncError: null,
  pendingData: {
    assignments: [],
    messages: [],
    attendance: [],
    grades: [],
  },
};

// Async thunks
export const initializeSync = createAsyncThunk(
  'sync/initialize',
  async (_, { rejectWithValue }) => {
    try {
      const lastSync = await AsyncStorage.getItem('lastSync');
      const pendingData = await AsyncStorage.getItem('pendingData');

      return {
        lastSync,
        pendingData: pendingData ? JSON.parse(pendingData) : initialState.pendingData,
      };
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to initialize sync');
    }
  }
);

export const syncData = createAsyncThunk(
  'sync/syncData',
  async (_, { getState, rejectWithValue }) => {
    try {
      const state = getState() as any;
      const pendingData = state.sync.pendingData;
      let uploadCount = 0;

      // Check if we're online
      const isOnline = await apiService.checkConnectivity();
      if (!isOnline) {
        throw new Error('No internet connection');
      }

      // Upload pending assignments
      for (const assignment of pendingData.assignments) {
        try {
          await apiService.post('/students/assignments/submit', assignment);
          uploadCount++;
        } catch (error) {
          console.error('Failed to upload assignment:', error);
        }
      }

      // Upload pending messages
      for (const message of pendingData.messages) {
        try {
          await apiService.post('/messages', message);
          uploadCount++;
        } catch (error) {
          console.error('Failed to upload message:', error);
        }
      }

      // Upload pending attendance data (for teachers)
      for (const attendance of pendingData.attendance) {
        try {
          await apiService.post('/teachers/attendance', attendance);
          uploadCount++;
        } catch (error) {
          console.error('Failed to upload attendance:', error);
        }
      }

      // Upload pending grades (for teachers)
      for (const grades of pendingData.grades) {
        try {
          await apiService.post('/teachers/grades', grades);
          uploadCount++;
        } catch (error) {
          console.error('Failed to upload grades:', error);
        }
      }

      // Save sync timestamp
      const now = new Date().toISOString();
      await AsyncStorage.setItem('lastSync', now);

      // Clear successfully uploaded data
      const remainingData = {
        assignments: pendingData.assignments.slice(uploadCount),
        messages: pendingData.messages.slice(uploadCount),
        attendance: pendingData.attendance.slice(uploadCount),
        grades: pendingData.grades.slice(uploadCount),
      };

      await AsyncStorage.setItem('pendingData', JSON.stringify(remainingData));

      return {
        lastSync: now,
        uploadedCount: uploadCount,
        remainingData,
      };
    } catch (error: any) {
      return rejectWithValue(error.message || 'Sync failed');
    }
  }
);

export const addPendingData = createAsyncThunk(
  'sync/addPendingData',
  async (data: { type: 'assignments' | 'messages' | 'attendance' | 'grades'; payload: any }, { getState }) => {
    try {
      const state = getState() as any;
      const currentPendingData = state.sync.pendingData;

      const updatedPendingData = {
        ...currentPendingData,
        [data.type]: [...currentPendingData[data.type], data.payload],
      };

      await AsyncStorage.setItem('pendingData', JSON.stringify(updatedPendingData));

      return updatedPendingData;
    } catch (error: any) {
      throw new Error('Failed to save pending data');
    }
  }
);

export const clearPendingData = createAsyncThunk(
  'sync/clearPendingData',
  async (type?: 'assignments' | 'messages' | 'attendance' | 'grades') => {
    try {
      if (type) {
        const pendingData = await AsyncStorage.getItem('pendingData');
        const currentData = pendingData ? JSON.parse(pendingData) : initialState.pendingData;
        const updatedData = {
          ...currentData,
          [type]: [],
        };
        await AsyncStorage.setItem('pendingData', JSON.stringify(updatedData));
        return updatedData;
      } else {
        await AsyncStorage.setItem('pendingData', JSON.stringify(initialState.pendingData));
        return initialState.pendingData;
      }
    } catch (error: any) {
      throw new Error('Failed to clear pending data');
    }
  }
);

const syncSlice = createSlice({
  name: 'sync',
  initialState,
  reducers: {
    setOfflineStatus: (state, action: PayloadAction<boolean>) => {
      state.isOffline = action.payload;
    },
    incrementPendingUploads: (state) => {
      state.pendingUploads += 1;
    },
    decrementPendingUploads: (state) => {
      if (state.pendingUploads > 0) {
        state.pendingUploads -= 1;
      }
    },
    clearSyncError: (state) => {
      state.syncError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Initialize sync
      .addCase(initializeSync.fulfilled, (state, action) => {
        state.lastSync = action.payload.lastSync;
        state.pendingData = action.payload.pendingData;
        state.pendingUploads = Object.values(action.payload.pendingData).reduce(
          (total, arr) => total + arr.length,
          0
        );
      })

      // Sync data
      .addCase(syncData.pending, (state) => {
        state.isSyncing = true;
        state.syncError = null;
      })
      .addCase(syncData.fulfilled, (state, action) => {
        state.isSyncing = false;
        state.lastSync = action.payload.lastSync;
        state.pendingData = action.payload.remainingData;
        state.pendingUploads = Object.values(action.payload.remainingData).reduce(
          (total, arr) => total + arr.length,
          0
        );
        state.syncError = null;
      })
      .addCase(syncData.rejected, (state, action) => {
        state.isSyncing = false;
        state.syncError = action.payload as string;
      })

      // Add pending data
      .addCase(addPendingData.fulfilled, (state, action) => {
        state.pendingData = action.payload;
        state.pendingUploads = Object.values(action.payload).reduce(
          (total, arr) => total + arr.length,
          0
        );
      })

      // Clear pending data
      .addCase(clearPendingData.fulfilled, (state, action) => {
        state.pendingData = action.payload;
        state.pendingUploads = Object.values(action.payload).reduce(
          (total, arr) => total + arr.length,
          0
        );
      });
  },
});

export const {
  setOfflineStatus,
  incrementPendingUploads,
  decrementPendingUploads,
  clearSyncError,
} = syncSlice.actions;

export default syncSlice.reducer;