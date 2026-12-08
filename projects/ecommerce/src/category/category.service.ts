import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateCategoryDto } from './dto/create-category.dto.js';
import { UpdateCategoryDto } from './dto/update-category.dto.js';
import { CategoryResponseDto } from './dto/response/category-response.dto.js';
import { RemoveResponseDto } from '../common/dto/response/remove-response.dto.js';

@Injectable()
export class CategoryService {
  constructor(private readonly prismaService: PrismaService) {}

  async findOne(id: number): Promise<CategoryResponseDto> {
    const getCategory = await this.prismaService.category.findUnique({
      where: { id },
    });
    if (!getCategory) throw new NotFoundException(`Category ${id} not found`);

    return CategoryResponseDto.fromEntity(getCategory);
  }

  async findAll(): Promise<CategoryResponseDto[]> {
    const data = await this.prismaService.category.findMany();
    return data.map((it) => CategoryResponseDto.fromEntity(it));
  }

  async create(dto: CreateCategoryDto): Promise<CategoryResponseDto> {
    // Validate the category name to know it exists or not
    await this.existByName(dto.name);

    // Create the category
    try {
      const createdCategory = await this.prismaService.category.create({
        data: dto,
      });
      return CategoryResponseDto.fromEntity(createdCategory);
    } catch (error) {
      this.rethrowKnownError(error);
    }
  }

  async update(
    id: number,
    dto: UpdateCategoryDto,
  ): Promise<CategoryResponseDto> {
    // Get the category by id
    const foundCategory = await this.findOne(id);

    // If there is no any changes, just return
    if (!dto.name || dto.name === foundCategory.name) {
      return foundCategory;
    }

    // Validate the category name to know it exists or not
    await this.existByName(dto.name);

    // Update the category
    try {
      const updatedCategory = await this.prismaService.category.update({
        where: { id },
        data: dto,
      });
      return CategoryResponseDto.fromEntity(updatedCategory);
    } catch (error) {
      this.rethrowKnownError(error);
    }
  }

  async remove(id: number): Promise<RemoveResponseDto> {
    // Validate that category exists or not
    const foundCategory = await this.prismaService.category.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!foundCategory) throw new NotFoundException(`Category ${id} not found`);

    // Remove the category
    try {
      await this.prismaService.category.delete({
        where: { id },
        select: { id: true },
      });
    } catch (error) {
      this.rethrowKnownError(error);
    }

    return RemoveResponseDto.from(true);
  }

  private async existByName(name: string): Promise<void> {
    const getCategory = await this.prismaService.category.findUnique({
      where: { name },
      select: { id: true },
    });

    const existed = getCategory !== null;
    if (existed)
      throw new ConflictException('The category name is already exist!');
  }

  // Map database constraint errors that slip past the pre-checks (races) to HTTP errors
  private rethrowKnownError(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        throw new ConflictException('The category name is already exist!');
      }
      if (error.code === 'P2003') {
        throw new ConflictException(
          'The category still has products and cannot be deleted',
        );
      }
    }
    throw error;
  }
}
