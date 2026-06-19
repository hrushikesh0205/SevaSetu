import 'dotenv/config';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.model.js';

async function upsertAdmin() {
  await connectDB();

  const email = 'admin@email.com';
  const password = 'ngo123456';

  const existing = await User.findOne({ email }).select('+password');

  if (!existing) {
    const created = await User.create({
      name: 'Platform Admin',
      email,
      password,
      role: 'admin',
      verificationStatus: 'not_required',
    });

    console.log(`Admin user created: ${created.email}`);
    return;
  }

  existing.name = 'Platform Admin';
  existing.role = 'admin';
  existing.verificationStatus = 'not_required';

  // Always set the password to the requested credentials.
  existing.password = password;
  await existing.save();

  console.log(`Admin user updated: ${existing.email}`);
}

upsertAdmin()
  .then(() => {
    process.exit(0);
  })
  .catch((err) => {
    console.error('Failed to create/update admin user:', err.message);
    process.exit(1);
  });
