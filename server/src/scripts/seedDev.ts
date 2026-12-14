import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { env } from '../config/env.js';
import { UserModel } from '../models/User.js';
import type { UserRole } from '../utils/jwt.js';
import { seedHospitalGraph } from './graphSeedData.js';

async function seedDevelopmentUsers() {
  if (env.NODE_ENV === 'production') {
    throw new Error('Development seed script cannot run in production.');
  }

  const seedPassword = env.DEV_SEED_PASSWORD;
  if (!seedPassword || seedPassword.length < 8) {
    throw new Error(
      'DEV_SEED_PASSWORD must be set in .env (min 8 chars) to run dev seed.',
    );
  }

  await connectDatabase(env.MONGODB_URI);

  const users: Array<{
    name: string;
    email: string;
    role: UserRole;
    department: string;
  }> = [
    {
      name: 'Dr. Elena Vance',
      email: 'doctor@wardroute.org',
      role: 'DOCTOR',
      department: 'Cardiology',
    },
    {
      name: 'Marcus Chen',
      email: 'staff@wardroute.org',
      role: 'STAFF',
      department: 'Nursing Station F2',
    },
    {
      name: 'Sarah Jenkins',
      email: 'admin@wardroute.org',
      role: 'ADMIN',
      department: 'Facility Operations',
    },
  ];

  const passwordHash = await bcrypt.hash(seedPassword, 12);

  for (const u of users) {
    await UserModel.findOneAndUpdate(
      { email: u.email },
      {
        $set: { passwordHash },
        $setOnInsert: {
          name: u.name,
          email: u.email,
          role: u.role,
          department: u.department,
          isActive: true,
        },
      },
      { upsert: true, new: true },
    );
  }

  await seedHospitalGraph();
  console.log('Development users and 3-floor hospital graph seeded successfully.');
  await disconnectDatabase();
}

seedDevelopmentUsers().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
