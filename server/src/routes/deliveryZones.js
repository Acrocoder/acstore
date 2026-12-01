import { Router } from 'express';
import pool from '../db.js';

const router = Router();

router.get('/', async (_req, res) => {
  try {
    const [zones] = await pool.execute(
      'SELECT id, name, fee FROM delivery_zones WHERE active = 1 ORDER BY fee, name',
    );
    res.json(zones);
  } catch (error) {
    console.error('Unable to load delivery zones:', error.message);
    res.status(503).json({ error: 'Delivery options are unavailable.' });
  }
});

export default router;
