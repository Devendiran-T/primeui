import { createDatabase } from '../db/connection.js';
import { runMigrations } from '../db/migrations.js';
import { AdminService } from '../services/adminService.js';

const email = process.env.ADMIN_EMAIL || process.argv[2];
const password = process.env.ADMIN_PASSWORD || process.argv[3];

if (!email || !password) {
  console.error('Usage: ADMIN_EMAIL=... ADMIN_PASSWORD=... npx tsx server/scripts/provisionAdmin.ts');
  process.exit(1);
}

const db = createDatabase();
runMigrations(db);
const adminService = new AdminService(db);

try {
  const admin = adminService.provisionInitialSuperAdmin(email, password);
  console.log(`[PRIME EVOLVES] Initial Super Admin provisioned: ${admin.email} (id=${admin.id})`);
} catch (err) {
  console.error('[PRIME EVOLVES] Provisioning failed:', err instanceof Error ? err.message : err);
  process.exit(1);
} finally {
  db.close();
}
