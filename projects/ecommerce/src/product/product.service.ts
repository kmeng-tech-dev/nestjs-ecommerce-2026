import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto.js';
import { UpdateProductDto } from './dto/update-product.dto.js';
import { CategoryService } from '../category/category.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ImageStorage } from '../storage/image-storage.js';
import { randomUUID } from 'crypto';
import { Product } from '../generated/prisma/client.js';
import { CategoryResponseDto } from '../category/dto/response/category-response.dto.js';
import { ProductResponseDto } from './dto/response/product-response.dto.js';
import { RemoveResponseDto } from '../common/dto/response/remove-response.dto.js';

@Injectable()
export class ProductService {
  private readonly logger = new Logger(ProductService.name);

  constructor(
    private readonly categoryService: CategoryService,
    private readonly prismaService: PrismaService,
    private readonly imageStorage: ImageStorage,
  ) {}

  // The only types we accept, and the extension we choose for each — never the client's filename
  private readonly IMAGE_EXTENSIONS = new Map([
    ['image/jpeg', 'jpg'],
    ['image/png', 'png'],
    ['image/webp', 'webp'],
  ]);

  async findAll(): Promise<ProductResponseDto[]> {
    const data = await this.prismaService.product.findMany({
      include: {
        category: true,
      },
    });

    return data.map((it) => this.toResponse(it));
  }

  async getEntity(id: number) {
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

  async findOne(id: number): Promise<ProductResponseDto> {
    return this.toResponse(await this.getEntity(id));
  }

  async create(dto: CreateProductDto): Promise<ProductResponseDto> {
    await this.categoryService.findOne(dto.categoryId);

    const createdProduct = await this.prismaService.product.create({
      data: dto,
      include: {
        category: true,
      },
    });

    return this.toResponse(createdProduct);
  }

  async update(id: number, dto: UpdateProductDto): Promise<ProductResponseDto> {
    await this.getEntity(id);
    if (dto.categoryId !== undefined) {
      await this.categoryService.findOne(dto.categoryId);
    }

    const updatedProduct = await this.prismaService.product.update({
      where: { id },
      data: dto,
      include: {
        category: true,
      },
    });
    return this.toResponse(updatedProduct);
  }

  async remove(id: number): Promise<RemoveResponseDto> {
    const product = await this.getEntity(id);
    await this.prismaService.product.delete({
      where: {
        id,
      },
    });
    await this.deleteImageQuietly(product.imageKey); // don't strand the file in the bucket
    return RemoveResponseDto.from(true);
  }

  async uploadImage(
    id: number,
    contentType: string,
    content: Buffer,
  ): Promise<ProductResponseDto> {
    const extension = this.IMAGE_EXTENSIONS.get(contentType);
    if (!extension) {
      throw new BadRequestException('Image must be a JPEG, PNG or WebP file');
    }
    if (content.length === 0) {
      throw new BadRequestException('Image file is empty');
    }
    const previousKey = (await this.getEntity(id)).imageKey;

    const key = `products/${id}/${randomUUID()}.${extension}`;
    await this.imageStorage.put(key, content, contentType);
    const updated = await this.prismaService.product.update({
      where: { id },
      data: { imageKey: key },
      include: { category: true },
    });

    await this.deleteImageQuietly(previousKey); // replacing an image must not leave the old file behind
    return this.toResponse(updated);
  }

  async removeImage(id: number): Promise<void> {
    const key = (await this.getEntity(id)).imageKey;
    await this.prismaService.product.update({
      where: { id },
      data: { imageKey: null },
    });
    await this.deleteImageQuietly(key);
  }

  private toResponse(
    product: Product & { category?: CategoryResponseDto },
  ): ProductResponseDto {
    return ProductResponseDto.fromEntity(
      product,
      product.imageKey ? this.imageStorage.urlFor(product.imageKey) : null,
    );
  }

  // The bucket and the database can't share a transaction, so a failed delete must not
  // undo the database change — at worst an orphaned file is left behind.
  private async deleteImageQuietly(key: string | null): Promise<void> {
    if (!key) {
      return;
    }
    try {
      await this.imageStorage.delete(key);
    } catch (error) {
      this.logger.warn(
        `Could not delete image ${key}: ${(error as Error).message}`,
      );
    }
  }
}
