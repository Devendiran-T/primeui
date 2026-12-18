import type { DatabaseSync } from 'node:sqlite';

interface Migration {
  id: string;
  description: string;
  up: (db: DatabaseSync) => void;
}

const MIGRATIONS: Migration[] = [
  {
    id: '001_initial_market_engines',
    description: 'Create market_providers, assets, and recently_selected_assets tables with indexes',
    up: (db: DatabaseSync) => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS market_providers (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          category TEXT NOT NULL CHECK (
            category IN ('LIVE_FOREX', 'OTC', 'CRYPTO', 'COMMODITIES', 'STOCKS', 'INDICES')
          ),
          is_authorized INTEGER NOT NULL DEFAULT 1 CHECK (is_authorized IN (0, 1)),
          status TEXT NOT NULL DEFAULT 'CONNECTED' CHECK (
            status IN ('CONNECTED', 'UNAVAILABLE', 'CONNECTING', 'ERROR')
          ),
          latency_ms INTEGER,
          timeout_ms INTEGER NOT NULL DEFAULT 3000,
          max_retries INTEGER NOT NULL DEFAULT 2,
          last_checked_at TEXT NOT NULL,
          last_error TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_market_providers_category
          ON market_providers (category);

        CREATE TABLE IF NOT EXISTS assets (
          id TEXT PRIMARY KEY,
          symbol TEXT NOT NULL UNIQUE,
          name TEXT NOT NULL,
          category TEXT NOT NULL CHECK (
            category IN ('LIVE_FOREX', 'OTC', 'CRYPTO', 'COMMODITIES', 'STOCKS', 'INDICES')
          ),
          market_type TEXT NOT NULL,
          provider_id TEXT NOT NULL,
          provider_symbol TEXT NOT NULL,
          icon TEXT NOT NULL,
          is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
          is_available INTEGER NOT NULL DEFAULT 1 CHECK (is_available IN (0, 1)),
          trading_session TEXT NOT NULL,
          display_order INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          FOREIGN KEY (provider_id) REFERENCES market_providers(id) ON UPDATE CASCADE
        );

        CREATE UNIQUE INDEX IF NOT EXISTS idx_assets_symbol_unique
          ON assets (symbol);
        CREATE INDEX IF NOT EXISTS idx_assets_category_order
          ON assets (category, display_order);
        CREATE INDEX IF NOT EXISTS idx_assets_provider
          ON assets (provider_id);
        CREATE INDEX IF NOT EXISTS idx_assets_active_available
          ON assets (is_active, is_available);

        CREATE TABLE IF NOT EXISTS recently_selected_assets (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id TEXT NOT NULL,
          asset_id TEXT NOT NULL,
          selected_at TEXT NOT NULL,
          FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE,
          UNIQUE (user_id, asset_id)
        );

        CREATE INDEX IF NOT EXISTS idx_recent_assets_user_time
          ON recently_selected_assets (user_id, selected_at DESC);
      `);
    },
  },
  {
    id: '002_chart_drawings',
    description: 'Create chart_drawings table for persistent user/asset chart annotations',
    up: (db: DatabaseSync) => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS chart_drawings (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          asset_id TEXT NOT NULL,
          timeframe TEXT NOT NULL,
          tool_type TEXT NOT NULL CHECK (
            tool_type IN (
              'trend_line',
              'horizontal_line',
              'vertical_line',
              'ray',
              'rectangle',
              'fibonacci',
              'text',
              'brush'
            )
          ),
          points_json TEXT NOT NULL,
          style_json TEXT NOT NULL,
          text TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_chart_drawings_user_asset
          ON chart_drawings (user_id, asset_id, created_at ASC);
      `);
    },
  },
  {
    id: '003_support_system',
    description: 'Create support_tickets, support_messages, support_attachments, faqs, faq_feedback, and notifications tables',
    up: (db: DatabaseSync) => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS support_tickets (
          id TEXT PRIMARY KEY,
          ticket_number TEXT NOT NULL UNIQUE,
          user_id TEXT NOT NULL,
          full_name TEXT NOT NULL,
          email TEXT NOT NULL,
          subject TEXT NOT NULL,
          category TEXT NOT NULL CHECK (
            category IN (
              'General Inquiry',
              'Account Issues',
              'Login Problems',
              'Technical Support',
              'Payment Issues',
              'Bug Report',
              'Feature Request',
              'Other'
            )
          ),
          priority TEXT NOT NULL DEFAULT 'Normal' CHECK (
            priority IN ('Low', 'Normal', 'High', 'Urgent')
          ),
          description TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'Open' CHECK (
            status IN ('Open', 'In Progress', 'Waiting for User', 'Resolved', 'Closed')
          ),
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          resolved_at TEXT
        );

        CREATE INDEX IF NOT EXISTS idx_support_tickets_user
          ON support_tickets (user_id, updated_at DESC);
        CREATE INDEX IF NOT EXISTS idx_support_tickets_status_priority
          ON support_tickets (status, priority);

        CREATE TABLE IF NOT EXISTS support_messages (
          id TEXT PRIMARY KEY,
          ticket_id TEXT NOT NULL,
          sender_id TEXT NOT NULL,
          sender_type TEXT NOT NULL CHECK (sender_type IN ('user', 'admin')),
          message TEXT NOT NULL,
          attachment_id TEXT,
          created_at TEXT NOT NULL,
          FOREIGN KEY (ticket_id) REFERENCES support_tickets(id) ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_support_messages_ticket
          ON support_messages (ticket_id, created_at ASC);

        CREATE TABLE IF NOT EXISTS support_attachments (
          id TEXT PRIMARY KEY,
          ticket_id TEXT NOT NULL,
          message_id TEXT,
          file_name TEXT NOT NULL,
          file_path TEXT NOT NULL,
          mime_type TEXT NOT NULL,
          file_size INTEGER NOT NULL,
          uploaded_at TEXT NOT NULL,
          FOREIGN KEY (ticket_id) REFERENCES support_tickets(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS faqs (
          id TEXT PRIMARY KEY,
          category TEXT NOT NULL CHECK (
            category IN (
              'General Questions',
              'Account & Registration',
              'Login & Security',
              'Platform Usage',
              'Trading Education',
              'Payments & Transactions',
              'Technical Issues'
            )
          ),
          question TEXT NOT NULL,
          answer TEXT NOT NULL,
          display_order INTEGER NOT NULL DEFAULT 0,
          is_published INTEGER NOT NULL DEFAULT 1 CHECK (is_published IN (0, 1)),
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_faqs_category_order
          ON faqs (category, display_order ASC);

        CREATE TABLE IF NOT EXISTS faq_feedback (
          id TEXT PRIMARY KEY,
          faq_id TEXT NOT NULL,
          user_id TEXT NOT NULL,
          is_helpful INTEGER NOT NULL CHECK (is_helpful IN (0, 1)),
          created_at TEXT NOT NULL,
          FOREIGN KEY (faq_id) REFERENCES faqs(id) ON DELETE CASCADE,
          UNIQUE (faq_id, user_id)
        );

        CREATE TABLE IF NOT EXISTS notifications (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
          category TEXT NOT NULL,
          title TEXT NOT NULL,
          message TEXT NOT NULL,
          is_read INTEGER NOT NULL DEFAULT 0 CHECK (is_read IN (0, 1)),
          created_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_notifications_user
          ON notifications (user_id, created_at DESC);
      `);
    },
  },
  {
    id: '004_user_profiles_verification',
    description: 'Create user_profiles, user_preferences, verification tokens, verification status, and audit logs',
    up: (db: DatabaseSync) => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS user_profiles (
          user_id TEXT PRIMARY KEY,
          full_name TEXT NOT NULL DEFAULT '',
          username TEXT UNIQUE,
          email TEXT UNIQUE,
          phone TEXT UNIQUE,
          country TEXT DEFAULT '',
          avatar_url TEXT,
          account_status TEXT NOT NULL DEFAULT 'Active',
          email_verified INTEGER NOT NULL DEFAULT 0 CHECK (email_verified IN (0, 1)),
          phone_verified INTEGER NOT NULL DEFAULT 0 CHECK (phone_verified IN (0, 1)),
          last_login_at TEXT,
          password_updated_at TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS user_preferences (
          user_id TEXT PRIMARY KEY,
          language TEXT NOT NULL DEFAULT 'English',
          timezone TEXT NOT NULL DEFAULT 'UTC',
          email_notifications INTEGER NOT NULL DEFAULT 1 CHECK (email_notifications IN (0, 1)),
          platform_notifications INTEGER NOT NULL DEFAULT 1 CHECK (platform_notifications IN (0, 1)),
          security_notifications INTEGER NOT NULL DEFAULT 1 CHECK (security_notifications IN (0, 1)),
          updated_at TEXT NOT NULL,
          FOREIGN KEY (user_id) REFERENCES user_profiles(user_id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS email_verification_tokens (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          token_hash TEXT NOT NULL UNIQUE,
          expires_at TEXT NOT NULL,
          used_at TEXT,
          created_at TEXT NOT NULL,
          FOREIGN KEY (user_id) REFERENCES user_profiles(user_id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS phone_verification_tokens (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          phone TEXT NOT NULL,
          otp_hash TEXT NOT NULL,
          attempts INTEGER NOT NULL DEFAULT 0,
          max_attempts INTEGER NOT NULL DEFAULT 5,
          expires_at TEXT NOT NULL,
          verified_at TEXT,
          created_at TEXT NOT NULL,
          FOREIGN KEY (user_id) REFERENCES user_profiles(user_id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS account_verification_status (
          user_id TEXT PRIMARY KEY,
          status TEXT NOT NULL DEFAULT 'Not Started' CHECK (
            status IN ('Not Started', 'Pending', 'Verified', 'Rejected', 'Requires Action')
          ),
          notes TEXT,
          updated_at TEXT NOT NULL,
          FOREIGN KEY (user_id) REFERENCES user_profiles(user_id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS account_audit_logs (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          action TEXT NOT NULL,
          details TEXT,
          created_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_audit_logs_user
          ON account_audit_logs (user_id, created_at DESC);
      `);
    },
  },
  {
    id: '005_notification_management',
    description: 'Create notification_preferences, notification_delivery_logs, announcements, and announcement_read_status tables',
    up: (db: DatabaseSync) => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS notification_preferences (
          user_id TEXT PRIMARY KEY,
          account_enabled INTEGER NOT NULL DEFAULT 1 CHECK (account_enabled IN (0, 1)),
          security_enabled INTEGER NOT NULL DEFAULT 1 CHECK (security_enabled IN (1)),
          support_enabled INTEGER NOT NULL DEFAULT 1 CHECK (support_enabled IN (0, 1)),
          announcements_enabled INTEGER NOT NULL DEFAULT 1 CHECK (announcements_enabled IN (0, 1)),
          in_app_enabled INTEGER NOT NULL DEFAULT 1 CHECK (in_app_enabled IN (0, 1)),
          email_enabled INTEGER NOT NULL DEFAULT 0 CHECK (email_enabled IN (0, 1)),
          updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS notification_delivery_logs (
          id TEXT PRIMARY KEY,
          notification_id TEXT NOT NULL,
          channel TEXT NOT NULL CHECK (channel IN ('in_app', 'email')),
          status TEXT NOT NULL CHECK (status IN ('delivered', 'skipped', 'failed', 'unconfigured')),
          error_message TEXT,
          created_at TEXT NOT NULL,
          FOREIGN KEY (notification_id) REFERENCES notifications(id) ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_notif_delivery_status
          ON notification_delivery_logs (status, created_at DESC);

        CREATE TABLE IF NOT EXISTS announcements (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          content TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'expired')),
          target_role TEXT NOT NULL DEFAULT 'all' CHECK (target_role IN ('all', 'user', 'admin')),
          published_at TEXT,
          expires_at TEXT,
          created_by TEXT NOT NULL,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_announcements_status
          ON announcements (status, published_at DESC);

        CREATE TABLE IF NOT EXISTS announcement_read_status (
          announcement_id TEXT NOT NULL,
          user_id TEXT NOT NULL,
          read_at TEXT NOT NULL,
          PRIMARY KEY (announcement_id, user_id),
          FOREIGN KEY (announcement_id) REFERENCES announcements(id) ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_notifications_user_read_date
          ON notifications (user_id, is_read, created_at DESC);
      `);
    },
  },
  {
    id: '006_security_sessions',
    description: 'Create user_sessions, security_activity_logs, revoked_tokens, user_two_factor_settings, and recovery_codes tables',
    up: (db: DatabaseSync) => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS user_sessions (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          token_hash TEXT NOT NULL UNIQUE,
          device_type TEXT NOT NULL DEFAULT 'Unknown Device',
          browser TEXT NOT NULL DEFAULT 'Unknown Browser',
          os TEXT NOT NULL DEFAULT 'Unknown OS',
          created_at TEXT NOT NULL,
          last_active_at TEXT NOT NULL,
          expires_at TEXT NOT NULL,
          revoked_at TEXT
        );

        CREATE INDEX IF NOT EXISTS idx_user_sessions_user
          ON user_sessions (user_id, revoked_at, last_active_at DESC);

        CREATE TABLE IF NOT EXISTS security_activity_logs (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          event_type TEXT NOT NULL,
          device_info TEXT,
          result TEXT NOT NULL CHECK (result IN ('success', 'failed', 'info')),
          details TEXT,
          created_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_security_activity_user
          ON security_activity_logs (user_id, created_at DESC);

        CREATE TABLE IF NOT EXISTS revoked_tokens (
          token_hash TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          revoked_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS user_two_factor_settings (
          user_id TEXT PRIMARY KEY,
          enabled INTEGER NOT NULL DEFAULT 0 CHECK (enabled IN (0, 1)),
          method TEXT NOT NULL DEFAULT 'totp' CHECK (method IN ('totp', 'email')),
          secret_hash TEXT,
          updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS recovery_codes (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          code_hash TEXT NOT NULL UNIQUE,
          used_at TEXT,
          created_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_recovery_codes_user
          ON recovery_codes (user_id, used_at);
      `);
    },
  },
  {
    id: '007_admin_panel',
    description: 'Create admin_accounts, admin_sessions, admin_invitations, admin_audit_logs, and account_status_history tables',
    up: (db: DatabaseSync) => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS admin_accounts (
          id TEXT PRIMARY KEY,
          email TEXT NOT NULL UNIQUE,
          password_hash TEXT NOT NULL,
          role TEXT NOT NULL CHECK (
            role IN ('Super Admin', 'Admin', 'Support Admin', 'Finance Admin')
          ),
          is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
          is_initial_super_admin INTEGER NOT NULL DEFAULT 0 CHECK (is_initial_super_admin IN (0, 1)),
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS admin_sessions (
          id TEXT PRIMARY KEY,
          admin_id TEXT NOT NULL,
          token_hash TEXT NOT NULL UNIQUE,
          expires_at TEXT NOT NULL,
          revoked_at TEXT,
          created_at TEXT NOT NULL,
          FOREIGN KEY (admin_id) REFERENCES admin_accounts(id) ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_admin_sessions_token
          ON admin_sessions (token_hash, revoked_at);

        CREATE TABLE IF NOT EXISTS admin_invitations (
          id TEXT PRIMARY KEY,
          email TEXT NOT NULL UNIQUE,
          role TEXT NOT NULL CHECK (
            role IN ('Super Admin', 'Admin', 'Support Admin', 'Finance Admin')
          ),
          token_hash TEXT NOT NULL UNIQUE,
          invited_by TEXT NOT NULL,
          expires_at TEXT NOT NULL,
          accepted_at TEXT,
          created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS admin_audit_logs (
          id TEXT PRIMARY KEY,
          admin_id TEXT,
          action_type TEXT NOT NULL,
          target_ref TEXT,
          metadata_json TEXT,
          result TEXT NOT NULL CHECK (result IN ('success', 'failed')),
          created_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_admin_audit_time
          ON admin_audit_logs (created_at DESC);

        CREATE TABLE IF NOT EXISTS account_status_history (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          admin_id TEXT NOT NULL,
          previous_status TEXT NOT NULL,
          new_status TEXT NOT NULL,
          reason TEXT NOT NULL,
          created_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_account_status_history_user
          ON account_status_history (user_id, created_at DESC);
      `);
    },
  },
  {
    id: '008_admin_finance',
    description: 'Create wallets, immutable wallet_ledger, deposit_requests, and withdrawal_requests tables using exact integer minor units',
    up: (db: DatabaseSync) => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS wallets (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          currency TEXT NOT NULL DEFAULT 'USD',
          available_cents INTEGER NOT NULL DEFAULT 0 CHECK (available_cents >= 0),
          reserved_cents INTEGER NOT NULL DEFAULT 0 CHECK (reserved_cents >= 0),
          status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Frozen', 'Closed')),
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          UNIQUE (user_id, currency)
        );

        CREATE INDEX IF NOT EXISTS idx_wallets_user ON wallets (user_id);

        CREATE TABLE IF NOT EXISTS wallet_ledger (
          id TEXT PRIMARY KEY,
          wallet_id TEXT NOT NULL,
          reference TEXT NOT NULL UNIQUE,
          idempotency_key TEXT NOT NULL UNIQUE,
          category TEXT NOT NULL CHECK (
            category IN ('Deposit', 'Withdrawal', 'Adjustment', 'Refund', 'Reversal')
          ),
          direction TEXT NOT NULL CHECK (
            direction IN ('credit', 'debit', 'reserve', 'release')
          ),
          amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
          currency TEXT NOT NULL,
          balance_before_cents INTEGER NOT NULL,
          balance_after_cents INTEGER NOT NULL,
          description TEXT NOT NULL,
          admin_id TEXT,
          created_at TEXT NOT NULL,
          FOREIGN KEY (wallet_id) REFERENCES wallets(id)
        );

        CREATE INDEX IF NOT EXISTS idx_wallet_ledger_wallet
          ON wallet_ledger (wallet_id, created_at DESC);

        CREATE TABLE IF NOT EXISTS deposit_requests (
          id TEXT PRIMARY KEY,
          reference TEXT NOT NULL UNIQUE,
          idempotency_key TEXT NOT NULL UNIQUE,
          user_id TEXT NOT NULL,
          wallet_id TEXT NOT NULL,
          amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
          currency TEXT NOT NULL,
          payment_method TEXT NOT NULL,
          provider_reference TEXT,
          status TEXT NOT NULL DEFAULT 'Pending' CHECK (
            status IN ('Pending', 'Approved', 'Rejected', 'Failed')
          ),
          rejection_reason TEXT,
          reviewed_by TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          completed_at TEXT,
          FOREIGN KEY (wallet_id) REFERENCES wallets(id)
        );

        CREATE INDEX IF NOT EXISTS idx_deposit_requests_status
          ON deposit_requests (status, created_at DESC);

        CREATE TABLE IF NOT EXISTS withdrawal_requests (
          id TEXT PRIMARY KEY,
          reference TEXT NOT NULL UNIQUE,
          idempotency_key TEXT NOT NULL UNIQUE,
          user_id TEXT NOT NULL,
          wallet_id TEXT NOT NULL,
          amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
          currency TEXT NOT NULL,
          destination_masked TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'Pending' CHECK (
            status IN ('Pending', 'Approved', 'Rejected', 'Completed', 'Failed')
          ),
          rejection_reason TEXT,
          reviewed_by TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          completed_at TEXT,
          FOREIGN KEY (wallet_id) REFERENCES wallets(id)
        );

        CREATE INDEX IF NOT EXISTS idx_withdrawal_requests_status
          ON withdrawal_requests (status, created_at DESC);
      `);
    },
  },
  {
    id: '009_admin_support_customer_mgmt',
    description: 'Add support_ticket_assignments, support_ticket_status_history, support_ticket_internal_notes, and support_ticket_escalations tables',
    up: (db: DatabaseSync) => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS support_ticket_assignments (
          id TEXT PRIMARY KEY,
          ticket_id TEXT NOT NULL,
          agent_id TEXT NOT NULL,
          assigned_by TEXT NOT NULL,
          assigned_at TEXT NOT NULL,
          FOREIGN KEY (ticket_id) REFERENCES support_tickets(id) ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_ticket_assignments_ticket
          ON support_ticket_assignments (ticket_id, assigned_at DESC);

        CREATE TABLE IF NOT EXISTS support_ticket_status_history (
          id TEXT PRIMARY KEY,
          ticket_id TEXT NOT NULL,
          previous_status TEXT NOT NULL,
          new_status TEXT NOT NULL,
          changed_by TEXT NOT NULL,
          created_at TEXT NOT NULL,
          FOREIGN KEY (ticket_id) REFERENCES support_tickets(id) ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_ticket_status_history_ticket
          ON support_ticket_status_history (ticket_id, created_at DESC);

        CREATE TABLE IF NOT EXISTS support_ticket_internal_notes (
          id TEXT PRIMARY KEY,
          ticket_id TEXT NOT NULL,
          admin_id TEXT NOT NULL,
          note TEXT NOT NULL,
          created_at TEXT NOT NULL,
          FOREIGN KEY (ticket_id) REFERENCES support_tickets(id) ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_ticket_notes_ticket
          ON support_ticket_internal_notes (ticket_id, created_at DESC);

        CREATE TABLE IF NOT EXISTS support_ticket_escalations (
          id TEXT PRIMARY KEY,
          ticket_id TEXT NOT NULL,
          reason TEXT NOT NULL,
          escalated_to_role TEXT NOT NULL,
          explanation TEXT NOT NULL,
          escalated_by TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'Escalated',
          created_at TEXT NOT NULL,
          FOREIGN KEY (ticket_id) REFERENCES support_tickets(id) ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_ticket_escalations_ticket
          ON support_ticket_escalations (ticket_id, created_at DESC);
      `);
    },
  },
  {
    id: '010_admin_notifications_campaigns',
    description: 'Add notification_templates, notification_campaigns, and notification_audience_snapshots tables',
    up: (db: DatabaseSync) => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS notification_templates (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL UNIQUE,
          subject TEXT NOT NULL,
          body TEXT NOT NULL,
          category TEXT NOT NULL,
          channel TEXT NOT NULL CHECK (channel IN ('in_app', 'email')),
          is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS notification_campaigns (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          message TEXT NOT NULL,
          category TEXT NOT NULL,
          channel TEXT NOT NULL CHECK (channel IN ('in_app', 'email')),
          audience_type TEXT NOT NULL CHECK (
            audience_type IN ('all_active', 'verified', 'unverified')
          ),
          status TEXT NOT NULL DEFAULT 'Draft' CHECK (
            status IN ('Draft', 'Scheduled', 'Queued', 'Processing', 'Sent', 'Delivered', 'Failed', 'Cancelled')
          ),
          recipient_count INTEGER NOT NULL DEFAULT 0,
          scheduled_at TEXT,
          sent_at TEXT,
          created_by TEXT NOT NULL,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_notif_campaigns_status
          ON notification_campaigns (status, created_at DESC);

        CREATE TABLE IF NOT EXISTS notification_audience_snapshots (
          id TEXT PRIMARY KEY,
          campaign_id TEXT NOT NULL,
          user_id TEXT NOT NULL,
          delivery_status TEXT NOT NULL,
          created_at TEXT NOT NULL,
          FOREIGN KEY (campaign_id) REFERENCES notification_campaigns(id) ON DELETE CASCADE,
          UNIQUE (campaign_id, user_id)
        );
      `);
    },
  },
  {
    id: '011_broker_management',
    description: 'Add brokers, broker_market_capabilities, broker_feature_capabilities, broker_connection_checks, and broker_activity_logs tables',
    up: (db: DatabaseSync) => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS brokers (
          id TEXT PRIMARY KEY,
          code TEXT NOT NULL UNIQUE,
          display_name TEXT NOT NULL,
          description TEXT NOT NULL DEFAULT '',
          website_url TEXT,
          integration_type TEXT NOT NULL DEFAULT 'REST API',
          regions TEXT NOT NULL DEFAULT '',
          currencies TEXT NOT NULL DEFAULT 'USD',
          notes TEXT NOT NULL DEFAULT '',
          status TEXT NOT NULL DEFAULT 'Pending' CHECK (
            status IN ('Active', 'Disabled', 'Pending', 'Archived')
          ),
          connection_status TEXT NOT NULL DEFAULT 'Not Configured' CHECK (
            connection_status IN ('Not Configured', 'Not Connected', 'Testing', 'Connected', 'Connection Failed', 'Disabled')
          ),
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_brokers_status ON brokers (status);

        CREATE TABLE IF NOT EXISTS broker_market_capabilities (
          id TEXT PRIMARY KEY,
          broker_id TEXT NOT NULL,
          market_category TEXT NOT NULL CHECK (
            market_category IN ('Forex', 'OTC', 'Cryptocurrency', 'Commodities', 'Stocks', 'Indices')
          ),
          availability_status TEXT NOT NULL DEFAULT 'Unavailable',
          notes TEXT,
          verified_at TEXT,
          FOREIGN KEY (broker_id) REFERENCES brokers(id),
          UNIQUE (broker_id, market_category)
        );

        CREATE TABLE IF NOT EXISTS broker_feature_capabilities (
          id TEXT PRIMARY KEY,
          broker_id TEXT NOT NULL,
          capability TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'Not Reviewed' CHECK (
            status IN ('Not Reviewed', 'Supported', 'Unsupported', 'Under Testing', 'Unavailable')
          ),
          updated_at TEXT NOT NULL,
          FOREIGN KEY (broker_id) REFERENCES brokers(id),
          UNIQUE (broker_id, capability)
        );

        CREATE TABLE IF NOT EXISTS broker_connection_checks (
          id TEXT PRIMARY KEY,
          broker_id TEXT NOT NULL,
          status TEXT NOT NULL,
          error_summary TEXT,
          checked_by TEXT NOT NULL,
          checked_at TEXT NOT NULL,
          FOREIGN KEY (broker_id) REFERENCES brokers(id)
        );

        CREATE TABLE IF NOT EXISTS broker_activity_logs (
          id TEXT PRIMARY KEY,
          broker_id TEXT NOT NULL,
          event_type TEXT NOT NULL,
          status TEXT NOT NULL,
          admin_id TEXT NOT NULL,
          details TEXT,
          created_at TEXT NOT NULL,
          FOREIGN KEY (broker_id) REFERENCES brokers(id)
        );

        CREATE INDEX IF NOT EXISTS idx_broker_logs_broker
          ON broker_activity_logs (broker_id, created_at DESC);
      `);
    },
  },
  {
    id: '012_broker_api_integration_framework',
    description: 'Create broker_api_credentials, broker_connection_sessions, broker_integration_events, broker_api_request_logs, broker_data_sync_history, and broker_external_references tables',
    up: (db: DatabaseSync) => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS broker_api_credentials (
          id TEXT PRIMARY KEY,
          broker_id TEXT NOT NULL,
          environment TEXT NOT NULL CHECK (environment IN ('sandbox', 'production')),
          auth_method TEXT NOT NULL CHECK (auth_method IN ('api_key', 'oauth2', 'signed_request', 'session', 'other')),
          key_label TEXT NOT NULL,
          encrypted_payload TEXT NOT NULL,
          iv TEXT NOT NULL,
          auth_tag TEXT NOT NULL,
          masked_preview TEXT NOT NULL,
          version INTEGER NOT NULL DEFAULT 1,
          expires_at TEXT,
          rotated_at TEXT,
          updated_by TEXT NOT NULL,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          FOREIGN KEY (broker_id) REFERENCES brokers(id),
          UNIQUE (broker_id, environment)
        );

        CREATE TABLE IF NOT EXISTS broker_connection_sessions (
          id TEXT PRIMARY KEY,
          broker_id TEXT NOT NULL,
          environment TEXT NOT NULL CHECK (environment IN ('sandbox', 'production')),
          status TEXT NOT NULL CHECK (
            status IN (
              'Not Configured',
              'Disconnected',
              'Connecting',
              'Connected',
              'Reconnecting',
              'Authentication Failed',
              'Rate Limited',
              'Unavailable'
            )
          ),
          connected_at TEXT,
          disconnected_at TEXT,
          last_health_check_at TEXT,
          last_error_code TEXT,
          last_error_message TEXT,
          updated_at TEXT NOT NULL,
          FOREIGN KEY (broker_id) REFERENCES brokers(id)
        );

        CREATE INDEX IF NOT EXISTS idx_broker_conn_sessions_broker
          ON broker_connection_sessions (broker_id, updated_at DESC);

        CREATE TABLE IF NOT EXISTS broker_integration_events (
          id TEXT PRIMARY KEY,
          broker_id TEXT NOT NULL,
          environment TEXT,
          event_type TEXT NOT NULL,
          severity TEXT NOT NULL DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'error')),
          message TEXT NOT NULL,
          metadata_json TEXT,
          created_at TEXT NOT NULL,
          FOREIGN KEY (broker_id) REFERENCES brokers(id)
        );

        CREATE INDEX IF NOT EXISTS idx_broker_integration_events_broker
          ON broker_integration_events (broker_id, created_at DESC);

        CREATE TABLE IF NOT EXISTS broker_api_request_logs (
          id TEXT PRIMARY KEY,
          request_id TEXT NOT NULL,
          broker_id TEXT NOT NULL,
          operation TEXT NOT NULL,
          status TEXT NOT NULL CHECK (status IN ('ok', 'error', 'timeout', 'rate_limited', 'unsupported', 'circuit_open')),
          latency_ms INTEGER NOT NULL DEFAULT 0,
          provider_timestamp TEXT,
          error_code TEXT,
          safe_error_message TEXT,
          created_at TEXT NOT NULL,
          FOREIGN KEY (broker_id) REFERENCES brokers(id)
        );

        CREATE INDEX IF NOT EXISTS idx_broker_api_logs_created
          ON broker_api_request_logs (created_at DESC);

        CREATE TABLE IF NOT EXISTS broker_data_sync_history (
          id TEXT PRIMARY KEY,
          broker_id TEXT NOT NULL,
          sync_type TEXT NOT NULL,
          status TEXT NOT NULL CHECK (status IN ('ok', 'partial', 'failed', 'skipped')),
          records_count INTEGER NOT NULL DEFAULT 0,
          provider_timestamp TEXT,
          freshness_seconds INTEGER,
          error_message TEXT,
          created_at TEXT NOT NULL,
          FOREIGN KEY (broker_id) REFERENCES brokers(id)
        );

        CREATE TABLE IF NOT EXISTS broker_external_references (
          id TEXT PRIMARY KEY,
          broker_id TEXT NOT NULL,
          entity_type TEXT NOT NULL,
          internal_ref TEXT NOT NULL,
          external_ref TEXT NOT NULL,
          idempotency_key TEXT UNIQUE,
          created_at TEXT NOT NULL,
          FOREIGN KEY (broker_id) REFERENCES brokers(id)
        );
      `);
    },
  },
  {
    id: '013_transaction_reconciliation_reports',
    description: 'Create reconciliation_runs, reconciliation_results, reconciliation_exceptions, reconciliation_notes, and financial_export_jobs tables',
    up: (db: DatabaseSync) => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS reconciliation_runs (
          id TEXT PRIMARY KEY,
          run_ref TEXT NOT NULL UNIQUE,
          provider TEXT NOT NULL DEFAULT 'all',
          date_from TEXT,
          date_to TEXT,
          status TEXT NOT NULL CHECK (status IN ('Running', 'Completed', 'Failed')),
          total_internal INTEGER NOT NULL DEFAULT 0,
          total_provider INTEGER NOT NULL DEFAULT 0,
          matched_count INTEGER NOT NULL DEFAULT 0,
          exception_count INTEGER NOT NULL DEFAULT 0,
          retry_count INTEGER NOT NULL DEFAULT 0,
          error_message TEXT,
          triggered_by TEXT NOT NULL,
          started_at TEXT NOT NULL,
          completed_at TEXT
        );

        CREATE INDEX IF NOT EXISTS idx_reconciliation_runs_started
          ON reconciliation_runs (started_at DESC);

        CREATE TABLE IF NOT EXISTS reconciliation_results (
          id TEXT PRIMARY KEY,
          run_id TEXT NOT NULL,
          internal_ref TEXT,
          external_ref TEXT,
          record_type TEXT NOT NULL CHECK (record_type IN ('Deposit', 'Withdrawal', 'Provider')),
          status TEXT NOT NULL CHECK (
            status IN (
              'Matched',
              'Unmatched Internal Record',
              'Unmatched Provider Record',
              'Amount Mismatch',
              'Currency Mismatch',
              'Status Mismatch',
              'Duplicate Reference',
              'Under Investigation',
              'Resolved',
              'Requires Manual Review'
            )
          ),
          expected_amount_cents INTEGER,
          reported_amount_cents INTEGER,
          expected_currency TEXT,
          reported_currency TEXT,
          internal_status TEXT,
          provider_status TEXT,
          mismatch_reason TEXT,
          reconciled_at TEXT NOT NULL,
          FOREIGN KEY (run_id) REFERENCES reconciliation_runs(id) ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_reconciliation_results_run
          ON reconciliation_results (run_id, status);

        CREATE TABLE IF NOT EXISTS reconciliation_exceptions (
          id TEXT PRIMARY KEY,
          run_id TEXT NOT NULL,
          result_id TEXT NOT NULL,
          internal_ref TEXT,
          external_ref TEXT,
          category TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'Open' CHECK (
            status IN ('Open', 'Under Investigation', 'Requires Manual Review', 'Resolved')
          ),
          expected_amount_cents INTEGER,
          reported_amount_cents INTEGER,
          expected_currency TEXT,
          reported_currency TEXT,
          internal_status TEXT,
          provider_status TEXT,
          mismatch_reason TEXT NOT NULL,
          assigned_to TEXT,
          resolution_reason TEXT,
          resolved_by TEXT,
          resolved_at TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          FOREIGN KEY (run_id) REFERENCES reconciliation_runs(id) ON DELETE CASCADE,
          FOREIGN KEY (result_id) REFERENCES reconciliation_results(id) ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_reconciliation_exceptions_status
          ON reconciliation_exceptions (status, created_at DESC);

        CREATE TABLE IF NOT EXISTS reconciliation_notes (
          id TEXT PRIMARY KEY,
          exception_id TEXT NOT NULL,
          author_id TEXT NOT NULL,
          note TEXT NOT NULL,
          created_at TEXT NOT NULL,
          FOREIGN KEY (exception_id) REFERENCES reconciliation_exceptions(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS financial_export_jobs (
          id TEXT PRIMARY KEY,
          export_ref TEXT NOT NULL UNIQUE,
          report_type TEXT NOT NULL CHECK (
            report_type IN ('deposits', 'withdrawals', 'wallet_ledger', 'providers', 'exceptions')
          ),
          format TEXT NOT NULL CHECK (format IN ('csv', 'xlsx', 'pdf')),
          date_from TEXT,
          date_to TEXT,
          status TEXT NOT NULL CHECK (status IN ('Completed', 'Queued', 'Failed')),
          row_count INTEGER NOT NULL DEFAULT 0,
          content_preview TEXT,
          generated_by TEXT NOT NULL,
          created_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_financial_exports_created
          ON financial_export_jobs (created_at DESC);
      `);
    },
  },
  {
    id: '014_user_auth_backend',
    description: 'Add user_credentials and password_reset_tokens tables reusing existing user_profiles, user_sessions, and email_verification_tokens',
    up: (db: DatabaseSync) => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS user_credentials (
          user_id TEXT PRIMARY KEY,
          password_hash TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          FOREIGN KEY (user_id) REFERENCES user_profiles(user_id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS password_reset_tokens (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          token_hash TEXT NOT NULL UNIQUE,
          expires_at TEXT NOT NULL,
          used_at TEXT,
          created_at TEXT NOT NULL,
          FOREIGN KEY (user_id) REFERENCES user_profiles(user_id) ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_user
          ON password_reset_tokens (user_id, created_at DESC);
      `);
    },
  },
  {
    id: '018_community_reviews',
    description: 'Create community_reviews table for moderated user reviews and ratings',
    up: (db: DatabaseSync) => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS community_reviews (
          id TEXT PRIMARY KEY,
          user_id TEXT,
          display_name TEXT NOT NULL,
          rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
          title TEXT,
          content TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
          is_verified INTEGER NOT NULL DEFAULT 0 CHECK (is_verified IN (0, 1)),
          moderation_note TEXT,
          reviewed_by_admin_id TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_community_reviews_status_created
          ON community_reviews (status, created_at DESC);
      `);
    },
  },
];

export function runMigrations(db: DatabaseSync): string[] {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id TEXT PRIMARY KEY,
      description TEXT NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);

  const appliedStmt = db.prepare('SELECT id FROM schema_migrations');
  const appliedIds = new Set(
    (appliedStmt.all() as Array<{ id: string }>).map((row) => row.id)
  );

  const newlyApplied: string[] = [];
  const insertMigration = db.prepare(
    'INSERT INTO schema_migrations (id, description, applied_at) VALUES (?, ?, ?)'
  );

  for (const migration of MIGRATIONS) {
    if (appliedIds.has(migration.id)) continue;
    db.exec('BEGIN');
    try {
      migration.up(db);
      insertMigration.run(migration.id, migration.description, new Date().toISOString());
      db.exec('COMMIT');
      newlyApplied.push(migration.id);
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  return newlyApplied;
}
