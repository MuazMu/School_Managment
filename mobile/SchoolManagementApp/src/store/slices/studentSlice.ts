import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { Grade, Attendance, Assignment, Fee, DashboardStats, GradeAnalytics, AttendanceAnalytics } from '../../types';
import { apiService } from '../../services/api';
import { API_ENDPOINTS } from '../../constants/api';

interface StudentState {
  dashboard: DashboardStats | null;
  grades: Grade[];
  attendance: Attendance[];
  assignments: Assignment[];
  fees: Fee[];
  gradeAnalytics: GradeAnalytics | null;
  attendanceAnalytics: AttendanceAnalytics | null;
  isLoading: boolean;
  error: string | null;
}

const initialState: StudentState = {
  dashboard: null,
  grades: [],
  attendance: [],
  assignments: [],
  fees: [],
  gradeAnalytics: null,
  attendanceAnalytics: null,
  isLoading: false,
  error: null,
};

// Async thunks
export const fetchStudentDashboard = createAsyncThunk(
  'student/fetchDashboard',
  async (_, { rejectWithValue }) => {
    try {
      const response = await apiService.get<DashboardStats>(API_ENDPOINTS.STUDENT_DASHBOARD);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch dashboard data');
    }
  }
);

export const fetchGrades = createAsyncThunk(
  'student/fetchGrades',
  async (params?: { subject_id?: string; semester?: string }, { rejectWithValue }) => {
    try {
      const response = await apiService.get<Grade[]>(API_ENDPOINTS.STUDENT_GRADES, params);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch grades');
    }
  }
);

export const fetchAttendance = createAsyncThunk(
  'student/fetchAttendance',
  async (params?: { start_date?: string; end_date?: string }, { rejectWithValue }) => {
    try {
      const response = await apiService.get<Attendance[]>(API_ENDPOINTS.STUDENT_ATTENDANCE, params);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch attendance');
    }
  }
);

export const fetchAssignments = createAsyncThunk(
  'student/fetchAssignments',
  async (params?: { status?: string; subject_id?: string }, { rejectWithValue }) => {
    try {
      const response = await apiService.get<Assignment[]>(API_ENDPOINTS.STUDENT_ASSIGNMENTS, params);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch assignments');
    }
  }
);

export const submitAssignment = createAsyncThunk(
  'student/submitAssignment',
  async (data: { assignmentId: string; submissionText?: string; files?: FormData }, { rejectWithValue }) => {
    try {
      const formData = new FormData();
      if (data.submissionText) {
        formData.append('submission_text', data.submissionText);
      }
      if (data.files) {
        // Append files from the provided FormData
        data.files.forEach((value, key) => {
          formData.append(key, value);
        });
      }

      const response = await apiService.uploadFile(
        API_ENDPOINTS.SUBMIT_ASSIGNMENT.replace('{assignmentId}', data.assignmentId),
        formData
      );
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to submit assignment');
    }
  }
);

export const fetchFees = createAsyncThunk(
  'student/fetchFees',
  async (params?: { status?: string }, { rejectWithValue }) => {
    try {
      const response = await apiService.get<Fee[]>(API_ENDPOINTS.STUDENT_FEES, params);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch fees');
    }
  }
);

export const fetchGradeAnalytics = createAsyncThunk(
  'student/fetchGradeAnalytics',
  async (params?: { semester?: string }, { rejectWithValue }) => {
    try {
      const response = await apiService.get<GradeAnalytics>(`${API_ENDPOINTS.STUDENT_GRADES}/analytics`, params);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch grade analytics');
    }
  }
);

export const fetchAttendanceAnalytics = createAsyncThunk(
  'student/fetchAttendanceAnalytics',
  async (params?: { semester?: string }, { rejectWithValue }) => {
    try {
      const response = await apiService.get<AttendanceAnalytics>(`${API_ENDPOINTS.STUDENT_ATTENDANCE}/analytics`, params);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch attendance analytics');
    }
  }
);

const studentSlice = createSlice({
  name: 'student',
  initialState,
  reducers: {
    clearStudentState: (state) => {
      return initialState;
    },
    updateAssignmentStatus: (state, action: PayloadAction<{ assignmentId: string; status: string }>) => {
      const assignment = state.assignments.find(a => a.id === action.payload.assignmentId);
      if (assignment) {
        assignment.submission_status = action.payload.status as any;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch dashboard
      .addCase(fetchStudentDashboard.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchStudentDashboard.fulfilled, (state, action) => {
        state.isLoading = false;
        state.dashboard = action.payload;
        state.error = null;
      })
      .addCase(fetchStudentDashboard.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })

      // Fetch grades
      .addCase(fetchGrades.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchGrades.fulfilled, (state, action) => {
        state.isLoading = false;
        state.grades = action.payload;
        state.error = null;
      })
      .addCase(fetchGrades.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })

      // Fetch attendance
      .addCase(fetchAttendance.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchAttendance.fulfilled, (state, action) => {
        state.isLoading = false;
        state.attendance = action.payload;
        state.error = null;
      })
      .addCase(fetchAttendance.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })

      // Fetch assignments
      .addCase(fetchAssignments.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchAssignments.fulfilled, (state, action) => {
        state.isLoading = false;
        state.assignments = action.payload;
        state.error = null;
      })
      .addCase(fetchAssignments.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })

      // Submit assignment
      .addCase(submitAssignment.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(submitAssignment.fulfilled, (state) => {
        state.isLoading = false;
        state.error = null;
      })
      .addCase(submitAssignment.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })

      // Fetch fees
      .addCase(fetchFees.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchFees.fulfilled, (state, action) => {
        state.isLoading = false;
        state.fees = action.payload;
        state.error = null;
      })
      .addCase(fetchFees.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })

      // Fetch grade analytics
      .addCase(fetchGradeAnalytics.fulfilled, (state, action) => {
        state.gradeAnalytics = action.payload;
      })

      // Fetch attendance analytics
      .addCase(fetchAttendanceAnalytics.fulfilled, (state, action) => {
        state.attendanceAnalytics = action.payload;
      });
  },
});

export const { clearStudentState, updateAssignmentStatus } = studentSlice.actions;
export default studentSlice.reducer;