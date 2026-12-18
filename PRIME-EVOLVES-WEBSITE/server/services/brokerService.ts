import type { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import type { AdminService } from './adminService.js';

export const MARKET_CATEGORIES = [
  'Forex',
  'OTC',
  'Cryptocurrency',
  'Commodities',
  'Stocks',
  'Indices',
] as const;

export const DEFAULT_CAPABILITIES = [
  'Market data access',
  'Account information access',
  'Deposit support',
  'Withdrawal support',
  'Order execution support',
  'Trade history access',
] as const;

export class BrokerService {
  private db: DatabaseSync;
  private adminService: AdminService;

  constructor(db: DatabaseSync, adminService: AdminService) {
    this.db = db;
    this.adminService = adminService;
  }

  private logActivity(
    brokerId: string,
    eventType: string,
    status: string,
    adminId: string,
    details?: string
  ) {
    this.db
      .prepare(
        `INSERT INTO broker_activity_logs (id, broker_id, event_type, status, admin_id, details, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(crypto.randomUUID(), brokerId, eventType, status, adminId, details ?? null, new Date().toISOString());

    this.adminService.logAudit({
      adminId,
      actionType: `BROKER_${eventType}`,
      targetRef: brokerId,
      metadata: details ? { details } : undefined,
      result: status === 'failed' ? 'failed' : 'success',
    });
  }

  listBrokers() {
    const brokers = this.db
      .prepare('SELECT * FROM brokers ORDER BY updated_at DESC')
      .all() as Array<Record<string, unknown>>;

    return {
      summary: {
        total: brokers.length,
        active: brokers.filter((b) => b.status === 'Active').length,
        disabled: brokers.filter((b) => b.status === 'Disabled').length,
        pending: brokers.filter((b) => b.status === 'Pending').length,
        archived: brokers.filter((b) => b.status === 'Archived').length,
        failed_checks: brokers.filter((b) => b.connection_status === 'Connection Failed').length,
      },
      brokers,
    };
  }

  getBroker(brokerId: string) {
    return this.db.prepare('SELECT * FROM brokers WHERE id = ?').get(brokerId) ?? null;
  }

  createBroker(
    input: {
      code: string;
      display_name: string;
      description?: string;
      website_url?: string;
      integration_type?: string;
      regions?: string;
      currencies?: string;
      notes?: string;
    },
    adminId: string
  ) {
    const code = input.code.trim().toUpperCase();
    const existing = this.db.prepare('SELECT id FROM brokers WHERE code = ?').get(code);
    if (existing) {
      const err = new Error(`Broker code "${code}" already exists.`);
      (err as Error & { statusCode?: number }).statusCode = 409;
      throw err;
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    this.db
      .prepare(
        `INSERT INTO brokers (
          id, code, display_name, description, website_url, integration_type,
          regions, currencies, notes, status, connection_status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', 'Not Configured', ?, ?)`
      )
      .run(
        id,
        code,
        input.display_name.trim(),
        (input.description ?? '').trim(),
        input.website_url?.trim() ?? null,
        input.integration_type?.trim() || 'REST API',
        (input.regions ?? '').trim(),
        (input.currencies ?? 'USD').trim(),
        (input.notes ?? '').trim(),
        now,
        now
      );

    // Initialize capability registry as 'Not Reviewed'
    const insertCap = this.db.prepare(
      `INSERT INTO broker_feature_capabilities (id, broker_id, capability, status, updated_at)
       VALUES (?, ?, ?, 'Not Reviewed', ?)`
    );
    for (const cap of DEFAULT_CAPABILITIES) {
      insertCap.run(crypto.randomUUID(), id, cap, now);
    }

    this.logActivity(id, 'REGISTERED', 'success', adminId, `Registered broker ${code}`);
    return this.getBroker(id);
  }

  updateBroker(
    brokerId: string,
    updates: Partial<{
      display_name: string;
      description: string;
      website_url: string;
      integration_type: string;
      regions: string;
      currencies: string;
      notes: string;
    }>,
    adminId: string
  ) {
    const existing = this.getBroker(brokerId) as Record<string, unknown> | null;
    if (!existing) return null;

    const now = new Date().toISOString();
    this.db
      .prepare(
        `UPDATE brokers
         SET display_name = ?, description = ?, website_url = ?, integration_type = ?,
             regions = ?, currencies = ?, notes = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(
        updates.display_name ?? existing.display_name,
        updates.description ?? existing.description,
        updates.website_url !== undefined ? updates.website_url : existing.website_url,
        updates.integration_type ?? existing.integration_type,
        updates.regions ?? existing.regions,
        updates.currencies ?? existing.currencies,
        updates.notes ?? existing.notes,
        now,
        brokerId
      );

    this.logActivity(brokerId, 'UPDATED', 'success', adminId, 'Updated broker details');
    return this.getBroker(brokerId);
  }

  setBrokerStatus(
    brokerId: string,
    status: 'Active' | 'Disabled' | 'Archived',
    adminId: string
  ) {
    const existing = this.getBroker(brokerId) as Record<string, unknown> | null;
    if (!existing) return null;
    const now = new Date().toISOString();
    const connStatus = status === 'Disabled' ? 'Disabled' : existing.connection_status;
    this.db
      .prepare('UPDATE brokers SET status = ?, connection_status = ?, updated_at = ? WHERE id = ?')
      .run(status, connStatus, now, brokerId);

    this.logActivity(brokerId, `STATUS_${status.toUpperCase()}`, 'success', adminId, `Status changed to ${status}`);
    return this.getBroker(brokerId);
  }

  getMarkets(brokerId: string) {
    return this.db
      .prepare('SELECT * FROM broker_market_capabilities WHERE broker_id = ? ORDER BY market_category ASC')
      .all(brokerId);
  }

  setMarkets(
    brokerId: string,
    markets: Array<{ market_category: string; availability_status: string; notes?: string }>,
    adminId: string
  ) {
    if (!this.getBroker(brokerId)) return null;
    const now = new Date().toISOString();
    const upsert = this.db.prepare(
      `INSERT INTO broker_market_capabilities (id, broker_id, market_category, availability_status, notes, verified_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(broker_id, market_category) DO UPDATE SET
         availability_status = excluded.availability_status,
         notes = excluded.notes,
         verified_at = excluded.verified_at`
    );

    for (const m of markets) {
      if ((MARKET_CATEGORIES as readonly string[]).includes(m.market_category)) {
        upsert.run(crypto.randomUUID(), brokerId, m.market_category, m.availability_status, m.notes ?? null, now);
      }
    }

    this.logActivity(brokerId, 'MARKETS_UPDATED', 'success', adminId, `Updated ${markets.length} market entries`);
    return this.getMarkets(brokerId);
  }

  getCapabilities(brokerId: string) {
    return this.db
      .prepare('SELECT * FROM broker_feature_capabilities WHERE broker_id = ? ORDER BY capability ASC')
      .all(brokerId);
  }

  setCapabilities(
    brokerId: string,
    capabilities: Array<{ capability: string; status: string }>,
    adminId: string
  ) {
    if (!this.getBroker(brokerId)) return null;
    const now = new Date().toISOString();
    const upsert = this.db.prepare(
      `INSERT INTO broker_feature_capabilities (id, broker_id, capability, status, updated_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(broker_id, capability) DO UPDATE SET
         status = excluded.status,
         updated_at = excluded.updated_at`
    );
    for (const c of capabilities) {
      upsert.run(crypto.randomUUID(), brokerId, c.capability, c.status, now);
    }
    this.logActivity(brokerId, 'CAPABILITIES_UPDATED', 'success', adminId, `Updated ${capabilities.length} capabilities`);
    return this.getCapabilities(brokerId);
  }

  getConnectionStatus(brokerId: string) {
    const broker = this.getBroker(brokerId) as { id: string; connection_status: string } | null;
    if (!broker) return null;
    const checks = this.db
      .prepare('SELECT * FROM broker_connection_checks WHERE broker_id = ? ORDER BY checked_at DESC LIMIT 10')
      .all(brokerId);
    return { broker_id: broker.id, connection_status: broker.connection_status, checks };
  }

  runConnectionTest(brokerId: string, adminId: string) {
    const broker = this.getBroker(brokerId) as { id: string; code: string } | null;
    if (!broker) return null;

    // PRD 17 rule: Never report 'Connected' without a real integration test (PRD 18)
    const now = new Date().toISOString();
    const status = 'Not Configured';
    const errorSummary =
      'External broker API adapter is not configured yet (scheduled for PRD 18).';

    this.db
      .prepare(
        `INSERT INTO broker_connection_checks (id, broker_id, status, error_summary, checked_by, checked_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(crypto.randomUUID(), brokerId, status, errorSummary, adminId, now);

    this.db
      .prepare('UPDATE brokers SET connection_status = ?, updated_at = ? WHERE id = ?')
      .run(status, now, brokerId);

    this.logActivity(brokerId, 'CONNECTION_TEST', 'info', adminId, errorSummary);
    return this.getConnectionStatus(brokerId);
  }

  getLogs(brokerId: string) {
    return this.db
      .prepare('SELECT * FROM broker_activity_logs WHERE broker_id = ? ORDER BY created_at DESC LIMIT 100')
      .all(brokerId);
  }
}
