import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { initDatabase } from './server/db/database.js';
import { seedDatabaseIfEmpty } from './server/db/seed.js';
import { bootstrapPythonModelsIfNeeded } from './server/ml/service.js';
import adminRouter from './server/routes/admin.js';
import assessmentsRouter from './server/routes/assessments.js';
import authRouter from './server/routes/auth.js';
import jobsRouter from './server/routes/jobs.js';
import mlRouter from './server/routes/ml.js';
import profileRouter from './server/routes/profile.js';
import projectsRouter from './server/routes/projects.js';
import resumeRouter from './server/routes/resume.js';
import roadmapRouter from './server/routes/roadmap.js';

async function startServer() {
  initDatabase();
  seedDatabaseIfEmpty();

  const app = express();
  app.set('trust proxy', 1);
  const PORT = 3000;

  app.use(express.json({ limit: '2mb' }));

  // Basic security headers (preserving AI Studio iframe compatibility — no X-Frame-Options)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'CareerTwin AI API' });
  });

  // Modular REST API routes
  app.use('/api/auth', authRouter);
  app.use('/api', profileRouter);
  app.use('/api/resume', resumeRouter);
  app.use('/api/ml', mlRouter);
  app.use('/api', jobsRouter);
  app.use('/api/assessments', assessmentsRouter);
  app.use('/api/projects', projectsRouter);
  app.use('/api/roadmap', roadmapRouter);
  app.use('/api/admin', adminRouter);

  // API 404 handler
  app.use('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  // Global error handler
  app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('[CareerTwin Server Error]', err?.message || err);
    res.status(500).json({ error: 'An unexpected server error occurred.' });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[CareerTwin AI] Full-stack server running on http://0.0.0.0:${PORT}`);
    void bootstrapPythonModelsIfNeeded().catch((err) => {
      console.warn('[CareerTwin AI] Python ML bootstrap warning:', err?.message || err);
    });
  });
}

startServer().catch((err) => {
  console.error('Failed to start CareerTwin AI server:', err);
  process.exit(1);
});
