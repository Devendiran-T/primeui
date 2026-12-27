import express, { type Express } from 'express';
import cors from 'cors';
import type { DatabaseSync } from 'node:sqlite';
import { createDatabase } from './db/connection.js';
import { runMigrations } from './db/migrations.js';
import { seedMarketDatabase } from './db/seed.js';
import { seedSupportFaqs } from './db/seedSupport.js';
import { ProviderManager } from './services/providerManager.js';
import { MarketService } from './services/marketService.js';
import { CandleService } from './services/candleService.js';
import { DrawingService } from './services/drawingService.js';
import { SupportService } from './services/supportService.js';
import { ProfileService } from './services/profileService.js';
import { AuthService } from './services/authService.js';
import { NotificationService } from './services/notificationService.js';
import { SecurityService } from './services/securityService.js';
import { AdminService } from './services/adminService.js';
import { FinanceService } from './services/financeService.js';
import { ReconciliationService } from './services/reconciliationService.js';
import { BrokerService } from './services/brokerService.js';
import { BrokerAdapterRegistry } from './integrations/adapterRegistry.js';
import { BrokerIntegrationService, type IntegrationOptions } from './integrations/brokerIntegrationService.js';
import { ReviewService } from './services/reviewService.js';
import { AssistantService } from './services/assistantService.js';
import { createMarketRouter } from './routes/marketRoutes.js';
import { createAdminReviewRouter, createReviewRouter } from './routes/reviewRoutes.js';
import { createAdminSupportRouter, createSupportRouter } from './routes/supportRoutes.js';
import { createProfileRouter } from './routes/profileRoutes.js';
import { createAccountRouter } from './routes/accountRoutes.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createAssistantRouter } from './routes/assistantRoutes.js';
import { createEducationRouter } from './routes/educationRoutes.js';
import { createSecurityRouter } from './routes/securityRoutes.js';
import { createAdminRouter } from './routes/adminRoutes.js';
import { createFinanceRouter } from './routes/financeRoutes.js';
import { createReconciliationRouter } from './routes/reconciliationRoutes.js';
import { createBrokerRouter, createPublicBrokerRouter } from './routes/brokerRoutes.js';
import {
  createAdminBrokerIntegrationRouter,
  createBrokerIntegrationConsumerRouter,
} from './routes/brokerIntegrationRoutes.js';
import {
  createAdminAnnouncementRouter,
  createAdminNotificationRouter,
  createAdminTemplateRouter,
  createAnnouncementRouter,
  createNotificationRouter,
} from './routes/notificationRoutes.js';
import type { MarketProviderRecord } from './types/market.js';

export interface AppContext {
  app: Express;
  db: DatabaseSync;
  providerManager: ProviderManager;
  marketService: MarketService;
  candleService: CandleService;
  drawingService: DrawingService;
  supportService: SupportService;
  profileService: ProfileService;
  authService: AuthService;
  notificationService: NotificationService;
  securityService: SecurityService;
  adminService: AdminService;
  financeService: FinanceService;
  reconciliationService: ReconciliationService;
  brokerService: BrokerService;
  adapterRegistry: BrokerAdapterRegistry;
  brokerIntegrationService: BrokerIntegrationService;
  reviewService: ReviewService;
  assistantService: AssistantService;
}

export function createMarketApp(options?: {
  dbPath?: string;
  onProviderStatusChange?: (providers: MarketProviderRecord[]) => void;
  brokerIntegrationOptions?: IntegrationOptions;
}): AppContext {
  const db = createDatabase(options?.dbPath);
  runMigrations(db);
  seedMarketDatabase(db);
  seedSupportFaqs(db);

  const providerManager = new ProviderManager(db, options?.onProviderStatusChange);
  const marketService = new MarketService(db, providerManager);
  const candleService = new CandleService(providerManager);
  const drawingService = new DrawingService(db);
  const supportService = new SupportService(db);
  const profileService = new ProfileService(db);
  const notificationService = new NotificationService(db);
  const authService = new AuthService(db, profileService, notificationService);
  const securityService = new SecurityService(db, profileService, notificationService);
  const adminService = new AdminService(db, notificationService);
  const financeService = new FinanceService(db, adminService, notificationService);
  const reconciliationService = new ReconciliationService(db, adminService);
  const brokerService = new BrokerService(db, adminService);
  const adapterRegistry = new BrokerAdapterRegistry();
  const brokerIntegrationService = new BrokerIntegrationService(
    db,
    adminService,
    adapterRegistry,
    options?.brokerIntegrationOptions
  );
  const reviewService = new ReviewService(db);
  const assistantService = new AssistantService(db);

  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '8mb' }));

  app.get('/api/v1/health', (_req, res) => {
    res.json({ ok: true, service: 'prime-evolves-markets', timestamp: new Date().toISOString() });
  });

  app.use('/api/v1/markets', createMarketRouter(marketService, candleService, drawingService));
  app.use('/api/v1/reviews', createReviewRouter(reviewService, authService));
  app.use('/api/v1/admin/reviews', createAdminReviewRouter(adminService, reviewService));
  app.use('/api/v1/support', createSupportRouter(supportService));
  app.use('/api/v1/admin/support', createAdminSupportRouter(supportService));
  app.use('/api/v1/auth', createAuthRouter(authService));
  app.use('/api/v1/profile', createProfileRouter(profileService, authService));
  app.use(
    '/api/v1/account',
    createAccountRouter(db, profileService, notificationService, authService)
  );
  app.use('/api/v1/assistant', createAssistantRouter(assistantService));
  app.use('/api/v1/education', createEducationRouter());
  app.use('/api/v1/brokers', createPublicBrokerRouter(brokerService));
  app.use('/api/v1/notifications', createNotificationRouter(notificationService));
  app.use('/api/v1/announcements', createAnnouncementRouter(notificationService));
  app.use('/api/v1/admin/announcements', createAdminAnnouncementRouter(notificationService));
  app.use('/api/v1/admin/notifications', createAdminNotificationRouter(notificationService));
  app.use('/api/v1/admin/notification-templates', createAdminTemplateRouter(notificationService));
  app.use('/api/v1/security', createSecurityRouter(securityService));
  app.use('/api/v1/admin/finance', createReconciliationRouter(adminService, reconciliationService));
  app.use('/api/v1/admin/finance', createFinanceRouter(adminService, financeService));
  app.use('/api/v1/admin/brokers', createBrokerRouter(adminService, brokerService));
  app.use(
    '/api/v1/admin/broker-integrations',
    createAdminBrokerIntegrationRouter(adminService, brokerIntegrationService)
  );
  app.use(
    '/api/v1/broker-integrations',
    createBrokerIntegrationConsumerRouter(adminService, brokerIntegrationService)
  );
  app.use('/api/v1/admin', createAdminRouter(adminService));

  return { app, db, providerManager, marketService, candleService, drawingService, supportService, profileService, authService, notificationService, securityService, adminService, financeService, reconciliationService, brokerService, adapterRegistry, brokerIntegrationService, reviewService, assistantService };
}
