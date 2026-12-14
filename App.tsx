import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import MainPage from './pages/MainPage';
import BuildingPage from './pages/BuildingPage';
import TenantFormPage from './pages/TenantFormPage';
import RentalsReportPage from './pages/RentalsReportPage';
import ExpensesPage from './pages/ExpensesPage';
import NotesPage from './pages/NotesPage';
import PaymentsPage from './pages/PaymentsPage';
import LoginPage from './pages/LoginPage';
import IntroPage from './pages/IntroPage';
import WorkerManagementPage from './pages/WorkerManagementPage';
import EventsPage from './pages/EventsPage';
import ContactPage from './pages/ContactPage';
import Toaster from './components/Toaster';
import AdminPage from './pages/AdminPage';
import AnnouncementBanner from './components/AnnouncementBanner';

const INTRO_SEEN_KEY = 'rentals_intro_seen';

const AppRoutes: React.FC = () => {
  const { user } = useAuth();
  const isNative = Capacitor.isNativePlatform();
  // Visitors who have never signed in on this device see the intro page first.
  const [showIntro, setShowIntro] = useState(() => localStorage.getItem(INTRO_SEEN_KEY) !== '1');
  const [loginMode, setLoginMode] = useState<'login' | 'register'>('login');

  // Anyone who has signed in on this device has seen the app; skip the intro after logout.
  useEffect(() => {
    if (user) {
      localStorage.setItem(INTRO_SEEN_KEY, '1');
      setShowIntro(false);
    }
  }, [user]);

  // Only require login on Web
  if (!isNative && !user) {
    if (showIntro) {
      return (
        <IntroPage
          onStart={(mode) => {
            localStorage.setItem(INTRO_SEEN_KEY, '1');
            setLoginMode(mode);
            setShowIntro(false);
            window.scrollTo(0, 0);
          }}
        />
      );
    }
    return <LoginPage key={loginMode} initialMode={loginMode} onShowIntro={() => setShowIntro(true)} />;
  }

  return (
    <>
    <AnnouncementBanner uid={user?.uid} />
    <Routes>
      <Route path="/" element={<MainPage />} />
      <Route path="/:buildingName" element={<BuildingPage />} />
      <Route path="/:buildingName/tenants/add" element={<TenantFormPage />} />
      <Route path="/:buildingName/tenants/edit/:flatNo" element={<TenantFormPage />} />
      <Route path="/:buildingName/tenants/renew/:flatNo" element={<TenantFormPage />} />
      <Route path="/:buildingName/tenants/:flatNo/payments" element={<PaymentsPage />} />
      <Route path="/:buildingName/rentals" element={<RentalsReportPage />} />
      <Route path="/:buildingName/expenses" element={<ExpensesPage />} />
      <Route path="/:buildingName/deposits" element={<ExpensesPage kind="deposits" />} />
      <Route path="/:buildingName/notes" element={<NotesPage />} />
      <Route path="/worker-management" element={<WorkerManagementPage />} />
      <Route path="/events" element={<EventsPage />} />
      <Route path="/:buildingName/events" element={<EventsPage />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/admin" element={<AdminPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </>
  );
};

function App() {
  const isNative = Capacitor.isNativePlatform();
  const basename = isNative ? '/' : ((import.meta as any).env?.BASE_URL || '/');

  return (
    <AuthProvider>
      <BrowserRouter basename={basename}>
        <AppRoutes />
        <Toaster />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;