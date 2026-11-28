import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto.js';
import { UpdateProductDto } from './dto/update-product.dto.js';
import { CategoryService } from '../category/category.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class ProductService {
  private products = [
    { id: 1, name: 'Sample Product', price: 19.99, categoryId: 1 },
  ];

  constructor(
    private readonly categoryService: CategoryService,
    private readonly prismaService: PrismaService,
  ) {}

  findAll() {
    return this.prismaService.product.findMany({
      include: {
        category: true,
      },
    });
  }

  async findOne(id: number) {
    const getProduct = await this.prismaService.product.findUnique({
      where: {
        id: id,
      },
      include: {
        category: true,
      },
    });
    if (!getProduct) throw new NotFoundException(`Product ${id} not found`);
    return getProduct;
  }

  async create(dto: CreateProductDto) {
    this.categoryService.findOne(dto.categoryId);

    const createdProduct = await this.prismaService.product.create({
      data: dto,
      include: {
        category: true,
      },
    });

    return createdProduct;
  }

  update(id: number, dto: UpdateProductDto) {
    if (dto.categoryId) {
      this.categoryService.findOne(dto.categoryId);
    }

    const product = this.findOne(id);
    Object.assign(product, dto);
    return product;
  }

  remove(id: number) {
    this.findOne(id);
    const filteredData = this.products.filter((p) => p.id !== id);
    this.products = filteredData;
    return { removed: true };
  }
}
