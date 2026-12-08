import { Test } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { vi } from 'vitest';
import { ProductService } from './product.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CategoryService } from '../category/category.service.js';
import { ImageStorage } from '../storage/image-storage.js';

describe('ProductService', () => {
  let service: ProductService;

  const prismaMock = {
    product: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };
  const categoryServiceMock = { findOne: vi.fn() };
  const imageStorageMock = {
    put: vi.fn(),
    delete: vi.fn(),
    urlFor: vi.fn((key: string) => `http://storage.test/${key}`),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module = await Test.createTestingModule({
      providers: [
        ProductService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: CategoryService, useValue: categoryServiceMock },
        { provide: ImageStorage, useValue: imageStorageMock },
      ],
    }).compile();

    service = module.get(ProductService);
  });

  it('throws NotFoundException when the product does not exist', async () => {
    prismaMock.product.findUnique.mockResolvedValue(null);

    await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
  });

  it('checks the product before the category on update', async () => {
    prismaMock.product.findUnique.mockResolvedValue(null);

    await expect(service.update(999, { categoryId: 5 })).rejects.toThrow(
      'Product 999 not found',
    );
    expect(categoryServiceMock.findOne).not.toHaveBeenCalled();
  });

  it('rejects a type that is not an image without touching the bucket', async () => {
    await expect(
      service.uploadImage(1, 'text/html', Buffer.from([1])),
    ).rejects.toThrow(BadRequestException);

    expect(imageStorageMock.put).not.toHaveBeenCalled();
  });

  it('deletes the previous file when replacing an image', async () => {
    const withOldImage = {
      id: 1,
      name: 'Mouse',
      price: '19.99',
      categoryId: 1,
      createdAt: new Date(),
      imageKey: 'products/1/old.png',
      category: { id: 1, name: 'Electronics' },
    };
    prismaMock.product.findUnique.mockResolvedValue(withOldImage);
    prismaMock.product.update.mockResolvedValue({
      ...withOldImage,
      imageKey: 'products/1/new.jpg',
    });

    await service.uploadImage(1, 'image/jpeg', Buffer.from([1]));

    expect(imageStorageMock.delete).toHaveBeenCalledWith('products/1/old.png');
  });

  it('deletes the image file when the product is removed', async () => {
    prismaMock.product.findUnique.mockResolvedValue({
      id: 1,
      imageKey: 'products/1/pic.png',
      category: {},
    });

    await service.remove(1);

    expect(imageStorageMock.delete).toHaveBeenCalledWith('products/1/pic.png');
  });
});
