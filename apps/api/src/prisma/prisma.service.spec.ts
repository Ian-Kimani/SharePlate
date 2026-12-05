import { PrismaService } from './prisma.service';

describe('PrismaService', () => {
  it('is a PrismaClient instance', () => {
    const service = new PrismaService();

    expect(service).toBeDefined();
    expect(typeof service.$connect).toBe('function');
    expect(typeof service.$disconnect).toBe('function');
  });
});
