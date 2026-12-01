import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pool from './db.js';
import { bootstrapOwner } from './bootstrap.js';
import adminRouter from './routes/admin.js';
import authRouter from './routes/auth.js';
import deliveryZonesRouter from './routes/deliveryZones.js';
import ordersRouter from './routes/orders.js';
import productsRouter from './routes/products.js';

const app = express();
const port = Number(process.env.PORT || 4000);
const currentDir = path.dirname(fileURLToPath(import.meta.url));

app.use(express.json({ limit: '100kb' }));
app.get('/api/store-config', (_req, res) => {
  res.json({
    currency: 'RWF',
    mobileMoneyNumber: process.env.MOBILE_MONEY_NUMBER || '',
    mobileMoneyInstructions: process.env.MOBILE_MONEY_INSTRUCTIONS || '',
    whatsappNumber: process.env.WHATSAPP_NUMBER || '+250781991463',
  });
});
app.get('/api/health', async (_req, res) => {
  try {
    await pool.execute('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (error) {
    console.error('Health check could not reach MySQL:', error.message);
    res.status(503).json({ status: 'unavailable', database: 'disconnected' });
  }
});
app.use('/api/auth', authRouter);
app.use('/api/admin', adminRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/products', productsRouter);
app.use('/api/delivery-zones', deliveryZonesRouter);

app.use((error, _req, res, _next) => {
  if (error instanceof SyntaxError && 'body' in error) {
    return res.status(400).json({ error: 'Request body must be valid JSON.' });
  }
  console.error('Unhandled API error:', error.message);
  res.status(500).json({ error: 'The request could not be completed.' });
});

const frontendDist = path.resolve(currentDir, '../../dist');
app.use(express.static(frontendDist));
app.get('*', (_req, res, next) => {
  res.sendFile(path.join(frontendDist, 'index.html'), (error) => {
    if (error) next();
  });
});

app.listen(port, () => {
  console.log(`AC Store API listening on http://localhost:${port}`);
});

bootstrapOwner().catch((error) => {
  console.error('Owner account bootstrap failed:', error.message);
});
