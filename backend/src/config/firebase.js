import admin from 'firebase-admin';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { env } from './env.js';
import { resolveSafePath } from '../utils/safePath.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKEND_ROOT = path.resolve(__dirname, '../..');

let firebaseApp = null;
let firestoreDb = null;
let firebaseAuth = null;
let firebaseStorage = null;
let firebaseInitError = null;

export function initializeFirebase() {
  if (firebaseApp) {
    return {
      isConfigured: true,
      db: firestoreDb,
      auth: firebaseAuth,
      storage: firebaseStorage,
      error: null,
    };
  }

  if (!env.hasFirebaseCreds) {
    return {
      isConfigured: false,
      db: null,
      auth: null,
      storage: null,
      error: 'Firebase credentials not provided; operating in Demo Mode.',
    };
  }

  try {
    let credential;
    if (env.firebase.serviceAccountPath) {
      const resolvedPath = resolveSafePath(BACKEND_ROOT, env.firebase.serviceAccountPath, {
        allowedExtensions: ['.json'],
        allowAbsoluteWithinBase: true,
        mustExist: true,
      });
      const raw = fs.readFileSync(resolvedPath, 'utf-8');
      const parsed = JSON.parse(raw);
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        typeof parsed.client_email !== 'string' ||
        typeof parsed.private_key !== 'string'
      ) {
        throw new Error('Invalid Firebase service account JSON structure.');
      }
      credential = admin.credential.cert(parsed);
    } else {
      credential = admin.credential.cert({
        projectId: env.firebase.projectId,
        clientEmail: env.firebase.clientEmail,
        privateKey: env.firebase.privateKey,
      });
    }

    firebaseApp = admin.initializeApp({
      credential,
      storageBucket: env.firebase.storageBucket || undefined,
    });

    firestoreDb = admin.firestore();
    firebaseAuth = admin.auth();
    firebaseStorage = env.firebase.storageBucket ? admin.storage() : null;

    return {
      isConfigured: true,
      db: firestoreDb,
      auth: firebaseAuth,
      storage: firebaseStorage,
      error: null,
    };
  } catch (err) {
    firebaseInitError = err.message;
    console.error('[Firebase] Initialization failed, falling back safely:', err.message);
    return {
      isConfigured: false,
      db: null,
      auth: null,
      storage: null,
      error: firebaseInitError,
    };
  }
}

export function getFirebaseServices() {
  if (!firebaseApp && env.hasFirebaseCreds) {
    return initializeFirebase();
  }
  return {
    isConfigured: Boolean(firebaseApp),
    db: firestoreDb,
    auth: firebaseAuth,
    storage: firebaseStorage,
    error: firebaseInitError,
  };
}
