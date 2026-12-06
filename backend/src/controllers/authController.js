import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { env } from '../config/env.js';
import {
  findUserByEmail,
  findUserById,
  createUserRecord,
  updateUserName,
  getSystemMode,
} from '../services/dataStore.js';
import { sanitizeText } from '../utils/validators.js';

function signDemoToken(user) {
  return jwt.sign(
    { uid: user.uid, role: user.role, email: user.email },
    env.demoJwtSecret,
    { expiresIn: '24h' }
  );
}

function publicUser(user) {
  return {
    uid: user.uid,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export async function register(req, res) {
  const mode = getSystemMode();
  if (!mode.isDemoMode) {
    return res.status(400).json({
      error: 'Firebase Auth is active. Register via Firebase Client SDK and sync at /api/auth/session.',
    });
  }

  const name = sanitizeText(req.body.name, 80);
  const email = sanitizeText(req.body.email, 120).toLowerCase();
  const password = String(req.body.password || '');

  if (name.length < 2) {
    return res.status(400).json({ error: 'Name must be at least 2 characters.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  const existing = await findUserByEmail(email);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  // Public registration always creates a standard citizen account
  const newUser = {
    uid: `user-${crypto.randomUUID().slice(0, 8)}`,
    name,
    email,
    passwordHash: await bcrypt.hash(password, 8),
    role: 'citizen',
    createdAt: new Date().toISOString(),
  };

  await createUserRecord(newUser);
  const token = signDemoToken(newUser);
  return res.status(201).json({
    token,
    user: publicUser(newUser),
    systemMode: mode,
  });
}

export async function login(req, res) {
  const mode = getSystemMode();
  if (!mode.isDemoMode) {
    return res.status(400).json({
      error: 'Firebase Auth is active. Sign in via Firebase Client SDK and sync at /api/auth/session.',
    });
  }

  const email = sanitizeText(req.body.email, 120).toLowerCase();
  const password = String(req.body.password || '');

  const user = await findUserByEmail(email);
  if (!user || !user.passwordHash) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const token = signDemoToken(user);
  return res.json({
    token,
    user: publicUser(user),
    systemMode: mode,
  });
}

export async function syncFirebaseSession(req, res) {
  let user = await findUserById(req.user.uid);
  const requestedName = sanitizeText(req.body?.name || '', 80);
  if (user && requestedName.length >= 2 && user.name !== requestedName) {
    user = (await updateUserName(req.user.uid, requestedName)) || user;
  }
  return res.json({
    user: user ? publicUser(user) : req.user,
    systemMode: getSystemMode(),
  });
}

export async function getMe(req, res) {
  return res.json({
    user: req.user,
    systemMode: getSystemMode(),
  });
}

export function getPublicSystemStatus(req, res) {
  return res.json({
    status: 'ok',
    service: 'CivicProof AI API',
    ...getSystemMode(),
    timestamp: new Date().toISOString(),
  });
}
