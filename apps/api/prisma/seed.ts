import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const categories = [
  { id: '00000000-0000-4000-8000-000000000001', name: 'Bakery', description: 'Bread and baked goods' },
  { id: '00000000-0000-4000-8000-000000000002', name: 'Produce', description: 'Fresh fruit and vegetables' },
  { id: '00000000-0000-4000-8000-000000000003', name: 'Prepared meals', description: 'Ready-to-eat or prepared food' },
  { id: '00000000-0000-4000-8000-000000000004', name: 'Pantry', description: 'Shelf-stable packaged food' },
  { id: '00000000-0000-4000-8000-000000000005', name: 'Dairy', description: 'Milk and dairy products' },
  { id: '00000000-0000-4000-8000-000000000006', name: 'Other', description: 'Other eligible food items' },
] as const;

async function main(): Promise<void> {
  for (const category of categories) {
    await prisma.category.upsert({
      where: { name: category.name },
      update: { description: category.description, isActive: true },
      create: category,
    });
  }

  console.info(`Seeded ${categories.length} SharePlate categories.`);
}

main()
  .catch((error: unknown) => {
    console.error('SharePlate database seed failed.', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
