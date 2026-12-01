import { Router } from 'express';
import bcrypt from 'bcryptjs';
import pool from '../db.js';
import { createToken, requireAdmin, requireRoles } from '../middleware/auth.js';
import { findOrders } from './orders.js';

const router = Router();
const staffRoles = new Set(['catalog', 'orders', 'analyst']);

router.post('/login', async (req, res) => {
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (!email || !password) return res.status(400).json({ error: 'Enter your work email and password.' });

  try {
    const [rows] = await pool.execute(`
      SELECT id, name, email, password_hash AS passwordHash, role
      FROM admin_users WHERE email = ? AND active = 1
    `, [email]);
    if (!rows.length || !await bcrypt.compare(password, rows[0].passwordHash)) {
      return res.status(401).json({ error: 'Email or password is incorrect.' });
    }

    const account = { id: rows[0].id, name: rows[0].name, email: rows[0].email, role: rows[0].role };
    res.json({ account, token: createToken(account, 'admin') });
  } catch (error) {
    console.error('Unable to sign in admin:', error.message);
    res.status(503).json({ error: 'Admin sign-in is unavailable. Check the database and owner setup.' });
  }
});

router.get('/me', requireAdmin, (req, res) => res.json(req.account));

router.get('/analytics', requireRoles('analyst'), async (_req, res) => {
  try {
    const [[summary]] = await pool.execute(`
      SELECT COUNT(*) AS orderCount,
        COALESCE(SUM(CASE WHEN payment_status = 'paid' AND status <> 'cancelled' THEN total ELSE 0 END), 0) AS paidRevenue,
        COUNT(DISTINCT customer_id) AS customerCount,
        COALESCE(SUM(CASE WHEN status IN ('pending_payment', 'processing') THEN 1 ELSE 0 END), 0) AS openOrders
      FROM orders
    `);
    const [[stockSummary]] = await pool.execute(
      'SELECT COUNT(*) AS lowStockCount FROM products WHERE stock <= 5',
    );
    const [salesByCategory] = await pool.execute(`
      SELECT i.product_category AS category,
        COALESCE(SUM(i.line_total), 0) AS sales
      FROM order_items i
      JOIN orders o ON o.id = i.order_id
      WHERE o.payment_status = 'paid' AND o.status <> 'cancelled'
      GROUP BY i.product_category
    `);
    const [dailySales] = await pool.execute(`
      SELECT DATE(created_at) AS date, SUM(total) AS sales
      FROM orders
      WHERE payment_status = 'paid' AND status <> 'cancelled'
        AND created_at >= CURRENT_DATE - INTERVAL 6 DAY
      GROUP BY DATE(created_at)
      ORDER BY date
    `);
    const [lowStockProducts] = await pool.execute(`
      SELECT id, name, category, stock
      FROM products
      WHERE stock <= 5
      ORDER BY stock, name
      LIMIT 20
    `);
    res.json({ ...summary, ...stockSummary, salesByCategory, dailySales, lowStockProducts });
  } catch (error) {
    console.error('Unable to load sales analytics:', error.message);
    res.status(503).json({ error: 'Sales analytics are unavailable.' });
  }
});

router.get('/orders', requireRoles('orders'), async (_req, res) => {
  try {
    res.json(await findOrders(pool, '1 = 1', []));
  } catch (error) {
    console.error('Unable to load admin orders:', error.message);
    res.status(503).json({ error: 'Order management is unavailable.' });
  }
});

router.patch('/orders/:id', requireRoles('orders'), async (req, res) => {
  const id = Number(req.params.id);
  const { status, paymentStatus } = req.body;
  const allowedStatuses = new Set(['pending_payment', 'processing', 'shipped', 'delivered', 'cancelled']);
  const allowedPaymentStatuses = new Set(['pending', 'paid', 'failed']);
  if (!Number.isInteger(id) || id < 1 ||
      (status !== undefined && !allowedStatuses.has(status)) ||
      (paymentStatus !== undefined && !allowedPaymentStatuses.has(paymentStatus)) ||
      (status === undefined && paymentStatus === undefined)) {
    return res.status(400).json({ error: 'Choose a valid order and order/payment status.' });
  }

  let connection;
  let transactionStarted = false;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;
    const [orders] = await connection.execute('SELECT status FROM orders WHERE id = ? FOR UPDATE', [id]);
    if (!orders.length) {
      await connection.rollback();
      transactionStarted = false;
      return res.status(404).json({ error: 'Order not found.' });
    }
    const currentStatus = orders[0].status;
    if (currentStatus === 'cancelled' && status && status !== 'cancelled') {
      await connection.rollback();
      transactionStarted = false;
      return res.status(409).json({ error: 'Cancelled orders cannot be reopened.' });
    }
    if (currentStatus === 'cancelled' && paymentStatus === 'paid') {
      await connection.rollback();
      transactionStarted = false;
      return res.status(409).json({ error: 'Cancelled orders cannot be marked paid.' });
    }
    if (status === 'cancelled' && !['pending_payment', 'processing', 'cancelled'].includes(currentStatus)) {
      await connection.rollback();
      transactionStarted = false;
      return res.status(409).json({ error: 'Orders that have shipped cannot be cancelled.' });
    }

    if (status === 'cancelled' && currentStatus !== 'cancelled') {
      const [items] = await connection.execute(
        'SELECT product_id AS productId, quantity FROM order_items WHERE order_id = ?',
        [id],
      );
      for (const item of items) {
        if (item.productId) {
          await connection.execute('UPDATE products SET stock = stock + ? WHERE id = ?', [item.quantity, item.productId]);
        }
      }
    }

    const fields = [];
    const values = [];
    if (status !== undefined) {
      fields.push('status = ?');
      values.push(status);
    }
    if (paymentStatus !== undefined) {
      fields.push('payment_status = ?');
      values.push(paymentStatus);
    }
    values.push(id);
    await connection.execute(`UPDATE orders SET ${fields.join(', ')} WHERE id = ?`, values);
    await connection.commit();
    transactionStarted = false;
    const ordersAfterUpdate = await findOrders(pool, 'o.id = ?', [id]);
    res.json(ordersAfterUpdate[0]);
  } catch (error) {
    if (connection && transactionStarted) await connection.rollback();
    console.error('Unable to update order:', error.message);
    res.status(503).json({ error: 'Order could not be updated.' });
  } finally {
    connection?.release();
  }
});

router.get('/delivery-zones', requireRoles('orders'), async (_req, res) => {
  try {
    const [zones] = await pool.execute('SELECT id, name, fee, active FROM delivery_zones ORDER BY name');
    res.json(zones);
  } catch (error) {
    console.error('Unable to load delivery zones:', error.message);
    res.status(503).json({ error: 'Delivery settings are unavailable.' });
  }
});

router.post('/delivery-zones', requireRoles('orders'), async (req, res) => {
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  const fee = Number(req.body.fee);
  if (!name || name.length > 100 || !Number.isSafeInteger(fee) || fee < 0) {
    return res.status(400).json({ error: 'Enter a delivery zone name and a whole-number non-negative RWF fee.' });
  }
  try {
    const [result] = await pool.execute('INSERT INTO delivery_zones (name, fee) VALUES (?, ?)', [name, fee]);
    res.status(201).json({ id: result.insertId, name, fee, active: 1 });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'A delivery zone already uses that name.' });
    console.error('Unable to create delivery zone:', error.message);
    res.status(500).json({ error: 'Delivery zone could not be created.' });
  }
});

router.put('/delivery-zones/:id', requireRoles('orders'), async (req, res) => {
  const id = Number(req.params.id);
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  const fee = Number(req.body.fee);
  const active = req.body.active === undefined ? 1 : Number(Boolean(req.body.active));
  if (!Number.isInteger(id) || id < 1 || !name || name.length > 100 ||
      !Number.isSafeInteger(fee) || fee < 0) {
    return res.status(400).json({ error: 'Enter a valid delivery zone name and whole-number RWF fee.' });
  }
  try {
    const [result] = await pool.execute(
      'UPDATE delivery_zones SET name = ?, fee = ?, active = ? WHERE id = ?',
      [name, fee, active, id],
    );
    if (!result.affectedRows) {
      const [rows] = await pool.execute('SELECT id FROM delivery_zones WHERE id = ?', [id]);
      if (!rows.length) return res.status(404).json({ error: 'Delivery zone not found.' });
    }
    const [rows] = await pool.execute('SELECT id, name, fee, active FROM delivery_zones WHERE id = ?', [id]);
    res.json(rows[0]);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'A delivery zone already uses that name.' });
    console.error('Unable to update delivery zone:', error.message);
    res.status(500).json({ error: 'Delivery zone could not be updated.' });
  }
});

router.get('/staff', requireRoles('owner'), async (_req, res) => {
  try {
    const [staff] = await pool.execute(`
      SELECT id, name, email, role, active, created_at AS createdAt
      FROM admin_users ORDER BY created_at, id
    `);
    res.json(staff);
  } catch (error) {
    console.error('Unable to load admin staff:', error.message);
    res.status(503).json({ error: 'Staff management is unavailable.' });
  }
});

router.post('/staff', requireRoles('owner'), async (req, res) => {
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const role = req.body.role;
  if (name.length < 2 || name.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      email.length > 190 || password.length < 12 || password.length > 72 || !staffRoles.has(role)) {
    return res.status(400).json({ error: 'Enter a name, valid email, password between 12 and 72 characters and an allowed role.' });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const [result] = await pool.execute(
      'INSERT INTO admin_users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [name, email, passwordHash, role],
    );
    res.status(201).json({ id: result.insertId, name, email, role, active: 1 });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'An admin account already uses that email.' });
    console.error('Unable to create admin staff member:', error.message);
    res.status(500).json({ error: 'Admin account could not be created.' });
  }
});

router.patch('/staff/:id/active', requireRoles('owner'), async (req, res) => {
  const id = Number(req.params.id);
  const active = req.body.active;
  if (!Number.isInteger(id) || id < 1 || typeof active !== 'boolean') {
    return res.status(400).json({ error: 'Choose a valid staff member and active status.' });
  }
  if (id === req.account.id && !active) return res.status(400).json({ error: 'You cannot deactivate your own account.' });

  try {
    const [result] = await pool.execute('UPDATE admin_users SET active = ? WHERE id = ?', [Number(active), id]);
    if (!result.affectedRows) {
      const [rows] = await pool.execute('SELECT id FROM admin_users WHERE id = ?', [id]);
      if (!rows.length) return res.status(404).json({ error: 'Admin account not found.' });
    }
    res.json({ id, active });
  } catch (error) {
    console.error('Unable to update admin status:', error.message);
    res.status(500).json({ error: 'Admin account could not be updated.' });
  }
});

export default router;
