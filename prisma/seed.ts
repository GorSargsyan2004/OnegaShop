import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const adminPassword = await bcrypt.hash('AnbanHuri1991', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@onegashop.com' },
    update: {
      password: adminPassword,
      role: Role.ADMIN,
    },
    create: {
      email: 'admin@onegashop.com',
      password: adminPassword,
      role: Role.ADMIN,
    },
  });

  console.log(`Admin user seeded: ${admin.email}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
