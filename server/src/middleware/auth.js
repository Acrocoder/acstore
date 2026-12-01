import jwt from 'jsonwebtoken';
import pool from '../db.js';

function getToken(req) {
  const authorization = req.get('authorization') || '';
  return authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
}

function verifyToken(req, res, expectedType) {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    res.status(503).json({ error: 'Authentication is not configured. Set a private JWT_SECRET on the server.' });
    return null;
  }

  try {
    const payload = jwt.verify(getToken(req), process.env.JWT_SECRET);
    if (payload.type !== expectedType || !Number.isInteger(Number(payload.sub))) {
      res.status(401).json({ error: 'Sign in to continue.' });
      return null;
    }
    return payload;
  } catch {
    res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
    return null;
  }
}

export async function requireCustomer(req, res, next) {
  const payload = verifyToken(req, res, 'customer');
  if (!payload) return;

  try {
    const [rows] = await pool.execute(
      'SELECT id, name, email FROM customers WHERE id = ?',
      [Number(payload.sub)],
    );
    if (!rows.length) return res.status(401).json({ error: 'Customer account not found.' });
    req.account = rows[0];
    next();
  } catch (error) {
    console.error('Unable to verify customer session:', error.message);
    res.status(503).json({ error: 'Account service is unavailable.' });
  }
}

export async function requireAdmin(req, res, next) {
  const payload = verifyToken(req, res, 'admin');
  if (!payload) return;

  try {
    const [rows] = await pool.execute(
      'SELECT id, name, email, role FROM admin_users WHERE id = ? AND active = 1',
      [Number(payload.sub)],
    );
    if (!rows.length) return res.status(401).json({ error: 'Admin account is unavailable.' });
    req.account = rows[0];
    next();
  } catch (error) {
    console.error('Unable to verify admin session:', error.message);
    res.status(503).json({ error: 'Admin service is unavailable.' });
  }
}

export function requireRoles(...roles) {
  return async (req, res, next) => {
    await requireAdmin(req, res, () => {
      if (req.account.role !== 'owner' && !roles.includes(req.account.role)) {
        return res.status(403).json({ error: 'Your admin role does not allow this action.' });
      }
      next();
    });
  };
}

export function createToken(account, type) {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters.');
  }

  return jwt.sign(
    { sub: String(account.id), type, ...(account.role ? { role: account.role } : {}) },
    process.env.JWT_SECRET,
    { expiresIn: type === 'admin' ? '8h' : '7d' },
  );
}
