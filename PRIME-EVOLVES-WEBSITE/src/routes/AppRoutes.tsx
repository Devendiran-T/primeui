import React, { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { HomePage } from '../pages/HomePage';

const PlaceholderPage = lazy(() => import('../pages/PlaceholderPage').then((m) => ({ default: m.PlaceholderPage })));
const AboutPage = lazy(() => import('../pages/AboutPage').then((m) => ({ default: m.AboutPage })));
const ContactPage = lazy(() => import('../pages/ContactPage').then((m) => ({ default: m.ContactPage })));
const SupportTicketsPage = lazy(() => import('../pages/SupportTicketsPage').then((m) => ({ default: m.SupportTicketsPage })));
const AdminSupportPage = lazy(() => import('../pages/AdminSupportPage').then((m) => ({ default: m.AdminSupportPage })));
const DashboardPage = lazy(() => import('../pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const ProfileAccountPage = lazy(() => import('../pages/ProfileAccountPage').then((m) => ({ default: m.ProfileAccountPage })));
const NotificationsPage = lazy(() => import('../pages/NotificationsPage').then((m) => ({ default: m.NotificationsPage })));
const AdminAnnouncementsPage = lazy(() => import('../pages/AdminAnnouncementsPage').then((m) => ({ default: m.AdminAnnouncementsPage })));
const SecurityPage = lazy(() => import('../pages/SecurityPage').then((m) => ({ default: m.SecurityPage })));
const EducationPage = lazy(() => import('../pages/EducationPage').then((m) => ({ default: m.EducationPage })));
const PlatformPage = lazy(() => import('../pages/PlatformPage').then((m) => ({ default: m.PlatformPage })));
const TradingPage = lazy(() => import('../pages/TradingPage').then((m) => ({ default: m.TradingPage })));
const TradingTerminalPage = lazy(() => import('../pages/TradingTerminalPage').then((m) => ({ default: m.TradingTerminalPage })));
const LoginPage = lazy(() => import('../pages/auth/LoginPage').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('../pages/auth/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const ForgotPasswordPage = lazy(() => import('../pages/auth/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })));
const VerifyEmailPage = lazy(() => import('../pages/auth/VerifyEmailPage').then((m) => ({ default: m.VerifyEmailPage })));
const ResetPasswordPage = lazy(() => import('../pages/auth/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage })));
const AdminLoginPage = lazy(() => import('../pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage })));
const AdminDashboardPage = lazy(() => import('../pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })));
const AdminFinancePage = lazy(() => import('../pages/admin/AdminFinancePage').then((m) => ({ default: m.AdminFinancePage })));
const AdminReconciliationPage = lazy(() => import('../pages/admin/AdminReconciliationPage').then((m) => ({ default: m.AdminReconciliationPage })));
const AdminCustomerSupportPage = lazy(() => import('../pages/admin/AdminCustomerSupportPage').then((m) => ({ default: m.AdminCustomerSupportPage })));
const AdminNotificationsPage = lazy(() => import('../pages/admin/AdminNotificationsPage').then((m) => ({ default: m.AdminNotificationsPage })));
const AdminBrokersPage = lazy(() => import('../pages/admin/AdminBrokersPage').then((m) => ({ default: m.AdminBrokersPage })));
const AdminBrokerIntegrationsPage = lazy(() => import('../pages/admin/AdminBrokerIntegrationsPage').then((m) => ({ default: m.AdminBrokerIntegrationsPage })));
const AdminReviewsPage = lazy(() => import('../pages/admin/AdminReviewsPage').then((m) => ({ default: m.AdminReviewsPage })));

export const AppRoutes: React.FC = () => {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#03020A]" />}>
      <Routes>
      <Route path="/" element={<HomePage />} />
      <Route
        path="/markets"
        element={<HomePage />}
      />
      <Route path="/trading" element={<TradingPage />} />
      <Route path="/platform" element={<PlatformPage />} />
      <Route path="/education" element={<EducationPage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/get-started" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/dashboard" element={<DashboardPage />} />
      <Route path="/profile" element={<ProfileAccountPage />} />
      <Route path="/notifications" element={<NotificationsPage />} />
      <Route path="/admin/announcements" element={<AdminAnnouncementsPage />} />
      <Route path="/security" element={<SecurityPage />} />
      <Route path="/control-center" element={<Navigate to="/control-center/login" replace />} />
      <Route path="/control-center/login" element={<AdminLoginPage />} />
      <Route path="/control-center/dashboard" element={<AdminDashboardPage />} />
      <Route path="/control-center/finance" element={<AdminFinancePage />} />
      <Route path="/control-center/finance/reconciliation" element={<AdminReconciliationPage />} />
      <Route path="/control-center/support" element={<AdminCustomerSupportPage />} />
      <Route path="/control-center/notifications" element={<AdminNotificationsPage />} />
      <Route path="/control-center/brokers" element={<AdminBrokersPage />} />
      <Route path="/control-center/broker-integrations" element={<AdminBrokerIntegrationsPage />} />
      <Route path="/control-center/reviews" element={<AdminReviewsPage />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/support/tickets" element={<SupportTicketsPage />} />
      <Route path="/admin/support" element={<AdminSupportPage />} />
      <Route
        path="/ai-analysis"
        element={
          <PlaceholderPage
            title="01 · AI Analysis"
            subtitle="Smarter Insights. Better Trades. Real-time AI market structure and sentiment intelligence."
          />
        }
      />
      <Route
        path="/voice-assistant"
        element={
          <PlaceholderPage
            title="02 · Voice Assistant"
            subtitle="Trade with Your Voice. Hands-free execution and instant market briefings."
          />
        }
      />
      <Route path="/engines-pairs" element={<TradingTerminalPage />} />
      <Route
        path="/academy"
        element={
          <PlaceholderPage
            title="04 · Academy"
            subtitle="Learn. Practice. Excel. Interactive curriculum and simulated market labs."
          />
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
};
