import { Router, type Request, type Response } from 'express';
import { AdminService, type SafeAdminAccount } from '../services/adminService.js';
import { BrokerService } from '../services/brokerService.js';

interface AdminReq extends Request {
  admin?: SafeAdminAccount;
}

function extractBearer(req: Request): string | null {
  const auth = req.header('authorization');
  if (!auth || !auth.toLowerCase().startsWith('bearer ')) return null;
  return auth.slice(7).trim();
}

export function createBrokerRouter(
  adminService: AdminService,
  brokerService: BrokerService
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
      res.status(403).json({ error: 'Broker management permissions required.' });
      return;
    }
    req.admin = admin;
    next();
  });

  router.get('/', (_req: AdminReq, res: Response) => {
    res.json(brokerService.listBrokers());
  });

  router.post('/', (req: AdminReq, res: Response) => {
    const { code, display_name } = req.body ?? {};
    if (typeof code !== 'string' || code.trim().length < 2 || typeof display_name !== 'string' || display_name.trim().length < 2) {
      res.status(400).json({ error: 'Broker code and display_name are required.' });
      return;
    }
    try {
      const broker = brokerService.createBroker(req.body, req.admin!.id);
      res.status(201).json({ broker });
    } catch (err) {
      const status = (err as Error & { statusCode?: number }).statusCode ?? 400;
      res.status(status).json({ error: err instanceof Error ? err.message : 'Create failed.' });
    }
  });

  router.get('/:broker_id', (req: AdminReq, res: Response) => {
    const broker = brokerService.getBroker(String(req.params.broker_id));
    if (!broker) {
      res.status(404).json({ error: 'Broker not found.' });
      return;
    }
    res.json({ broker });
  });

  router.patch('/:broker_id', (req: AdminReq, res: Response) => {
    const broker = brokerService.updateBroker(
      String(req.params.broker_id),
      req.body ?? {},
      req.admin!.id
    );
    if (!broker) {
      res.status(404).json({ error: 'Broker not found.' });
      return;
    }
    res.json({ broker });
  });

  router.post('/:broker_id/enable', (req: AdminReq, res: Response) => {
    const broker = brokerService.setBrokerStatus(String(req.params.broker_id), 'Active', req.admin!.id);
    if (!broker) {
      res.status(404).json({ error: 'Broker not found.' });
      return;
    }
    res.json({ broker });
  });

  router.post('/:broker_id/disable', (req: AdminReq, res: Response) => {
    const broker = brokerService.setBrokerStatus(String(req.params.broker_id), 'Disabled', req.admin!.id);
    if (!broker) {
      res.status(404).json({ error: 'Broker not found.' });
      return;
    }
    res.json({ broker });
  });

  router.post('/:broker_id/archive', (req: AdminReq, res: Response) => {
    const broker = brokerService.setBrokerStatus(String(req.params.broker_id), 'Archived', req.admin!.id);
    if (!broker) {
      res.status(404).json({ error: 'Broker not found.' });
      return;
    }
    res.json({ broker });
  });

  router.get('/:broker_id/markets', (req: AdminReq, res: Response) => {
    res.json({ markets: brokerService.getMarkets(String(req.params.broker_id)) });
  });

  router.put('/:broker_id/markets', (req: AdminReq, res: Response) => {
    const markets = req.body?.markets;
    if (!Array.isArray(markets)) {
      res.status(400).json({ error: 'markets array is required.' });
      return;
    }
    const updated = brokerService.setMarkets(String(req.params.broker_id), markets, req.admin!.id);
    if (!updated) {
      res.status(404).json({ error: 'Broker not found.' });
      return;
    }
    res.json({ markets: updated });
  });

  router.get('/:broker_id/capabilities', (req: AdminReq, res: Response) => {
    res.json({ capabilities: brokerService.getCapabilities(String(req.params.broker_id)) });
  });

  router.put('/:broker_id/capabilities', (req: AdminReq, res: Response) => {
    const capabilities = req.body?.capabilities;
    if (!Array.isArray(capabilities)) {
      res.status(400).json({ error: 'capabilities array is required.' });
      return;
    }
    const updated = brokerService.setCapabilities(
      String(req.params.broker_id),
      capabilities,
      req.admin!.id
    );
    if (!updated) {
      res.status(404).json({ error: 'Broker not found.' });
      return;
    }
    res.json({ capabilities: updated });
  });

  router.get('/:broker_id/connection-status', (req: AdminReq, res: Response) => {
    const status = brokerService.getConnectionStatus(String(req.params.broker_id));
    if (!status) {
      res.status(404).json({ error: 'Broker not found.' });
      return;
    }
    res.json(status);
  });

  router.post('/:broker_id/connection-test', (req: AdminReq, res: Response) => {
    const status = brokerService.runConnectionTest(String(req.params.broker_id), req.admin!.id);
    if (!status) {
      res.status(404).json({ error: 'Broker not found.' });
      return;
    }
    res.json(status);
  });

  router.get('/:broker_id/logs', (req: AdminReq, res: Response) => {
    res.json({ logs: brokerService.getLogs(String(req.params.broker_id)) });
  });

  return router;
}

/**
 * Public read-only broker listing (`/api/v1/brokers`) exposing only enabled
 * brokers and non-sensitive metadata for the landing/markets page.
 */
export function createPublicBrokerRouter(brokerService: BrokerService): Router {
  const router = Router();

  router.get('/', (_req: Request, res: Response) => {
    const { brokers: allBrokers } = brokerService.listBrokers();
    const brokers = allBrokers
      .filter((b) => b.status === 'Active')
      .map((b) => ({
        id: String(b.id),
        code: String(b.code),
        display_name: String(b.display_name),
        supported_markets: String(b.supported_markets ?? ''),
        status: String(b.status),
      }));
    res.json({ brokers });
  });

  return router;
}
