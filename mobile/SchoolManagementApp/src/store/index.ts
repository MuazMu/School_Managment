import { configureStore, combineReducers } from '@reduxjs/toolkit';
import { TypedUseSelectorHook, useDispatch, useSelector } from 'react-redux';
import authSlice from './slices/authSlice';
import userSlice from './slices/userSlice';
import studentSlice from './slices/studentSlice';
import teacherSlice from './slices/teacherSlice';
import parentSlice from './slices/parentSlice';
import notificationSlice from './slices/notificationSlice';
import syncSlice from './slices/syncSlice';
import networkSlice from './slices/networkSlice';

const rootReducer = combineReducers({
  auth: authSlice,
  user: userSlice,
  student: studentSlice,
  teacher: teacherSlice,
  parent: parentSlice,
  notifications: notificationSlice,
  sync: syncSlice,
  network: networkSlice,
});

export const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['persist/PERSIST', 'persist/REHYDRATE'],
      },
    }),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

// Typed hooks
export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;