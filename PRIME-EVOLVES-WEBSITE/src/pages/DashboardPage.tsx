import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DashboardLayout } from '../components/dashboard/DashboardLayout';
import { OverviewSection } from '../components/dashboard/OverviewSection';
import { ProfileSection } from '../components/dashboard/ProfileSection';
import { ActivitySection } from '../components/dashboard/ActivitySection';
import { NotificationsSection } from '../components/dashboard/NotificationsSection';
import { SecuritySection } from '../components/dashboard/SecuritySection';
import { PreferencesSection } from '../components/dashboard/PreferencesSection';
import { SupportSection } from '../components/dashboard/SupportSection';
import { LogoutModal } from '../components/dashboard/LogoutModal';
import {
  dashboardApi,
  loadUiPreferences,
  saveUiPreferences,
} from '../services/dashboardApi';
import type {
  AccountActivityItem,
  DashboardTab,
  NotificationItem,
  UserPreferences,
  UserProfileData,
} from '../types/dashboard';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [activity, setActivity] = useState<AccountActivityItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [preferences, setPreferences] = useState<UserPreferences>(() =>
    loadUiPreferences()
  );

  const [isLoading, setIsLoading] = useState(true);
  const [accountError, setAccountError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setIsLoading(true);
      const [profRes, actRes, notifRes] = await Promise.all([
        dashboardApi.getProfile(),
        dashboardApi.getActivity(),
        dashboardApi.getNotifications(),
      ]);
      if (!active) return;

      if (profRes.ok && profRes.data) {
        setProfile(profRes.data);
        setAccountError(null);
      } else {
        setProfile(null);
        setAccountError(profRes.error || 'Account data unavailable');
      }

      if (actRes.ok && actRes.data?.items) {
        setActivity(actRes.data.items);
      }
      if (notifRes.ok && notifRes.data?.items) {
        setNotifications(notifRes.data.items);
      }
      setIsLoading(false);
    };

    void load();
    return () => {
      active = false;
    };
  }, []);

  const handleMarkAsRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const handleChangePreferences = (next: UserPreferences) => {
    setPreferences(next);
    saveUiPreferences(next);
  };

  const handleConfirmLogout = async () => {
    await dashboardApi.logout();
    setLogoutModalOpen(false);
    navigate('/login');
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <>
      <DashboardLayout
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenLogout={() => setLogoutModalOpen(true)}
        unreadCount={unreadCount}
        userName={profile?.fullName ?? null}
      >
        {activeTab === 'overview' && (
          <OverviewSection
            profile={profile}
            activity={activity}
            isLoading={isLoading}
            error={accountError}
          />
        )}
        {activeTab === 'profile' && (
          <ProfileSection
            profile={profile}
            onProfileUpdated={(updates) =>
              setProfile((prev) => ({
                id: prev?.id ?? null,
                fullName: updates.fullName ?? prev?.fullName ?? null,
                email: prev?.email ?? null,
                phone: updates.phone ?? prev?.phone ?? null,
                country: updates.country ?? prev?.country ?? null,
                createdAt: prev?.createdAt ?? null,
                lastLogin: prev?.lastLogin ?? null,
                accountStatus: prev?.accountStatus ?? null,
                verificationStatus: prev?.verificationStatus ?? null,
                emailVerified: prev?.emailVerified ?? null,
                totalTransactions: prev?.totalTransactions ?? null,
              }))
            }
          />
        )}
        {activeTab === 'activity' && (
          <ActivitySection items={activity} isLoading={isLoading} />
        )}
        {activeTab === 'notifications' && (
          <NotificationsSection items={notifications} onMarkAsRead={handleMarkAsRead} />
        )}
        {activeTab === 'security' && (
          <SecuritySection
            profile={profile}
            onOpenLogout={() => setLogoutModalOpen(true)}
          />
        )}
        {activeTab === 'preferences' && (
          <PreferencesSection
            preferences={preferences}
            onChangePreferences={handleChangePreferences}
          />
        )}
        {activeTab === 'support' && <SupportSection />}
      </DashboardLayout>

      <LogoutModal
        open={logoutModalOpen}
        onCancel={() => setLogoutModalOpen(false)}
        onConfirm={handleConfirmLogout}
      />
    </>
  );
};
