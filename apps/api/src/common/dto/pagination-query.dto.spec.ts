import { ValidationPipe } from '@nestjs/common';
import { PaginationQueryDto } from './pagination-query.dto';

describe('PaginationQueryDto', () => {
  const pipe = new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  });
  const metadata = { type: 'query', metatype: PaginationQueryDto, data: '' } as const;

  it('applies defaults and transforms numeric query values', async () => {
    const result = await pipe.transform({ page: '2', limit: '50' }, metadata);

    expect(result).toEqual({ page: 2, limit: 50, sort: 'newest' });
  });

  it('rejects out-of-range page sizes', async () => {
    await expect(pipe.transform({ limit: '101' }, metadata)).rejects.toThrow();
  });

  it('rejects unsupported sort values', async () => {
    await expect(pipe.transform({ sort: 'random' }, metadata)).rejects.toThrow();
  });

  it('rejects unknown query parameters', async () => {
    await expect(pipe.transform({ unexpected: 'value' }, metadata)).rejects.toThrow();
  });
});
