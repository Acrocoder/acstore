import { Router } from 'express';
import bcrypt from 'bcryptjs';
import pool from '../db.js';
import { createToken, requireCustomer } from '../middleware/auth.js';

const router = Router();

router.post('/register', async (req, res) => {
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (name.length < 2 || name.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      email.length > 190 || password.length < 8 || password.length > 72) {
    return res.status(400).json({ error: 'Enter your name, a valid email address and a password between 8 and 72 characters.' });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const [result] = await pool.execute(
      'INSERT INTO customers (name, email, password_hash) VALUES (?, ?, ?)',
      [name, email, passwordHash],
    );
    const account = { id: result.insertId, name, email };
    res.status(201).json({ account, token: createToken(account, 'customer') });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'An account already uses that email.' });
    console.error('Unable to register customer:', error.message);
    res.status(503).json({ error: 'Account registration is unavailable.' });
  }
});

router.post('/login', async (req, res) => {
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!email || !password) return res.status(400).json({ error: 'Enter your email and password.' });

  try {
    const [rows] = await pool.execute(
      'SELECT id, name, email, password_hash AS passwordHash FROM customers WHERE email = ?',
      [email],
    );
    if (!rows.length || !await bcrypt.compare(password, rows[0].passwordHash)) {
      return res.status(401).json({ error: 'Email or password is incorrect.' });
    }
    const account = { id: rows[0].id, name: rows[0].name, email: rows[0].email };
    res.json({ account, token: createToken(account, 'customer') });
  } catch (error) {
    console.error('Unable to sign in customer:', error.message);
    res.status(503).json({ error: 'Sign-in service is unavailable.' });
  }
});

router.get('/me', requireCustomer, (req, res) => res.json(req.account));

export default router;
