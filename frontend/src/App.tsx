import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { SocketProvider } from "./contexts/SocketContext";
import { BranchProvider } from "./contexts/BranchContext";
import { ErrorProvider } from "./contexts/ErrorContext";
import { NotificationProvider } from "./contexts/NotificationContext";
import { PermissionProvider } from "./contexts/PermissionContext";
import { useErrorHandler } from "./hooks/useErrorHandler";
import { AdvancedRoleBasedRoute } from "./components/rbac/AdvancedRoleBasedRoute";
import { AuthForm } from "./components/auth/AuthForm";
import { RegisterForm } from "./components/auth/RegisterForm";
import { LoginForm } from "./components/auth/LoginForm";
import { LandingPage } from "./components/pages/LandingPage";
import { DashboardLayout } from "./components/dashboard/DashboardLayout";
import { Overview } from "./components/dashboard/Overview";
import StudentsPage from "./pages/StudentsPage";
import ClassesPage from "./pages/ClassesPage";
import IDCardsPage from "./pages/IDCardsPage";
import ExamsPage from "./pages/ExamsPage";
import GradeLevelsPage from "./pages/GradeLevelsPage";
import { TeacherManagement } from "./components/teachers/TeacherManagement";
import DisciplinePage from "./pages/DisciplinePage";
import AttendancePage from "./pages/AttendancePage";
import NotificationsPage from "./pages/NotificationsPage";
import InventoryPage from "./pages/InventoryPage";
import { ParentPortal } from "./components/parent-portal/ParentPortal";
import AdminPage from "./pages/AdminPage";
import TeacherDashboardPage from "./pages/TeacherDashboardPage";
import TimetablePage from "./pages/TimetablePage";
import PaymentsPage from "./pages/PaymentsPage";
import ReportsPage from "./pages/ReportsPage";
import NotFound from "./pages/NotFound";
import { RoleManagement } from "./components/rbac/RoleManagement";
import ProfileManagement from "./components/profile/ProfileManagement";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20">
        <div className="relative">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary/20 border-t-primary"></div>
          <div className="absolute inset-0 animate-pulse rounded-full bg-primary/10"></div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth/login" replace />;
  }

  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20">
        <div className="relative">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary/20 border-t-primary"></div>
          <div className="absolute inset-0 animate-pulse rounded-full bg-primary/10"></div>
        </div>
      </div>
    );
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

function ErrorInitializer() {
  useErrorHandler();
  return null;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <SocketProvider>
        <PermissionProvider>
          <ErrorProvider>
            <BranchProvider>
              <NotificationProvider>
              <ErrorInitializer />
              <TooltipProvider>
              <Toaster />
              <Sonner />
              <BrowserRouter
                future={{
                  v7_startTransition: true,
                  v7_relativeSplatPath: true
                }}
              >
                <Routes>
                  {/* Landing Page */}
                  <Route
                    path="/"
                    element={
                      <PublicRoute>
                        <LandingPage />
                      </PublicRoute>
                    }
                  />
                  {/* Authentication Routes */}
                  <Route
                    path="/auth/login"
                    element={
                      <PublicRoute>
                        <LoginForm />
                      </PublicRoute>
                    }
                  />
                  <Route
                    path="/auth/register"
                    element={
                      <PublicRoute>
                        <RegisterForm />
                      </PublicRoute>
                    }
                  />
                  <Route
                    path="/auth"
                    element={<Navigate to="/auth/login" replace />}
                  />

                  {/* Main Dashboard Route */}
                  <Route
                    path="/dashboard"
                    element={
                      <ProtectedRoute>
                        <DashboardLayout>
                          <Overview />
                        </DashboardLayout>
                      </ProtectedRoute>
                    }
                  />

                  {/* Students Management - Main Page Access */}
                  <Route
                    path="/students"
                    element={
                      <ProtectedRoute>
                        <DashboardLayout>
                          <StudentsPage />
                        </DashboardLayout>
                      </ProtectedRoute>
                    }
                  />

                  {/* Classes Management - Main Page Access */}
                  <Route
                    path="/classes"
                    element={
                      <ProtectedRoute>
                        <DashboardLayout>
                          <ClassesPage />
                        </DashboardLayout>
                      </ProtectedRoute>
                    }
                  />

                  {/* Teachers Management - Main Page Access */}
                  <Route
                    path="/teachers"
                    element={
                      <ProtectedRoute>
                        <DashboardLayout>
                          <TeacherManagement />
                        </DashboardLayout>
                      </ProtectedRoute>
                    }
                  />

                  {/* Teacher Dashboard - Main Page Access */}
                  <Route
                    path="/teacher-dashboard"
                    element={
                      <ProtectedRoute>
                        <AdvancedRoleBasedRoute role="teacher" showPermissionDetails={true}>
                          <DashboardLayout>
                            <TeacherDashboardPage />
                          </DashboardLayout>
                        </AdvancedRoleBasedRoute>
                      </ProtectedRoute>
                    }
                  />

                  {/* Student ID Cards - Main Page Access */}
                  <Route
                    path="/student-id-cards"
                    element={
                      <ProtectedRoute>
                        <DashboardLayout>
                          <IDCardsPage />
                        </DashboardLayout>
                      </ProtectedRoute>
                    }
                  />

                  {/* Exams Management - Main Page Access */}
                  <Route
                    path="/exams"
                    element={
                      <ProtectedRoute>
                        <DashboardLayout>
                          <ExamsPage />
                        </DashboardLayout>
                      </ProtectedRoute>
                    }
                  />

                
                  {/* Discipline Management - Main Page Access */}
                  <Route
                    path="/discipline"
                    element={
                      <ProtectedRoute>
                        <DashboardLayout>
                          <DisciplinePage />
                        </DashboardLayout>
                      </ProtectedRoute>
                    }
                  />

                  {/* Attendance - Main Page Access */}
                  <Route
                    path="/attendance"
                    element={
                      <ProtectedRoute>
                        <DashboardLayout>
                          <AttendancePage />
                        </DashboardLayout>
                      </ProtectedRoute>
                    }
                  />

                  {/* Notifications - Main Page Access */}
                  <Route
                    path="/notifications"
                    element={
                      <ProtectedRoute>
                        <DashboardLayout>
                          <NotificationsPage />
                        </DashboardLayout>
                      </ProtectedRoute>
                    }
                  />

                  {/* Inventory Management - Main Page Access */}
                  <Route
                    path="/inventory"
                    element={
                      <ProtectedRoute>
                        <DashboardLayout>
                          <InventoryPage />
                        </DashboardLayout>
                      </ProtectedRoute>
                    }
                  />

                  {/* Parent Portal - Main Page Access */}
                  <Route
                    path="/parent-portal"
                    element={
                      <ProtectedRoute>
                        <DashboardLayout>
                          <ParentPortal />
                        </DashboardLayout>
                      </ProtectedRoute>
                    }
                  />

                  {/* Grade Levels - Main Page Access */}
                  <Route
                    path="/grade-levels"
                    element={
                      <ProtectedRoute>
                        <DashboardLayout>
                          <GradeLevelsPage />
                        </DashboardLayout>
                      </ProtectedRoute>
                    }
                  />

                  {/* System Administration - Main Page Access */}
                  <Route
                    path="/admin"
                    element={
                      <ProtectedRoute>
                        <AdvancedRoleBasedRoute requireAdmin={true} showPermissionDetails={true} allowTemporaryAccess={true}>
                          <DashboardLayout>
                            <AdminPage />
                          </DashboardLayout>
                        </AdvancedRoleBasedRoute>
                      </ProtectedRoute>
                    }
                  />

                  {/* Role Management - Admin Only */}
                  <Route
                    path="/admin/roles"
                    element={
                      <ProtectedRoute>
                        <AdvancedRoleBasedRoute
                          permissions={["manage_roles", "manage_users"]}
                          requireAdmin={true}
                          showPermissionDetails={true}
                          allowTemporaryAccess={true}
                          temporaryAccessDuration={15}
                        >
                          <DashboardLayout>
                            <RoleManagement />
                          </DashboardLayout>
                        </AdvancedRoleBasedRoute>
                      </ProtectedRoute>
                    }
                  />

                  {/* Timetable - Main Page Access */}
                  <Route
                    path="/timetable"
                    element={
                      <ProtectedRoute>
                        <AdvancedRoleBasedRoute permission="read_class" showPermissionDetails={true}>
                          <DashboardLayout>
                            <TimetablePage />
                          </DashboardLayout>
                        </AdvancedRoleBasedRoute>
                      </ProtectedRoute>
                    }
                  />

                  {/* Payments - Main Page Access */}
                  <Route
                    path="/payments"
                    element={
                      <ProtectedRoute>
                        <DashboardLayout>
                          <PaymentsPage />
                        </DashboardLayout>
                      </ProtectedRoute>
                    }
                  />

                  {/* Reports - Main Page Access */}
                  <Route
                    path="/reports"
                    element={
                      <ProtectedRoute>
                        <DashboardLayout>
                          <ReportsPage />
                        </DashboardLayout>
                      </ProtectedRoute>
                    }
                  />

                  {/* Profile Management */}
                  <Route
                    path="/profile"
                    element={
                      <ProtectedRoute>
                        <DashboardLayout>
                          <ProfileManagement />
                        </DashboardLayout>
                      </ProtectedRoute>
                    }
                  />

                  {/* 404 Page */}
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </BrowserRouter>
            </TooltipProvider>
          </NotificationProvider>
          </BranchProvider>
        </ErrorProvider>
      </PermissionProvider>
      </SocketProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;