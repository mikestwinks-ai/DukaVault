import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { requireAuth, type AuthRequest } from './server/middleware/auth.ts';
import {
  getCloudStateForUser,
  getOrCreateUser,
  pushCloudChangesForUser,
  type CloudSyncPayload,
} from './server/db/repository.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const isProd = process.env.NODE_ENV === 'production';

  app.use(express.json({ limit: '10mb' }));

  // Allow native Capacitor Android/iOS shells to call the sync API
  const allowedNativeOrigins = new Set([
    'capacitor://localhost',
    'ionic://localhost',
    'https://localhost',
    'http://localhost',
  ]);
  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    if (origin && allowedNativeOrigins.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    }
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/sync/bootstrap', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email ?? '';
      const displayName = req.user!.name ?? null;
      const user = await getOrCreateUser(uid, email, displayName);
      const data = await getCloudStateForUser(user.id);
      res.json({
        user: {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
        },
        data,
      });
    } catch (error: unknown) {
      console.error('Bootstrap sync route failed:', error);
      const message =
        error instanceof Error ? error.message : 'Failed to load cloud data.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/sync/push', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email ?? '';
      const displayName = req.user!.name ?? null;
      const user = await getOrCreateUser(uid, email, displayName);
      const payload = (req.body ?? {}) as CloudSyncPayload;
      const data = await pushCloudChangesForUser(user.id, payload);
      res.json({
        ok: true,
        data,
      });
    } catch (error: unknown) {
      console.error('Push sync route failed:', error);
      const message =
        error instanceof Error ? error.message : 'Failed to sync offline changes.';
      res.status(500).json({ error: message });
    }
  });

  if (!isProd) {
    const disableHmr = process.env.DISABLE_HMR === 'true' || !process.env.DISABLE_HMR;
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: disableHmr ? false : true,
        ws: disableHmr ? false : undefined,
      },
      appType: 'spa',
    });

    if (disableHmr) {
      app.get('/@vite/client', async (_req, res, next) => {
        try {
          const transformed = await vite.transformRequest('/@vite/client');
          if (!transformed) {
            next();
            return;
          }
          const code = transformed.code.replace(
            'transport.connect(createHMRHandler(handleMessage));',
            'void 0;'
          );
          res.type('application/javascript').send(code);
        } catch (err) {
          next(err);
        }
      });
    }

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`DukaVault server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start DukaVault server:', err);
  process.exit(1);
});
