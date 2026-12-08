import { Test } from '@nestjs/testing';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { vi } from 'vitest';
import { CategoryService } from './category.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';

describe('CategoryService', () => {
  let service: CategoryService;

  const prismaMock = {
    category: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };

  const knownError = (code: string) =>
    new Prisma.PrismaClientKnownRequestError('boom', {
      code,
      clientVersion: 'test',
    });

  beforeEach(async () => {
    vi.clearAllMocks();

    const module = await Test.createTestingModule({
      providers: [
        CategoryService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get(CategoryService);
  });

  it('throws NotFoundException when the category does not exist', async () => {
    prismaMock.category.findUnique.mockResolvedValue(null);

    await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
  });

  it('throws ConflictException when the name is already taken', async () => {
    prismaMock.category.findUnique.mockResolvedValue({ id: 1 });

    await expect(service.create({ name: 'Books' })).rejects.toThrow(
      ConflictException,
    );
    expect(prismaMock.category.create).not.toHaveBeenCalled();
  });

  it('maps a unique-constraint race on create to ConflictException', async () => {
    prismaMock.category.findUnique.mockResolvedValue(null);
    prismaMock.category.create.mockRejectedValue(knownError('P2002'));

    await expect(service.create({ name: 'Books' })).rejects.toThrow(
      ConflictException,
    );
  });

  it('maps a foreign-key violation on delete to ConflictException', async () => {
    prismaMock.category.findUnique.mockResolvedValue({ id: 1, name: 'Books' });
    prismaMock.category.delete.mockRejectedValue(knownError('P2003'));

    await expect(service.remove(1)).rejects.toThrow(
      'still has products and cannot be deleted',
    );
  });
});
