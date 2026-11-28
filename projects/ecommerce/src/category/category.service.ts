import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class CategoryService {
  constructor(private readonly prismaService: PrismaService) {}

  async findOne(id: number) {
    const getCategory = await this.prismaService.category.findUnique({
      where: { id },
    });
    if (!getCategory) throw new NotFoundException(`Category ${id} not found`);

    return getCategory;
  }
}
