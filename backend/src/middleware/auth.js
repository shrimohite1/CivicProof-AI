import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { getFirebaseServices } from '../config/firebase.js';
import { findUserById, createUserRecord } from '../services/dataStore.js';

export async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : null;

    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please log in.' });
    }

    const fb = getFirebaseServices();
    if (fb.isConfigured && !env.demoMode && fb.auth) {
      try {
        const decoded = await fb.auth.verifyIdToken(token);
        let profile = await findUserById(decoded.uid);
        if (!profile) {
          profile = {
            uid: decoded.uid,
            name: decoded.name || decoded.email?.split('@')[0] || 'Citizen User',
            email: decoded.email || '',
            role: 'citizen',
            createdAt: new Date().toISOString(),
          };
          await createUserRecord(profile);
        }
        req.user = {
          uid: profile.uid,
          email: profile.email,
          name: profile.name,
          role: profile.role,
        };
        return next();
      } catch {
        // Fall through to demo JWT check only if in demo mode
        return res.status(401).json({ error: 'Invalid or expired Firebase ID token.' });
      }
    }

    const payload = jwt.verify(token, env.demoJwtSecret);
    const user = await findUserById(payload.uid);
    if (!user) {
      return res.status(401).json({ error: 'Session user not found.' });
    }
    req.user = {
      uid: user.uid,
      email: user.email,
      name: user.name,
      role: user.role,
    };
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Access denied. Required role: ${roles.join(' or ')}.`,
      });
    }
    return next();
  };
}
