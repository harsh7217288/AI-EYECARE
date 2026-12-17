import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import authRouter, { requireRole } from './server/auth/authRoute.ts';
import clinicsRouter from './server/routes/clinicsRoute.ts';
import environmentRouter from './server/routes/environmentRoute.ts';
import eyeScreeningRouter from './server/routes/eyeScreeningRoute.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'eyecare-ai' });
  });

  app.use('/api/auth', authRouter);
  // These routes spend paid API quota, so they need a signed-in account.
  app.use(['/api/eye-screening', '/api/clinics', '/api/environment'], requireRole());

  app.use('/api', eyeScreeningRouter);
  app.use('/api', clinicsRouter);
  app.use('/api', environmentRouter);

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EyeCare AI server ready: open http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup error:', err instanceof Error ? err.message : 'unknown');
  process.exit(1);
});
