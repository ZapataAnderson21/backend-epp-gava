import { ExpiringDocumentService } from './expiring-document.service';

describe('ExpiringDocumentService pagination', () => {
  it('paginates and counts filtered documents in Prisma instead of slicing in memory', async () => {
    const document = {
      expiringDocumentId: 7,
      expirationDate: new Date('2027-01-10T00:00:00.000Z'),
      issueDate: null,
      category: { alertDaysFirst: 30 },
    };
    const findMany = jest.fn().mockResolvedValue([document]);
    const count = jest.fn().mockResolvedValue(21);
    const prisma = {
      expiringDocument: { findMany, count },
    };
    const service = new ExpiringDocumentService(prisma as never, {} as never);

    const result = await service.listDocuments({
      page: 2,
      pageSize: 10,
      limit: 10,
    });

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 10, take: 10 }),
    );
    expect(count).toHaveBeenCalledWith({ where: expect.any(Object) });
    expect(result.data.pagination).toEqual(
      expect.objectContaining({
        currentPage: 2,
        pageSize: 10,
        totalItems: 21,
        totalPages: 3,
      }),
    );
  });
});
