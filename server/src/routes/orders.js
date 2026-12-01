import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import pool from '../db.js';
import { requireCustomer } from '../middleware/auth.js';

const router = Router();

function orderError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function shapeOrderRows(rows) {
  const orders = new Map();
  for (const row of rows) {
    if (!orders.has(row.id)) {
      orders.set(row.id, {
        id: row.id,
        orderNumber: row.orderNumber,
        customerName: row.customerName,
        phone: row.phone,
        deliveryZone: row.deliveryZone,
        deliveryAddress: row.deliveryAddress,
        deliveryFee: row.deliveryFee,
        subtotal: row.subtotal,
        total: row.total,
        paymentMethod: row.paymentMethod,
        paymentReference: row.paymentReference,
        paymentStatus: row.paymentStatus,
        status: row.status,
        createdAt: row.createdAt,
        items: [],
      });
    }
    if (row.itemId) {
      orders.get(row.id).items.push({
        productId: row.productId,
        name: row.productName,
        quantity: row.quantity,
        price: row.unitPrice,
        lineTotal: row.lineTotal,
      });
    }
  }
  return [...orders.values()];
}

export async function findOrders(connection, clause, params) {
  const [rows] = await connection.execute(`
    SELECT o.id, o.order_number AS orderNumber, o.customer_name AS customerName,
      o.phone, o.delivery_zone_name AS deliveryZone, o.delivery_address AS deliveryAddress,
      o.delivery_fee AS deliveryFee, o.subtotal, o.total,
      o.payment_method AS paymentMethod, o.payment_reference AS paymentReference,
      o.payment_status AS paymentStatus, o.status, o.created_at AS createdAt,
      i.id AS itemId, i.product_id AS productId, i.product_name AS productName,
      i.quantity, i.unit_price AS unitPrice, i.line_total AS lineTotal
    FROM orders o
    LEFT JOIN order_items i ON i.order_id = o.id
    WHERE ${clause}
    ORDER BY o.created_at DESC, o.id DESC
    LIMIT 100
  `, params);
  return shapeOrderRows(rows);
}

router.get('/mine', requireCustomer, async (req, res) => {
  try {
    res.json(await findOrders(pool, 'o.customer_id = ?', [req.account.id]));
  } catch (error) {
    console.error('Unable to load customer orders:', error.message);
    res.status(503).json({ error: 'Your order history is unavailable.' });
  }
});

router.get('/:id', requireCustomer, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'Invalid order ID.' });

  try {
    const orders = await findOrders(pool, 'o.id = ? AND o.customer_id = ?', [id, req.account.id]);
    if (!orders.length) return res.status(404).json({ error: 'Order not found.' });
    res.json(orders[0]);
  } catch (error) {
    console.error('Unable to load customer order:', error.message);
    res.status(503).json({ error: 'Order details are unavailable.' });
  }
});

router.post('/', requireCustomer, async (req, res) => {
  const items = Array.isArray(req.body.items) ? req.body.items : [];
  const phone = typeof req.body.phone === 'string' ? req.body.phone.trim() : '';
  const address = typeof req.body.address === 'string' ? req.body.address.trim() : '';
  const paymentMethod = req.body.paymentMethod;
  const zoneId = Number(req.body.deliveryZoneId);
  const paymentReference = typeof req.body.paymentReference === 'string'
    ? req.body.paymentReference.trim().slice(0, 120)
    : '';

  if (!items.length || items.length > 50 || !/^\+?[0-9\s()-]{8,30}$/.test(phone) ||
      address.length < 5 || address.length > 255 ||
      !['mobile_money', 'cash_on_delivery'].includes(paymentMethod) ||
      !Number.isInteger(zoneId) || zoneId < 1) {
    return res.status(400).json({ error: 'Check your cart, phone number, delivery address, zone and payment method.' });
  }

  const quantities = new Map();
  for (const item of items) {
    const productId = Number(item.productId);
    const quantity = Number(item.quantity);
    if (!Number.isInteger(productId) || productId < 1 || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
      return res.status(400).json({ error: 'Your cart contains an invalid product or quantity.' });
    }
    const totalQuantity = (quantities.get(productId) || 0) + quantity;
    if (totalQuantity > 20) return res.status(400).json({ error: 'Choose no more than 20 of each product.' });
    quantities.set(productId, totalQuantity);
  }

  let connection;
  let transactionStarted = false;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;
    const ids = [...quantities.keys()];
    const placeholders = ids.map(() => '?').join(', ');
    const [products] = await connection.execute(
      `SELECT id, name, category, price, stock FROM products WHERE id IN (${placeholders}) FOR UPDATE`,
      ids,
    );
    if (products.length !== ids.length) throw orderError(400, 'A product in your cart is no longer available.');

    const [zones] = await connection.execute(
      'SELECT id, name, fee FROM delivery_zones WHERE id = ? AND active = 1 FOR UPDATE',
      [zoneId],
    );
    if (!zones.length) throw orderError(400, 'Choose an available delivery zone.');

    let subtotal = 0;
    const lineItems = [];
    for (const product of products) {
      const quantity = quantities.get(product.id);
      if (product.stock < quantity) throw orderError(409, `${product.name} does not have enough stock.`);
      const lineTotal = Number(product.price) * quantity;
      subtotal += lineTotal;
      lineItems.push({ ...product, quantity, lineTotal });
    }

    const zone = zones[0];
    const deliveryFee = Number(zone.fee);
    const total = subtotal + deliveryFee;
    const status = paymentMethod === 'mobile_money' ? 'pending_payment' : 'processing';
    const orderNumber = `AC-${randomUUID().replace(/-/g, '').slice(0, 10).toUpperCase()}`;
    const [orderResult] = await connection.execute(`
      INSERT INTO orders
        (order_number, customer_id, customer_name, customer_email, phone,
         delivery_zone_id, delivery_zone_name, delivery_address, delivery_fee,
         subtotal, total, payment_method, payment_reference, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      orderNumber, req.account.id, req.account.name, req.account.email, phone,
      zone.id, zone.name, address, deliveryFee, subtotal, total, paymentMethod,
      paymentReference || null, status,
    ]);

    for (const item of lineItems) {
      await connection.execute(`
        INSERT INTO order_items
          (order_id, product_id, product_name, product_category, quantity, unit_price, line_total)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [
        orderResult.insertId, item.id, item.name, item.category,
        item.quantity, item.price, item.lineTotal,
      ]);
      await connection.execute(
        'UPDATE products SET stock = stock - ? WHERE id = ?',
        [item.quantity, item.id],
      );
    }

    await connection.commit();
    transactionStarted = false;
    res.status(201).json({
      id: orderResult.insertId,
      orderNumber,
      subtotal,
      deliveryFee,
      total,
      paymentMethod,
      paymentReference: paymentReference || null,
      paymentStatus: 'pending',
      status,
      paymentInstructions: process.env.MOBILE_MONEY_INSTRUCTIONS || '',
    });
  } catch (error) {
    if (connection && transactionStarted) await connection.rollback();
    if (error.status) return res.status(error.status).json({ error: error.message });
    console.error('Unable to place order:', error.message);
    res.status(503).json({ error: 'We could not place your order. Please try again.' });
  } finally {
    connection?.release();
  }
});

export default router;
