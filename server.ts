import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { createServer as createViteServer } from 'vite';
import { initDatabase, db } from './server/database/db.ts';
import authRoutes from './server/routes/auth.ts';
import studentRoutes from './server/routes/student.ts';
import careerRoutes from './server/routes/careers.ts';
import assessmentRoutes from './server/routes/assessments.ts';
import aiRoutes from './server/routes/ai.ts';
import roadmapRoutes from './server/routes/roadmaps.ts';
import projectRoutes from './server/routes/projects.ts';
import portfolioRoutes from './server/routes/portfolio.ts';
import dashboardRoutes from './server/routes/dashboard.ts';

async function startServer() {
  initDatabase();

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    try {
      const row = db.prepare('SELECT COUNT(*) as careersCount FROM careers').get() as { careersCount: number };
      res.json({
        status: 'ok',
        service: 'devora-api',
        database: 'connected',
        careersSeeded: row.careersCount,
        aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
      });
    } catch (err) {
      res.status(500).json({
        status: 'error',
        error: err instanceof Error ? err.message : 'Database check failed',
      });
    }
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/student', studentRoutes);
  app.use('/api/careers', careerRoutes);
  app.use('/api/assessments', assessmentRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/roadmaps', roadmapRoutes);
  app.use('/api', projectRoutes);
  app.use('/api/portfolio', portfolioRoutes);
  app.use('/api', dashboardRoutes);

  // Unknown API routes return JSON 404 instead of SPA index.html
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (isProd) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);

    app.get('*', async (req, res, next) => {
      try {
        const htmlPath = path.resolve(process.cwd(), 'index.html');
        let html = fs.readFileSync(htmlPath, 'utf-8');
        html = await vite.transformIndexHtml(req.originalUrl, html);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (e) {
        next(e);
      }
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DEVORA server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start DEVORA server:', err);
  process.exit(1);
});
