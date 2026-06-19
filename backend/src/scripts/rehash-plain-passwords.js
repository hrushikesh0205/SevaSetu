import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.model.js';

async function run() {
  await connectDB();

  const users = await User.find({}).select('+password');
  let fixed = 0;

  for (const user of users) {
    const pwd = user.password || '';
    const isBcrypt = pwd.startsWith('$2a$') || pwd.startsWith('$2b$') || pwd.startsWith('$2y$');
    if (isBcrypt) continue;

    const hashed = await bcrypt.hash(pwd, 12);
    await User.updateOne({ _id: user._id }, { $set: { password: hashed } });
    fixed += 1;
  }

  console.log(`Rehashed ${fixed} user password(s).`);
  process.exit(0);
}

run().catch((err) => {
  console.error('Failed to rehash passwords:', err.message);
  process.exit(1);
});
