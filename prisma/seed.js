import { PrismaClient } from '@prisma/client';
import argon2 from 'argon2';

const prisma = new PrismaClient();

async function main() {
  const adminPassword = await argon2.hash('Admin123!');
  const agentPassword = await argon2.hash('Agent123!');
  const clientPassword = await argon2.hash('Client123!');

  const admin = await prisma.user.upsert({
    where: { email: 'admin@locacar.test' },
    update: {},
    create: {
      name: 'Admin User',
      email: 'admin@locacar.test',
      passwordHash: adminPassword,
      role: 'ADMIN',
    },
  });

  const agent = await prisma.user.upsert({
    where: { email: 'agent@locacar.test' },
    update: {},
    create: {
      name: 'Agent User',
      email: 'agent@locacar.test',
      passwordHash: agentPassword,
      role: 'AGENT',
    },
  });

  const client = await prisma.user.upsert({
    where: { email: 'client@locacar.test' },
    update: {},
    create: {
      name: 'Client User',
      email: 'client@locacar.test',
      passwordHash: clientPassword,
      role: 'CLIENT',
    },
  });

  const agency = await prisma.agency.upsert({
    where: { id: 1 },
    update: {},
    create: {
      name: 'LocaCar Downtown',
      address: '12 Rue de la Mobilité',
      city: 'Paris',
      phone: '+33102030405',
      email: 'contact@locacar.test',
    },
  });

  await prisma.vehicle.createMany({
    data: [
      {
        brand: 'Renault',
        model: 'Clio',
        licensePlate: 'AA-123-AA',
        category: 'ECONOMY',
        dailyPrice: 45.5,
        year: 2022,
        isAvailable: true,
        agencyId: agency.id,
      },
      {
        brand: 'Peugeot',
        model: '208',
        licensePlate: 'BB-456-BB',
        category: 'COMPACT',
        dailyPrice: 58.0,
        year: 2023,
        isAvailable: true,
        agencyId: agency.id,
      },
      {
        brand: 'BMW',
        model: 'X3',
        licensePlate: 'CC-789-CC',
        category: 'SUV',
        dailyPrice: 110.0,
        year: 2024,
        isAvailable: true,
        agencyId: agency.id,
      },
    ],
    skipDuplicates: true,
  });

  await prisma.customer.upsert({
    where: { email: 'client.customer@locacar.test' },
    update: {},
    create: {
      userId: client.id,
      firstName: 'Client',
      lastName: 'Customer',
      email: 'client.customer@locacar.test',
      phone: '+33611223344',
      driverLicenseNumber: 'DL-12345678',
    },
  });

  console.log('Database seeded: admin, agent, client, agency, vehicles');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
