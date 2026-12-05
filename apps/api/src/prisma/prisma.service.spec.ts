import { PrismaService } from './prisma.service';

describe('PrismaService', () => {
  it('exports a Nest-compatible Prisma service', () => {
    expect(PrismaService).toBeDefined();
    expect(PrismaService.prototype).toBeDefined();
  });
});
