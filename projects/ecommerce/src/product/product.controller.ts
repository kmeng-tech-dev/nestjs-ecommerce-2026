import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseFilePipe,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { ProductService } from './product.service.js';
import { CreateProductDto } from './dto/create-product.dto.js';
import { UpdateProductDto } from './dto/update-product.dto.js';
import { ProductResponseDto } from './dto/response/product-response.dto.js';
import { RemoveResponseDto } from '../common/dto/response/remove-response.dto.js';
import { FileInterceptor } from '@nestjs/platform-express';

@Controller('product')
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  @Get()
  findAll(): Promise<ProductResponseDto[]> {
    return this.productService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Promise<ProductResponseDto> {
    return this.productService.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateProductDto): Promise<ProductResponseDto> {
    return this.productService.create(dto);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProductDto,
  ): Promise<ProductResponseDto> {
    return this.productService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number): Promise<RemoveResponseDto> {
    return this.productService.remove(id);
  }

  @Put(':id/image')
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: 2 * 1024 * 1024 } }), // 2 MB
  )
  uploadImage(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile(new ParseFilePipe()) file: Express.Multer.File,
  ): Promise<ProductResponseDto> {
    return this.productService.uploadImage(id, file.mimetype, file.buffer);
  }

  @Delete(':id/image')
  @HttpCode(204)
  removeImage(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.productService.removeImage(id);
  }
}
