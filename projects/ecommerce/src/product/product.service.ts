import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto.js';
import { UpdateProductDto } from './dto/update-product.dto.js';
import { CategoryService } from '../category/category.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class ProductService {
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
    await this.categoryService.findOne(dto.categoryId);

    const createdProduct = await this.prismaService.product.create({
      data: dto,
      include: {
        category: true,
      },
    });

    return createdProduct;
  }

  async update(id: number, dto: UpdateProductDto) {
    if (dto.categoryId) {
      await this.categoryService.findOne(dto.categoryId);
    }

    await this.findOne(id);
    const updatedProduct = await this.prismaService.product.update({
      where: { id },
      data: dto,
      include: {
        category: true,
      },
    });
    return updatedProduct;
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.prismaService.product.delete({
      where: {
        id,
      },
    });
    return { removed: true };
  }
}
