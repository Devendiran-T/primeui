export type DashboardTab =
  | 'overview'
  | 'profile'
  | 'activity'
  | 'notifications'
  | 'security'
  | 'preferences'
  | 'support';

export interface UserProfileData {
  id: string | null;
  fullName: string | null;
  email: string | null;
  phone: string | null;
  country: string | null;
  createdAt: string | null;
  lastLogin: string | null;
  accountStatus: string | null;
  verificationStatus: string | null;
  emailVerified: boolean | null;
  totalTransactions: number | null;
}

export interface AccountActivityItem {
  id: string;
  description: string;
  type:
    | 'Login'
    | 'Password Change'
    | 'Profile Update'
    | 'Email Verification'
    | 'Account Settings Update';
  date: string;
  time: string;
  status: string;
}

export interface NotificationItem {
  id: string;
  category:
    | 'Account Updates'
    | 'Security Alerts'
    | 'Platform Announcements'
    | 'Transaction Updates';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
}

export interface UserPreferences {
  appearance: 'dark' | 'light' | 'system';
  language: 'English';
  emailNotifications: boolean;
  platformNotifications: boolean;
  density: 'comfortable' | 'compact';
}
