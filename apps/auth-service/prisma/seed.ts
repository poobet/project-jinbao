import { PrismaClient } from '@prisma-generated/auth-client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

/**
 * Idempotent seed script.
 * Creates system roles (ADMIN, USER), admin user, and default system config.
 * Uses upsert — safe to run multiple times.
 * Admin password is NOT overwritten on re-run.
 */
async function main(): Promise<void> {
  const adminEmail = process.env['ADMIN_EMAIL'];
  const adminPassword = process.env['ADMIN_PASSWORD'];

  if (!adminEmail || !adminPassword) {
    throw new Error(
      'ADMIN_EMAIL and ADMIN_PASSWORD environment variables are required for seeding.',
    );
  }

  await prisma.$transaction(async (tx) => {
    // 1. System roles
    const adminRole = await tx.role.upsert({
      where: { name: 'ADMIN' },
      create: {
        name: 'ADMIN',
        description: 'System administrator with full platform access',
        isSystem: true,
      },
      update: {},
    });

    await tx.role.upsert({
      where: { name: 'USER' },
      create: {
        name: 'USER',
        description: 'Default role for self-registered users',
        isSystem: true,
      },
      update: {},
    });

    // 2. Admin user
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    await tx.user.upsert({
      where: { email: adminEmail },
      create: {
        username: 'admin',
        email: adminEmail,
        passwordHash,
        firstName: 'Admin',
        lastName: 'User',
        status: 'ACTIVE',
        roleId: adminRole.id,
      },
      update: {},
    });

    // 3. System config
    await tx.systemConfig.upsert({
      where: { key: 'registrationApprovalRequired' },
      create: {
        key: 'registrationApprovalRequired',
        value: 'true',
      },
      update: {},
    });
  });

  console.log('Seed completed successfully.');
}

main()
  .catch((e: unknown) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
