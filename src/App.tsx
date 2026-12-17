/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { EyeCareProvider } from './context/EyeCareContext';
import LoginPage from './pages/LoginPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import { api } from './services/authService';
import ClinicFinderPage from './pages/ClinicFinderPage';
import ColorVisionPage from './pages/ColorVisionPage';
import DashboardPage from './pages/DashboardPage';
import EducationGuidePage from './pages/EducationGuidePage';
import EyeImageUploadPage from './pages/EyeImageUploadPage';
import IpdExperimentPage from './pages/IpdExperimentPage';
import LandingPage from './pages/LandingPage';
import ProfileFormPage from './pages/ProfileFormPage';
import ProfileSettingsPage from './pages/ProfileSettingsPage';
import ScreeningResultsPage from './pages/ScreeningResultsPage';
import SymptomAssessmentPage from './pages/SymptomAssessmentPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

/** Client-side redirect only; the server enforces access to data. */
function AuthGate({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const [role, setRole] = useState<string | null>(null);
  const isPublic = ['/', '/login', '/admin/login'].includes(pathname);

  useEffect(() => {
    setRole(null);
    api<{ role: string }>('/me')
      .then((d) => setRole(d.role))
      .catch(() => setRole('guest'));
  }, [pathname]);

  if (isPublic) return <>{children}</>;
  if (role === null) return <p role="status" className="p-6 text-sm">Loading…</p>;
  if (pathname === '/admin') {
    return role === 'admin' ? <>{children}</> : <Navigate to="/admin/login" replace />;
  }
  if (role === 'admin') return <Navigate to="/admin" replace />;
  return role === 'user' ? <>{children}</> : <Navigate to="/login" replace />;
}

export default function App() {
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  useEffect(() => {
    const onQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  return (
    <EyeCareProvider>
      {quotaExceeded && (
        <div
          role="alert"
          className="sticky top-0 z-50 border-b border-amber-300 bg-amber-50 px-4 py-2.5 text-sm text-amber-950"
        >
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <div>
              <strong>Google Maps Platform free daily quota reached.</strong>{' '}
              To continue with higher limits, attach a Cloud Billing account on Google
              Cloud or use your own unrestricted API key.{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-medium"
              >
                Learn more
              </a>
            </div>
            <button
              type="button"
              onClick={() => setQuotaExceeded(false)}
              className="text-xs font-semibold px-2.5 py-1 rounded-lg border border-amber-300 hover:bg-amber-100 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
      <BrowserRouter>
        <ScrollToTop />
        <AuthGate>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/admin/login" element={<LoginPage key="admin" admin />} />
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/" element={<LandingPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/education" element={<EducationGuidePage />} />
          <Route path="/profile" element={<ProfileSettingsPage />} />
          <Route path="/profile/edit" element={<ProfileFormPage />} />
          <Route path="/screening" element={<SymptomAssessmentPage />} />
          <Route path="/screening/upload" element={<EyeImageUploadPage />} />
          <Route path="/screening/results" element={<ScreeningResultsPage />} />
          <Route path="/screening/results/:id" element={<ScreeningResultsPage />} />
          <Route path="/clinics" element={<ClinicFinderPage />} />
          <Route path="/color-vision" element={<ColorVisionPage />} />
          <Route path="/ipd" element={<IpdExperimentPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </AuthGate>
      </BrowserRouter>
    </EyeCareProvider>
  );
}
