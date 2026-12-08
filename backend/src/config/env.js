import dotenv from 'dotenv';
import crypto from 'crypto';

dotenv.config();

const ephemeralSecret = crypto.randomBytes(32).toString('hex');

const hasFirebaseCreds = Boolean(
  process.env.FIREBASE_SERVICE_ACCOUNT_PATH ||
    (process.env.FIREBASE_PROJECT_ID &&
      process.env.FIREBASE_CLIENT_EMAIL &&
      process.env.FIREBASE_PRIVATE_KEY)
);

const isDemoMode =
  process.env.DEMO_MODE === 'true' ||
  (!hasFirebaseCreds && process.env.DEMO_MODE !== 'false');

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  demoMode: isDemoMode,
  demoJwtSecret: process.env.DEMO_JWT_SECRET || ephemeralSecret,
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: /^[a-zA-Z0-9._-]{1,64}$/.test(process.env.GEMINI_MODEL || '')
    ? process.env.GEMINI_MODEL
    : 'gemini-2.5-flash',
  firebase: {
    projectId: process.env.FIREBASE_PROJECT_ID || '',
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL || '',
    privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET || '',
    serviceAccountPath: process.env.FIREBASE_SERVICE_ACCOUNT_PATH || '',
  },
  hasFirebaseCreds,
  hasGeminiKey: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 10),
};
