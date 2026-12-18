import { Router, type Request, type Response } from 'express';
import { AdminService, type SafeAdminAccount } from '../services/adminService.js';
import type { BrokerIntegrationService } from '../integrations/brokerIntegrationService.js';
import type { BrokerAuthMethod, BrokerEnvironment } from '../integrations/brokerAdapter.js';
import { BrokerIntegrationError } from '../integrations/brokerAdapter.js';

interface AdminReq extends Request {
  admin?: SafeAdminAccount;
}

function extractBearer(req: Request): string | null {
  const auth = req.header('authorization');
  if (!auth || !auth.toLowerCase().startsWith('bearer ')) return null;
  return auth.slice(7).trim();
}

function parseEnv(raw: unknown): BrokerEnvironment {
  return raw === 'production' ? 'production' : 'sandbox';
}

export function createAdminBrokerIntegrationRouter(
  adminService: AdminService,
  integrationService: BrokerIntegrationService
): Router {
  const router = Router();

  router.use((req: AdminReq, res: Response, next) => {
    const token = extractBearer(req);
    if (!token) {
      res.status(401).json({ error: 'Administrator authentication required.' });
      return;
    }
    const admin = adminService.authenticateToken(token);
    if (!admin) {
      res.status(401).json({ error: 'Invalid or expired administrator session.' });
      return;
    }
    if (!['Super Admin', 'Admin'].includes(admin.role)) {
      res.status(403).json({ error: 'Broker integration permissions required.' });
      return;
    }
    req.admin = admin;
    next();
  });

  router.get('/logs', (req: AdminReq, res: Response) => {
    const limit = Number(req.query.limit ?? 100);
    const brokerId = typeof req.query.broker_id === 'string' ? req.query.broker_id : undefined;
    res.json(integrationService.listLogs(Number.isFinite(limit) ? limit : 100, brokerId));
  });

  router.get('/metrics', (_req: AdminReq, res: Response) => {
    res.json(integrationService.getMetrics());
  });

  router.get('/:broker_id/status', (req: AdminReq, res: Response) => {
    const status = integrationService.getStatus(String(req.params.broker_id));
    if (!status) {
      res.status(404).json({ error: 'Broker not found.' });
      return;
    }
    res.json(status);
  });

  router.get('/:broker_id/capabilities', (req: AdminReq, res: Response) => {
    const caps = integrationService.getCapabilities(String(req.params.broker_id));
    if (!caps) {
      res.status(404).json({ error: 'Broker not found.' });
      return;
    }
    res.json(caps);
  });

  router.get('/:broker_id/credentials', (req: AdminReq, res: Response) => {
    const meta = integrationService.getCredentialMetadata(String(req.params.broker_id));
    if (!meta) {
      res.status(404).json({ error: 'Broker not found.' });
      return;
    }
    res.json(meta);
  });

  router.put('/:broker_id/credentials', (req: AdminReq, res: Response) => {
    const env = parseEnv(req.body?.environment);
    const allowedMethods: BrokerAuthMethod[] = [
      'api_key',
      'oauth2',
      'signed_request',
      'session',
      'other',
    ];
    const authMethod = allowedMethods.includes(req.body?.auth_method)
      ? (req.body.auth_method as BrokerAuthMethod)
      : 'api_key';

    try {
      const saved = integrationService.saveCredentials(
        String(req.params.broker_id),
        {
          environment: env,
          auth_method: authMethod,
          key_label: typeof req.body?.key_label === 'string' ? req.body.key_label : undefined,
          api_key: typeof req.body?.api_key === 'string' ? req.body.api_key : undefined,
          api_secret: typeof req.body?.api_secret === 'string' ? req.body.api_secret : undefined,
          access_token: typeof req.body?.access_token === 'string' ? req.body.access_token : undefined,
          refresh_token: typeof req.body?.refresh_token === 'string' ? req.body.refresh_token : undefined,
          session_token: typeof req.body?.session_token === 'string' ? req.body.session_token : undefined,
          base_url: typeof req.body?.base_url === 'string' ? req.body.base_url : undefined,
          expires_at: typeof req.body?.expires_at === 'string' ? req.body.expires_at : undefined,
        },
        req.admin!.id
      );
      if (!saved) {
        res.status(404).json({ error: 'Broker not found.' });
        return;
      }
      res.json(saved);
    } catch (err) {
      const status = err instanceof BrokerIntegrationError ? err.statusCode : 400;
      res.status(status).json({ error: err instanceof Error ? err.message : 'Credential update failed.' });
    }
  });

  router.post('/:broker_id/connect', async (req: AdminReq, res: Response) => {
    const result = await integrationService.connect(
      String(req.params.broker_id),
      parseEnv(req.body?.environment),
      req.admin!.id
    );
    const status =
      result.status === 'ok'
        ? 200
        : result.error_code === 'BROKER_NOT_FOUND'
          ? 404
          : result.error_code === 'ADAPTER_NOT_CONFIGURED' || result.error_code === 'CREDENTIALS_MISSING'
            ? 503
            : 502;
    res.status(status).json(result);
  });

  router.post('/:broker_id/disconnect', async (req: AdminReq, res: Response) => {
    const result = await integrationService.disconnect(
      String(req.params.broker_id),
      parseEnv(req.body?.environment),
      req.admin!.id
    );
    res.status(result.error_code === 'BROKER_NOT_FOUND' ? 404 : 200).json(result);
  });

  router.post('/:broker_id/health-check', async (req: AdminReq, res: Response) => {
    const result = await integrationService.healthCheck(
      String(req.params.broker_id),
      parseEnv(req.body?.environment ?? req.query.environment)
    );
    const status =
      result.status === 'ok'
        ? 200
        : result.error_code === 'BROKER_NOT_FOUND'
          ? 404
          : 503;
    res.status(status).json(result);
  });

  return router;
}

export function createBrokerIntegrationConsumerRouter(
  adminService: AdminService,
  integrationService: BrokerIntegrationService
): Router {
  const router = Router();

  function resolveCallerId(req: Request): string | null {
    const token = extractBearer(req);
    if (token) {
      const admin = adminService.authenticateToken(token);
      if (admin) return `admin:${admin.id}`;
    }
    const userId = req.header('x-user-id')?.trim();
    if (userId) return userId;
    return null;
  }

  router.get('/:broker_id/assets', async (req: Request, res: Response) => {
    const { httpStatus, body } = await integrationService.getAssets(String(req.params.broker_id));
    res.status(httpStatus).json(body);
  });

  router.get('/:broker_id/market-data', async (req: Request, res: Response) => {
    const symbol = typeof req.query.symbol === 'string' ? req.query.symbol.trim() : '';
    if (!symbol) {
      res.status(400).json({ error: 'Query parameter "symbol" is required.' });
      return;
    }
    const { httpStatus, body } = await integrationService.getMarketData(
      String(req.params.broker_id),
      symbol
    );
    res.status(httpStatus).json(body);
  });

  router.get('/:broker_id/account', async (req: Request, res: Response) => {
    const callerId = resolveCallerId(req);
    if (!callerId) {
      res.status(401).json({ error: 'Authentication required to inspect external broker account info.' });
      return;
    }
    const { httpStatus, body } = await integrationService.getAccountInfo(
      String(req.params.broker_id),
      callerId
    );
    res.status(httpStatus).json(body);
  });

  // Intentionally NO order-submission endpoint exposed until broker & terminal contracts are approved.
  return router;
}
