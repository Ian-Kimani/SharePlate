import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

const DEFAULT_CATEGORIES = [
  { id: '00000000-0000-4000-8000-000000000001', name: 'Bakery', description: 'Bread and baked goods' },
  { id: '00000000-0000-4000-8000-000000000002', name: 'Produce', description: 'Fresh fruit and vegetables' },
  { id: '00000000-0000-4000-8000-000000000003', name: 'Prepared meals', description: 'Ready-to-eat or prepared food' },
  { id: '00000000-0000-4000-8000-000000000004', name: 'Pantry', description: 'Shelf-stable packaged food' },
  { id: '00000000-0000-4000-8000-000000000005', name: 'Dairy', description: 'Milk and dairy products' },
  { id: '00000000-0000-4000-8000-000000000006', name: 'Other', description: 'Other eligible food items' },
] as const;

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit(): Promise<void> {
    await this.$connect();

    for (const category of DEFAULT_CATEGORIES) {
      await this.category.upsert({
        where: { name: category.name },
        update: { description: category.description, isActive: true },
        create: category,
      });
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
