import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import { fileURLToPath } from 'url';

import { env } from './config/env.js';
import { initializeFirebase } from './config/firebase.js';
import { ensureDemoImages } from './data/demoAssets.js';
import { getSystemMode } from './services/dataStore.js';
import { apiRateLimiter } from './middleware/rateLimiter.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

import authRoutes from './routes/authRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import resolutionRoutes from './routes/resolutionRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

initializeFirebase();
ensureDemoImages();

const app = express();
app.set('trust proxy', 1);

const isProd = env.nodeEnv === 'production';

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);
      if (origin === env.frontendUrl) return cb(null, true);
      if (!isProd && origin.startsWith('http://localhost:')) return cb(null, true);
      return cb(new Error('CORS origin not allowed'));
    },
    credentials: true,
  })
);
app.use(morgan('dev'));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use('/api', apiRateLimiter);

// Static assets for demo SVG evidence & local demo uploads
app.use('/demo-images', express.static(path.resolve(__dirname, '../public/demo-images')));
app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    service: 'CivicProof AI Backend',
    ...getSystemMode(),
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/resolutions', resolutionRoutes);
app.use('/api/analytics', analyticsRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

if (env.nodeEnv !== 'test') {
  app.listen(env.port, () => {
    const mode = getSystemMode();
    console.log(`\n[CivicProof AI API] Listening on http://localhost:${env.port}`);
    console.log(`[CivicProof AI API] Database Mode: ${mode.databaseMode.toUpperCase()} | AI Mode: ${mode.aiMode.toUpperCase()}\n`);
  });
}

export default app;
