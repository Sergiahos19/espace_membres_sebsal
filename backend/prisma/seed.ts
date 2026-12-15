import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

async function main() {
  const email = 'admin@sebsal.test';
  const password = 'Test.Admin2026!';

  const existing = await prisma.user.findFirst({ where: { isSuperAdmin: true } });
  if (existing) {
    console.log(`Super administrateur déjà configuré: ${existing.email}`);
    return;
  }

  const passwordHash = await argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 3,
    parallelism: 1,
  });

  await prisma.$transaction(async (tx) => {
    const role = await tx.role.upsert({
      where: { name: 'Super Administrateur' },
      update: {},
      create: {
        name: 'Super Administrateur',
        description: 'Administration principale unique',
        isSystem: true,
      },
    });

    await tx.user.create({
      data: {
        email,
        passwordHash,
        status: 'ACTIVE',
        accountKind: 'SUPER_ADMIN',
        isSuperAdmin: true,
        emailVerifiedAt: new Date(),
        contractRequired: false,
        roleId: role.id,
        profile: {
          create: {
            firstName: 'Super',
            lastName: 'Administrateur',
          },
        },
        settings: { create: {} },
        notificationPrefs: { create: {} },
      },
    });
  });

  console.log(`Super administrateur créé: ${email}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
