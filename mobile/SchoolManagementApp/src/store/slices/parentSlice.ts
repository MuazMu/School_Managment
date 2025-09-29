import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { Student, Grade, Attendance, Fee, Payment, DashboardStats } from '../../types';
import { apiService } from '../../services/api';
import { API_ENDPOINTS } from '../../constants/api';

interface ParentState {
  dashboard: DashboardStats | null;
  children: Student[];
  selectedChild: Student | null;
  childProgress: {
    grades: Grade[];
    attendance: Attendance[];
    analytics: any;
  };
  fees: Fee[];
  payments: Payment[];
  isLoading: boolean;
  error: string | null;
}

const initialState: ParentState = {
  dashboard: null,
  children: [],
  selectedChild: null,
  childProgress: {
    grades: [],
    attendance: [],
    analytics: null,
  },
  fees: [],
  payments: [],
  isLoading: false,
  error: null,
};

// Async thunks
export const fetchParentDashboard = createAsyncThunk(
  'parent/fetchDashboard',
  async (_, { rejectWithValue }) => {
    try {
      const response = await apiService.get<DashboardStats>(API_ENDPOINTS.PARENT_DASHBOARD);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch dashboard data');
    }
  }
);

export const fetchChildren = createAsyncThunk(
  'parent/fetchChildren',
  async (_, { rejectWithValue }) => {
    try {
      const response = await apiService.get<Student[]>(API_ENDPOINTS.PARENT_CHILDREN);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch children');
    }
  }
);

export const fetchChildProgress = createAsyncThunk(
  'parent/fetchChildProgress',
  async (childId: string, { rejectWithValue }) => {
    try {
      const response = await apiService.get(
        API_ENDPOINTS.CHILD_PROGRESS.replace('{childId}', childId)
      );
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch child progress');
    }
  }
);

export const fetchChildAttendance = createAsyncThunk(
  'parent/fetchChildAttendance',
  async (data: { childId: string; startDate?: string; endDate?: string }, { rejectWithValue }) => {
    try {
      const params: any = {};
      if (data.startDate) params.start_date = data.startDate;
      if (data.endDate) params.end_date = data.endDate;

      const response = await apiService.get<Attendance[]>(
        API_ENDPOINTS.CHILD_ATTENDANCE.replace('{childId}', data.childId),
        params
      );
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch child attendance');
    }
  }
);

export const fetchChildFees = createAsyncThunk(
  'parent/fetchChildFees',
  async (childId: string, { rejectWithValue }) => {
    try {
      const response = await apiService.get<Fee[]>(
        API_ENDPOINTS.CHILD_FEES.replace('{childId}', childId)
      );
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch child fees');
    }
  }
);

export const payFees = createAsyncThunk(
  'parent/payFees',
  async (data: {
    feeId: string;
    amount: number;
    paymentMethod: string;
    paymentDetails?: any;
  }, { rejectWithValue }) => {
    try {
      const response = await apiService.post<Payment>(API_ENDPOINTS.PAY_FEES, {
        fee_id: data.feeId,
        amount: data.amount,
        payment_method: data.paymentMethod,
        payment_details: data.paymentDetails,
      });
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to process payment');
    }
  }
);

export const fetchParentMessages = createAsyncThunk(
  'parent/fetchMessages',
  async (params?: { page?: number; limit?: number }, { rejectWithValue }) => {
    try {
      const response = await apiService.get(API_ENDPOINTS.PARENT_MESSAGES, params);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch messages');
    }
  }
);

export const sendMessageToTeacher = createAsyncThunk(
  'parent/sendMessageToTeacher',
  async (data: {
    teacherId: string;
    subject: string;
    content: string;
    attachments?: FormData;
  }, { rejectWithValue }) => {
    try {
      if (data.attachments) {
        const response = await apiService.uploadFile(API_ENDPOINTS.PARENT_MESSAGES, data.attachments);
        return response.data;
      } else {
        const response = await apiService.post(API_ENDPOINTS.PARENT_MESSAGES, {
          recipient_id: data.teacherId,
          subject: data.subject,
          content: data.content,
        });
        return response.data;
      }
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to send message');
    }
  }
);

const parentSlice = createSlice({
  name: 'parent',
  initialState,
  reducers: {
    clearParentState: (state) => {
      return initialState;
    },
    setSelectedChild: (state, action) => {
      state.selectedChild = action.payload;
    },
    clearChildProgress: (state) => {
      state.childProgress = {
        grades: [],
        attendance: [],
        analytics: null,
      };
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch dashboard
      .addCase(fetchParentDashboard.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchParentDashboard.fulfilled, (state, action) => {
        state.isLoading = false;
        state.dashboard = action.payload;
        state.error = null;
      })
      .addCase(fetchParentDashboard.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })

      // Fetch children
      .addCase(fetchChildren.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchChildren.fulfilled, (state, action) => {
        state.isLoading = false;
        state.children = action.payload;
        if (action.payload.length > 0 && !state.selectedChild) {
          state.selectedChild = action.payload[0];
        }
        state.error = null;
      })
      .addCase(fetchChildren.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })

      // Fetch child progress
      .addCase(fetchChildProgress.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchChildProgress.fulfilled, (state, action) => {
        state.isLoading = false;
        state.childProgress = {
          grades: action.payload.grades || [],
          attendance: action.payload.attendance || [],
          analytics: action.payload.analytics || null,
        };
        state.error = null;
      })
      .addCase(fetchChildProgress.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })

      // Fetch child attendance
      .addCase(fetchChildAttendance.fulfilled, (state, action) => {
        state.childProgress.attendance = action.payload;
      })

      // Fetch child fees
      .addCase(fetchChildFees.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchChildFees.fulfilled, (state, action) => {
        state.isLoading = false;
        state.fees = action.payload;
        state.error = null;
      })
      .addCase(fetchChildFees.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })

      // Pay fees
      .addCase(payFees.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(payFees.fulfilled, (state, action) => {
        state.isLoading = false;
        state.payments.push(action.payload);
        // Update fee status if payment is successful
        const fee = state.fees.find(f => f.id === action.payload.fee_id);
        if (fee && action.payload.status === 'success') {
          fee.paid_amount += action.payload.amount;
          if (fee.paid_amount >= fee.amount) {
            fee.status = 'paid';
          } else {
            fee.status = 'partial';
          }
          fee.payment_date = action.payload.payment_date;
        }
        state.error = null;
      })
      .addCase(payFees.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearParentState, setSelectedChild, clearChildProgress } = parentSlice.actions;
export default parentSlice.reducer;