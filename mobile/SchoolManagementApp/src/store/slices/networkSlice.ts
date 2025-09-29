import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import NetInfo from '@react-native-community/netinfo';
import { NetworkState } from '../../types';

interface NetworkSliceState extends NetworkState {
  isCheckingConnection: boolean;
  lastChecked: string | null;
}

const initialState: NetworkSliceState = {
  isConnected: true,
  type: 'unknown',
  isCheckingConnection: false,
  lastChecked: null,
};

// Async thunks
export const checkNetworkStatus = createAsyncThunk(
  'network/checkStatus',
  async () => {
    const state = await NetInfo.fetch();
    return {
      isConnected: state.isConnected ?? false,
      type: state.type,
      lastChecked: new Date().toISOString(),
    };
  }
);

export const startNetworkMonitoring = createAsyncThunk(
  'network/startMonitoring',
  async (_, { dispatch }) => {
    const unsubscribe = NetInfo.addEventListener(state => {
      dispatch(updateNetworkState({
        isConnected: state.isConnected ?? false,
        type: state.type,
      }));
    });

    return unsubscribe;
  }
);

const networkSlice = createSlice({
  name: 'network',
  initialState,
  reducers: {
    updateNetworkState: (state, action: PayloadAction<{ isConnected: boolean; type: string }>) => {
      state.isConnected = action.payload.isConnected;
      state.type = action.payload.type;
      state.lastChecked = new Date().toISOString();
    },
    setConnectionStatus: (state, action: PayloadAction<boolean>) => {
      state.isConnected = action.payload;
      state.lastChecked = new Date().toISOString();
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(checkNetworkStatus.pending, (state) => {
        state.isCheckingConnection = true;
      })
      .addCase(checkNetworkStatus.fulfilled, (state, action) => {
        state.isCheckingConnection = false;
        state.isConnected = action.payload.isConnected;
        state.type = action.payload.type;
        state.lastChecked = action.payload.lastChecked;
      })
      .addCase(checkNetworkStatus.rejected, (state) => {
        state.isCheckingConnection = false;
        state.isConnected = false;
      });
  },
});

export const { updateNetworkState, setConnectionStatus } = networkSlice.actions;
export default networkSlice.reducer;