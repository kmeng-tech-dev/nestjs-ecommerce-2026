import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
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
    const createdCategory = await this.prismaService.category.create({
      data: dto,
    });
    return CategoryResponseDto.fromEntity(createdCategory);
  }

  async update(
    id: number,
    dto: UpdateCategoryDto,
  ): Promise<CategoryResponseDto> {
    // Get the category by id
    const foundCategory = await this.findOne(id);

    if (dto.name && dto.name !== foundCategory.name) {
      // Validate the category name to know it exists or not
      await this.existByName(dto.name);
    }

    // If there is no any changes, just return
    if (!dto.name || dto?.name === foundCategory.name) {
      return CategoryResponseDto.fromEntity(foundCategory);
    }

    // Update the category
    const updatedCategory = await this.prismaService.category.update({
      where: { id },
      data: dto,
    });
    return CategoryResponseDto.fromEntity(updatedCategory);
  }

  async remove(id: number): Promise<RemoveResponseDto> {
    // Validate that category exists or not
    const foundCategory = await this.prismaService.category.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!foundCategory) throw new NotFoundException(`Category ${id} not found`);

    // Remove the category
    await this.prismaService.category.delete({
      where: { id },
      select: { id: true },
    });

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
}
