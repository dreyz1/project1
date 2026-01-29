import { Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ScheduleProvider } from './context/ScheduleContext';
import { Toaster } from './components/ui/sonner';
import ProtectedRoute from './components/ProtectedRoute';
import RoleGuard from './components/RoleGuard';
import LoginPage from './pages/LoginPage';
import DashboardLayout from './layouts/DashboardLayout';
import DashboardHome from './pages/DashboardHome';
import TeachersPage from './pages/TeachersPage';
import SubjectsPage from './pages/SubjectsPage';
import RoomsPage from './pages/RoomsPage';
import SectionsPage from './pages/SectionsPage';
import DepartmentsPage from './pages/DepartmentsPage';
import GenerateSchedulePage from './pages/GenerateSchedulePage';
import ScheduleViewPage from './pages/ScheduleViewPage';
import ScheduleHistoryPage from './pages/ScheduleHistoryPage';
import SettingsPage from './pages/SettingsPage';

function App() {
  return (
    <AuthProvider>
      <ScheduleProvider>
        <Suspense fallback={<div className="flex items-center justify-center min-h-screen">Loading...</div>}>
          <Routes>
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<DashboardHome />} />
              <Route path="teachers" element={
                <RoleGuard allowedRoles={['admin', 'scheduler']}>
                  <TeachersPage />
                </RoleGuard>
              } />
              <Route path="subjects" element={
                <RoleGuard allowedRoles={['admin', 'scheduler']}>
                  <SubjectsPage />
                </RoleGuard>
              } />
              <Route path="rooms" element={
                <RoleGuard allowedRoles={['admin', 'scheduler']}>
                  <RoomsPage />
                </RoleGuard>
              } />
              <Route path="sections" element={
                <RoleGuard allowedRoles={['admin', 'scheduler']}>
                  <SectionsPage />
                </RoleGuard>
              } />
              <Route path="departments" element={
                <RoleGuard allowedRoles={['admin']}>
                  <DepartmentsPage />
                </RoleGuard>
              } />
              <Route path="generate" element={
                <RoleGuard allowedRoles={['admin', 'scheduler']}>
                  <GenerateSchedulePage />
                </RoleGuard>
              } />
              <Route path="schedule" element={<ScheduleViewPage />} />
              <Route path="history" element={
                <RoleGuard allowedRoles={['admin', 'scheduler']}>
                  <ScheduleHistoryPage />
                </RoleGuard>
              } />
              <Route path="settings" element={
                <RoleGuard allowedRoles={['admin']}>
                  <SettingsPage />
                </RoleGuard>
              } />
            </Route>
          </Routes>
          <Toaster position="top-right" />
        </Suspense>
      </ScheduleProvider>
    </AuthProvider>
  );
}

export default App;
