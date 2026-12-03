import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  buildPaginatedData,
  getPaginationArgs,
  PaginationQueryDto,
} from './index';

describe('shared pagination contract', () => {
  it('accepts limit as a compatibility alias and caps it at 100', async () => {
    const valid = plainToInstance(PaginationQueryDto, { page: 3, limit: 25 });
    await expect(validate(valid)).resolves.toHaveLength(0);
    expect(getPaginationArgs(valid)).toEqual({
      currentPage: 3,
      pageSize: 25,
      skip: 50,
      take: 25,
    });

    const invalid = plainToInstance(PaginationQueryDto, { limit: 101 });
    expect(
      (await validate(invalid)).some((error) => error.property === 'limit'),
    ).toBe(true);
  });

  it('returns valid metadata for an empty result', () => {
    const query = plainToInstance(PaginationQueryDto, { page: 1, limit: 10 });
    expect(buildPaginatedData([], 0, query)).toEqual({
      items: [],
      pagination: {
        currentPage: 1,
        pageSize: 10,
        totalItems: 0,
        totalPages: 0,
        hasPreviousPage: false,
        hasNextPage: false,
      },
    });
  });
});
