import { Router } from 'express';
import pool from '../db.js';
import { requireRoles } from '../middleware/auth.js';

const router = Router();
const allowedCategories = new Set(['Fashion', 'Electronics']);

function productFields(body) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const category = body.category;
  const subCategory = typeof body.subCategory === 'string' ? body.subCategory.trim() : '';
  const price = Number(body.price);
  const oldPrice = body.oldPrice === '' || body.oldPrice == null ? null : Number(body.oldPrice);
  const image = typeof body.image === 'string' ? body.image.trim() : '';
  const badge = typeof body.badge === 'string' ? body.badge.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const stock = Number(body.stock);

  if (!name || name.length > 120 || !allowedCategories.has(category) ||
      !subCategory || subCategory.length > 80 || !Number.isSafeInteger(price) || price <= 0 ||
      (oldPrice !== null && (!Number.isSafeInteger(oldPrice) || oldPrice <= price)) ||
      !image || image.length > 2048 || !description || !Number.isInteger(stock) || stock < 0) {
    return { error: 'Enter a name, category, subcategory, whole-number RWF price, HTTPS image URL, description and non-negative stock.' };
  }

  try {
    if (new URL(image).protocol !== 'https:') {
      return { error: 'Product images must use an HTTPS URL.' };
    }
  } catch {
    return { error: 'Enter a valid product image URL.' };
  }

  return {
    values: [name, category, subCategory, price, oldPrice, image, badge || null, description, stock],
  };
}

const productColumns = `
  id, name, category, sub_category AS subCategory, price,
  old_price AS oldPrice, image_url AS image, badge, description, stock
`;

router.get('/', async (_req, res) => {
  try {
    const [products] = await pool.query(`
      SELECT ${productColumns}
      FROM products
      ORDER BY created_at DESC, id DESC
    `);
    res.json(products);
  } catch (error) {
    console.error('Unable to load products:', error.message);
    res.status(503).json({ error: 'Product catalog is unavailable. Check the MySQL connection and schema.' });
  }
});

router.get('/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'Invalid product ID.' });

  try {
    const [rows] = await pool.execute(`SELECT ${productColumns} FROM products WHERE id = ?`, [id]);
    if (!rows.length) return res.status(404).json({ error: 'Product not found.' });
    res.json(rows[0]);
  } catch (error) {
    console.error('Unable to load product:', error.message);
    res.status(503).json({ error: 'Product details are unavailable.' });
  }
});

router.post('/', requireRoles('catalog'), async (req, res) => {
  const result = productFields(req.body);
  if (result.error) return res.status(400).json({ error: result.error });

  try {
    const [insert] = await pool.execute(`
      INSERT INTO products
        (name, category, sub_category, price, old_price, image_url, badge, description, stock)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, result.values);
    const [rows] = await pool.execute(`SELECT ${productColumns} FROM products WHERE id = ?`, [insert.insertId]);
    res.status(201).json(rows[0]);
  } catch (error) {
    console.error('Unable to create product:', error.message);
    res.status(500).json({ error: 'Product could not be created.' });
  }
});

router.put('/:id', requireRoles('catalog'), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'Invalid product ID.' });

  const result = productFields(req.body);
  if (result.error) return res.status(400).json({ error: result.error });

  try {
    await pool.execute(`
      UPDATE products SET
        name = ?, category = ?, sub_category = ?, price = ?, old_price = ?,
        image_url = ?, badge = ?, description = ?, stock = ?
      WHERE id = ?
    `, [...result.values, id]);

    const [rows] = await pool.execute(`SELECT ${productColumns} FROM products WHERE id = ?`, [id]);
    if (!rows.length) return res.status(404).json({ error: 'Product not found.' });
    res.json(rows[0]);
  } catch (error) {
    console.error('Unable to update product:', error.message);
    res.status(500).json({ error: 'Product could not be updated.' });
  }
});

router.delete('/:id', requireRoles('catalog'), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'Invalid product ID.' });

  try {
    const [result] = await pool.execute('DELETE FROM products WHERE id = ?', [id]);
    if (!result.affectedRows) return res.status(404).json({ error: 'Product not found.' });
    res.status(204).end();
  } catch (error) {
    console.error('Unable to delete product:', error.message);
    res.status(500).json({ error: 'Product could not be deleted.' });
  }
});

export default router;
