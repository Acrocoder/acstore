import bcrypt from 'bcryptjs';
import pool from './db.js';

export async function bootstrapOwner() {
  const email = process.env.OWNER_EMAIL?.trim().toLowerCase();
  const password = process.env.OWNER_PASSWORD;

  if (!email && !password) {
    console.warn('Owner account not provisioned. Set OWNER_EMAIL and OWNER_PASSWORD to enable admin sign-in.');
    return;
  }
  if (!email || !password || password.length < 12 || password.length > 72) {
    throw new Error('Set both OWNER_EMAIL and OWNER_PASSWORD (12 to 72 characters).');
  }

  const [existing] = await pool.execute('SELECT id FROM admin_users WHERE email = ?', [email]);
  if (existing.length) return;

  const passwordHash = await bcrypt.hash(password, 12);
  await pool.execute(
    'INSERT INTO admin_users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
    [process.env.OWNER_NAME?.trim() || 'AC Store Owner', email, passwordHash, 'owner'],
  );
  console.log(`Created the initial owner account for ${email}.`);
}
