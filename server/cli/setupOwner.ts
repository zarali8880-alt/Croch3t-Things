import 'dotenv/config';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { db } from '../db/database.js';
import { seedDatabase } from '../db/seed.js';
import { hashPassword } from '../utils/crypto.js';

await seedDatabase();

const countRow = await db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM admin_users`);
const existing = Number(countRow?.c ?? 0);
if (existing > 0) {
  console.log('An admin account already exists. Use the Admin Panel Users module to add more staff.');
  process.exit(0);
}

const rl = readline.createInterface({ input, output });
const fullName = (await rl.question('Owner Full Name: ')).trim();
const email = (await rl.question('Owner Email: ')).trim().toLowerCase();
const password = await rl.question('Owner Password (min 8 chars): ');
rl.close();

if (!fullName || !email.includes('@') || password.length < 8) {
  console.error('Invalid input. Name, valid email, and 8+ character password are required.');
  process.exit(1);
}

const role = await db.get<{ id: number }>(`SELECT id FROM roles WHERE slug = 'super_admin'`);
if (!role) {
  console.error('Super Admin role missing from database.');
  process.exit(1);
}

await db.run(
  `INSERT INTO admin_users (full_name, email, password_hash, role_id, is_active) VALUES (?, ?, ?, ?, 1)`,
  fullName,
  email,
  hashPassword(password),
  role.id
);

console.log(`Super Admin account created for ${email}. You can now log in at /admin/login.`);
process.exit(0);
