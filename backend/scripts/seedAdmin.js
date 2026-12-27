const mongoose = require('mongoose');
const Admin = require('../models/Admin');
const { env } = require('../config/env');
const { connectDB } = require('../config/db');

async function seedAdmin() {
  const { name, email, password } = env.adminSeed;

  if (!email || !password) {
    console.error(
      'Error: ADMIN_EMAIL and ADMIN_PASSWORD must be defined in your .env file before running the seed script.'
    );
    process.exit(1);
  }

  if (password.length < 8) {
    console.error('Error: ADMIN_PASSWORD must be at least 8 characters long.');
    process.exit(1);
  }

  await connectDB(env.mongodbUri);

  const normalizedEmail = email.toLowerCase().trim();
  let admin = await Admin.findOne({ email: normalizedEmail }).select('+password');

  if (admin) {
    admin.name = name;
    admin.password = password;
    await admin.save();
    console.log(`Updated existing administrator account: ${normalizedEmail}`);
  } else {
    // Enforce single-admin rule: remove any stale admin if email changed only if explicitly empty, or warn
    const existingCount = await Admin.countDocuments();
    if (existingCount > 0) {
      console.log(
        'Existing administrator found with a different email. Replacing with configured ADMIN_EMAIL to maintain single-admin setup.'
      );
      await Admin.deleteMany({});
    }
    admin = await Admin.create({
      name,
      email: normalizedEmail,
      password,
      role: 'admin',
    });
    console.log(`Created administrator account: ${normalizedEmail}`);
  }

  await mongoose.disconnect();
}

seedAdmin().catch(async (err) => {
  console.error('Failed to seed administrator:', err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
