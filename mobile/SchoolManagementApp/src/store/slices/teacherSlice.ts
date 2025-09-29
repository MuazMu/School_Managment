import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { Class, Student, DashboardStats, Attendance, Grade } from '../../types';
import { apiService } from '../../services/api';
import { API_ENDPOINTS } from '../../constants/api';

interface TeacherState {
  dashboard: DashboardStats | null;
  classes: Class[];
  students: Student[];
  currentClass: Class | null;
  isLoading: boolean;
  error: string | null;
}

const initialState: TeacherState = {
  dashboard: null,
  classes: [],
  students: [],
  currentClass: null,
  isLoading: false,
  error: null,
};

// Async thunks
export const fetchTeacherDashboard = createAsyncThunk(
  'teacher/fetchDashboard',
  async (_, { rejectWithValue }) => {
    try {
      const response = await apiService.get<DashboardStats>(API_ENDPOINTS.TEACHER_DASHBOARD);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch dashboard data');
    }
  }
);

export const fetchTeacherClasses = createAsyncThunk(
  'teacher/fetchClasses',
  async (_, { rejectWithValue }) => {
    try {
      const response = await apiService.get<Class[]>(API_ENDPOINTS.TEACHER_CLASSES);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch classes');
    }
  }
);

export const fetchClassStudents = createAsyncThunk(
  'teacher/fetchClassStudents',
  async (classId: string, { rejectWithValue }) => {
    try {
      const response = await apiService.get<Student[]>(`${API_ENDPOINTS.TEACHER_STUDENTS}?class_id=${classId}`);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch students');
    }
  }
);

export const markAttendance = createAsyncThunk(
  'teacher/markAttendance',
  async (data: { classId: string; date: string; attendance: Attendance[] }, { rejectWithValue }) => {
    try {
      const response = await apiService.post(API_ENDPOINTS.MARK_ATTENDANCE, {
        class_id: data.classId,
        date: data.date,
        attendance: data.attendance,
      });
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to mark attendance');
    }
  }
);

export const enterGrades = createAsyncThunk(
  'teacher/enterGrades',
  async (data: { classId: string; subjectId: string; grades: Grade[] }, { rejectWithValue }) => {
    try {
      const response = await apiService.post(API_ENDPOINTS.ENTER_GRADES, {
        class_id: data.classId,
        subject_id: data.subjectId,
        grades: data.grades,
      });
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to enter grades');
    }
  }
);

export const fetchTeacherSchedule = createAsyncThunk(
  'teacher/fetchSchedule',
  async (params?: { date?: string; week?: string }, { rejectWithValue }) => {
    try {
      const response = await apiService.get(API_ENDPOINTS.TEACHER_SCHEDULE, params);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch schedule');
    }
  }
);

export const sendMessage = createAsyncThunk(
  'teacher/sendMessage',
  async (data: { recipientId: string; subject: string; content: string; attachments?: FormData }, { rejectWithValue }) => {
    try {
      if (data.attachments) {
        const response = await apiService.uploadFile(API_ENDPOINTS.SEND_MESSAGE, data.attachments);
        return response.data;
      } else {
        const response = await apiService.post(API_ENDPOINTS.SEND_MESSAGE, {
          recipient_id: data.recipientId,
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

const teacherSlice = createSlice({
  name: 'teacher',
  initialState,
  reducers: {
    clearTeacherState: (state) => {
      return initialState;
    },
    setCurrentClass: (state, action) => {
      state.currentClass = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch dashboard
      .addCase(fetchTeacherDashboard.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchTeacherDashboard.fulfilled, (state, action) => {
        state.isLoading = false;
        state.dashboard = action.payload;
        state.error = null;
      })
      .addCase(fetchTeacherDashboard.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })

      // Fetch classes
      .addCase(fetchTeacherClasses.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchTeacherClasses.fulfilled, (state, action) => {
        state.isLoading = false;
        state.classes = action.payload;
        state.error = null;
      })
      .addCase(fetchTeacherClasses.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })

      // Fetch class students
      .addCase(fetchClassStudents.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchClassStudents.fulfilled, (state, action) => {
        state.isLoading = false;
        state.students = action.payload;
        state.error = null;
      })
      .addCase(fetchClassStudents.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })

      // Mark attendance
      .addCase(markAttendance.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(markAttendance.fulfilled, (state) => {
        state.isLoading = false;
        state.error = null;
      })
      .addCase(markAttendance.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })

      // Enter grades
      .addCase(enterGrades.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(enterGrades.fulfilled, (state) => {
        state.isLoading = false;
        state.error = null;
      })
      .addCase(enterGrades.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearTeacherState, setCurrentClass } = teacherSlice.actions;
export default teacherSlice.reducer;