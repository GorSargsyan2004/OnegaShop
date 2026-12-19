import { Injectable, BadRequestException, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import * as ExcelJS from 'exceljs';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import { Readable } from 'stream';
import {
  CreateProductDto,
  UpdateProductDto,
  CreateCollectionDto,
  UpdateCollectionDto,
  CreateBlogDto,
  UpdateBlogDto,
  isSafeMediaReference,
} from './dto/admin.dto';

const MAX_IMPORT_ROWS = 1000;

const ALLOWED_IMAGE_MIMES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

function detectImageType(buffer: Buffer): { mime: string; ext: string } | null {
  if (buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: 'image/jpeg', ext: '.jpg' };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mime: 'image/png', ext: '.png' };
  }
  // GIF: GIF87a / GIF89a
  if (
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x38 &&
    (buffer[4] === 0x37 || buffer[4] === 0x39) &&
    buffer[5] === 0x61
  ) {
    return { mime: 'image/gif', ext: '.gif' };
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { mime: 'image/webp', ext: '.webp' };
  }
  return null;
}

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  async getProducts() {
    const products = await this.prisma.product.findMany({
      orderBy: { id: 'desc' },
      include: { _count: { select: { likedBy: true } } },
    });
    return products.map(({ _count, ...rest }) => ({
      ...rest,
      likesCount: _count?.likedBy ?? 0,
    }));
  }

  async createProduct(data: CreateProductDto) {
    const roundedPrice = Math.round(data.price);
    const normalizedDiscount =
      data.discountPrice !== null && data.discountPrice !== undefined && data.discountPrice > 0
        ? data.discountPrice
        : null;

    if (normalizedDiscount !== null && normalizedDiscount >= roundedPrice) {
      throw new BadRequestException('Discount price must be lower than the regular price.');
    }

    const productPayload = {
      name: data.name,
      description: data.description ?? null,
      price: roundedPrice,
      discountPrice: normalizedDiscount,
      quantity: data.quantity,
      isAvailable: data.isAvailable ?? true,
      category: data.category,
      subcategory1: data.subcategory1,
      subcategory2: data.subcategory2 || null,
      brand: data.brand || null,
      isNew: data.isNew ?? false,
      image: data.image || null,
    };

    if (data.id !== undefined) {
      try {
        return await this.prisma.product.create({
          data: { id: data.id, ...productPayload },
        });
      } catch (err: any) {
        if (err?.code === 'P2002') {
          throw new ConflictException(`Product ID ${data.id} already exists.`);
        }
        throw err;
      }
    }

    // Generate a 5-digit random ID with bounded retries on P2002 collision
    for (let attempt = 0; attempt < 25; attempt++) {
      const candidateId = crypto.randomInt(10000, 100000);
      try {
        return await this.prisma.product.create({
          data: { id: candidateId, ...productPayload },
        });
      } catch (err: any) {
        if (err?.code === 'P2002') {
          continue;
        }
        throw err;
      }
    }

    throw new ConflictException('Could not generate a unique product ID. Please specify one manually.');
  }

  async updateProduct(id: number, data: UpdateProductDto) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) {
      throw new NotFoundException(`Product ${id} not found`);
    }

    const effectivePrice =
      data.price !== undefined ? Math.round(data.price) : product.price;
    const nextDiscount =
      data.discountPrice !== undefined
        ? data.discountPrice !== null && data.discountPrice > 0
          ? data.discountPrice
          : null
        : product.discountPrice !== null
          ? Number(product.discountPrice)
          : null;

    if (nextDiscount !== null && nextDiscount >= effectivePrice) {
      throw new BadRequestException('Discount price must be lower than the regular price.');
    }

    return this.prisma.product.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.price !== undefined ? { price: effectivePrice } : {}),
        ...(data.discountPrice !== undefined ? { discountPrice: nextDiscount } : {}),
        ...(data.quantity !== undefined ? { quantity: data.quantity } : {}),
        ...(data.isAvailable !== undefined ? { isAvailable: data.isAvailable } : {}),
        ...(data.category !== undefined ? { category: data.category } : {}),
        ...(data.subcategory1 !== undefined ? { subcategory1: data.subcategory1 } : {}),
        ...(data.subcategory2 !== undefined ? { subcategory2: data.subcategory2 || null } : {}),
        ...(data.brand !== undefined ? { brand: data.brand || null } : {}),
        ...(data.isNew !== undefined ? { isNew: data.isNew } : {}),
        ...(data.image !== undefined ? { image: data.image || null } : {}),
      },
    });
  }

  async importProducts(file: Express.Multer.File) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (ext !== '.xlsx' && ext !== '.csv') {
      throw new BadRequestException('Only .xlsx and .csv files are supported');
    }

    try {
      const workbook = new ExcelJS.Workbook();
      if (ext === '.csv') {
        await workbook.csv.read(Readable.from(file.buffer));
      } else {
        await workbook.xlsx.load(file.buffer as any);
      }

      const worksheet = workbook.worksheets[0];
      if (!worksheet || worksheet.rowCount < 2) {
        throw new BadRequestException('File is empty');
      }

      const headerRow = worksheet.getRow(1);
      const headers: string[] = [];
      headerRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        headers[colNumber] = String(cell.value ?? '').trim().toLowerCase();
      });

      const rows: Array<{ rowNum: number; data: Record<string, any> }> = [];
      worksheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
        if (rowNumber === 1) return;
        const record: Record<string, any> = {};
        row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
          const key = headers[colNumber];
          if (key) {
            record[key] = cell.value;
          }
        });
        if (Object.keys(record).length > 0) {
          rows.push({ rowNum: rowNumber, data: record });
        }
      });

      if (rows.length === 0) {
        throw new BadRequestException('File contains no product rows');
      }
      if (rows.length > MAX_IMPORT_ROWS) {
        throw new BadRequestException(
          `Spreadsheet exceeds the maximum of ${MAX_IMPORT_ROWS} rows per import.`,
        );
      }

      // Pre-fetch existing IDs in a single query to avoid N+1 DB lookups
      const existingProducts = await this.prisma.product.findMany({ select: { id: true } });
      const usedIds = new Set<number>(existingProducts.map((p) => p.id));

      const productsToCreate: any[] = [];

      for (const { rowNum, data: row } of rows) {
        if (!row.name || !row.category || !row.subcategory1 || row.price === undefined || row.price === null || row.price === '') {
          throw new BadRequestException(`Missing required fields at row ${rowNum}`);
        }

        const parsedPrice = parseInt(String(row.price), 10);
        if (isNaN(parsedPrice) || parsedPrice < 0) {
          throw new BadRequestException(`Invalid price at row ${rowNum}`);
        }

        const parsedQty =
          row.quantity !== undefined && row.quantity !== null && row.quantity !== ''
            ? parseInt(String(row.quantity), 10)
            : 0;
        if (isNaN(parsedQty) || parsedQty < 0) {
          throw new BadRequestException(`Invalid quantity at row ${rowNum}`);
        }

        let productId: number;
        if (row.id !== undefined && row.id !== null && row.id !== '') {
          productId = parseInt(String(row.id), 10);
          if (isNaN(productId) || productId <= 0) {
            throw new BadRequestException(`Invalid ID at row ${rowNum}`);
          }
          if (usedIds.has(productId)) {
            throw new ConflictException(`Product ID ${productId} already exists (row ${rowNum}).`);
          }
          usedIds.add(productId);
        } else {
          let candidateId = 0;
          let found = false;
          for (let attempt = 0; attempt < 50; attempt++) {
            candidateId = crypto.randomInt(10000, 100000);
            if (!usedIds.has(candidateId)) {
              found = true;
              break;
            }
          }
          if (!found) {
            throw new ConflictException(`Unable to generate unique ID at row ${rowNum}`);
          }
          productId = candidateId;
          usedIds.add(productId);
        }

        let nameObj: any = row.name;
        if (typeof nameObj === 'string') {
          try {
            const parsed = JSON.parse(nameObj);
            nameObj = typeof parsed === 'object' && parsed !== null ? parsed : { en: nameObj };
          } catch {
            nameObj = { en: nameObj };
          }
        } else if (typeof nameObj !== 'object') {
          nameObj = { en: String(nameObj) };
        }

        let descObj: any = row.description;
        if (typeof descObj === 'string') {
          try {
            const parsed = JSON.parse(descObj);
            descObj = typeof parsed === 'object' && parsed !== null ? parsed : { en: descObj };
          } catch {
            descObj = { en: descObj };
          }
        } else if (descObj !== undefined && descObj !== null && typeof descObj !== 'object') {
          descObj = { en: String(descObj) };
        }

        const rawImage = row.image ? String(row.image).trim() : null;
        if (rawImage && !isSafeMediaReference(rawImage)) {
          throw new BadRequestException(
            `Invalid image reference at row ${rowNum}. Use /uploads/..., http(s)://..., or a short emoji.`,
          );
        }

        productsToCreate.push({
          id: productId,
          name: nameObj,
          description: descObj || null,
          price: parsedPrice,
          quantity: parsedQty,
          category: String(row.category).trim(),
          subcategory1: String(row.subcategory1).trim(),
          subcategory2: row.subcategory2 ? String(row.subcategory2).trim() : null,
          brand: row.brand ? String(row.brand).trim() : null,
          isNew: row.new === true || String(row.new).toLowerCase() === 'true' || row.new === 1,
          image: rawImage,
        });
      }

      await this.prisma.$transaction(
        productsToCreate.map((p) => this.prisma.product.create({ data: p })),
      );

      return { message: `Successfully imported ${productsToCreate.length} products.` };
    } catch (error: any) {
      if (error instanceof ConflictException || error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException('Failed to parse spreadsheet file');
    }
  }

  async getOrders() {
    return this.prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                image: true,
                price: true,
              },
            },
          },
        },
      },
    });
  }

  async applyOrder(orderId: string) {
    return this.prisma.$transaction(async (tx) => {
      // 1. Atomically transition PENDING -> APPLIED to prevent double-apply races
      const transitioned = await tx.order.updateMany({
        where: { id: orderId, status: 'PENDING' },
        data: { status: 'APPLIED' },
      });

      if (transitioned.count === 0) {
        const existing = await tx.order.findUnique({ where: { id: orderId } });
        if (!existing) {
          throw new NotFoundException(`Order ${orderId} not found`);
        }
        throw new BadRequestException(`Order ${orderId} is already ${existing.status}`);
      }

      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: { items: true },
      });

      if (!order) {
        throw new NotFoundException(`Order ${orderId} not found`);
      }

      // 2. Atomically verify and deduct stock for each item
      for (const item of order.items) {
        if (item.quantity <= 0) {
          throw new BadRequestException(`Invalid item quantity for product ${item.productId}`);
        }

        const updated = await tx.product.updateMany({
          where: {
            id: item.productId,
            quantity: { gte: item.quantity },
          },
          data: {
            quantity: { decrement: item.quantity },
          },
        });

        if (updated.count === 0) {
          const product = await tx.product.findUnique({ where: { id: item.productId } });
          if (!product) {
            throw new NotFoundException(`Product ${item.productId} not found`);
          }
          throw new BadRequestException(`Insufficient stock for product ${product.id}`);
        }
      }

      return order;
    });
  }

  async cancelOrder(orderId: string) {
    const transitioned = await this.prisma.order.updateMany({
      where: { id: orderId, status: 'PENDING' },
      data: { status: 'CANCELED' },
    });

    if (transitioned.count === 0) {
      const existing = await this.prisma.order.findUnique({ where: { id: orderId } });
      if (!existing) {
        throw new NotFoundException(`Order ${orderId} not found`);
      }
      throw new BadRequestException(`Order ${orderId} is already ${existing.status}`);
    }

    return this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        user: { select: { id: true, email: true, name: true } },
        items: {
          include: {
            product: { select: { id: true, name: true, image: true, price: true } },
          },
        },
      },
    });
  }

  async deleteProduct(id: number) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) {
      throw new NotFoundException(`Product ${id} not found`);
    }
    try {
      await this.prisma.product.delete({ where: { id } });
      return { success: true };
    } catch (err: any) {
      if (err?.code === 'P2003') {
        throw new ConflictException(
          'This product is linked to existing orders and cannot be permanently deleted. Deactivate it instead.',
        );
      }
      throw err;
    }
  }

  async uploadFile(file: Express.Multer.File) {
    if (!ALLOWED_IMAGE_MIMES[file.mimetype]) {
      throw new BadRequestException(
        'Unsupported file type. Only JPEG, PNG, WebP, and GIF images are allowed.',
      );
    }

    const detected = detectImageType(file.buffer);
    if (!detected || detected.mime !== file.mimetype) {
      throw new BadRequestException('File contents do not match a valid JPEG, PNG, WebP, or GIF image.');
    }

    const uploadsPath = path.join(process.cwd(), 'uploads');
    if (!fs.existsSync(uploadsPath)) {
      fs.mkdirSync(uploadsPath, { recursive: true });
    }

    // Use safe extension derived from validated magic bytes, never from originalname
    const filename = `${crypto.randomBytes(16).toString('hex')}${detected.ext}`;
    const filePath = path.join(uploadsPath, filename);

    fs.writeFileSync(filePath, file.buffer);

    return { url: `/uploads/${filename}` };
  }

  // Collections
  async getCollections() {
    return this.prisma.featuredCollection.findMany({
      include: { products: true },
    });
  }

  async createCollection(data: CreateCollectionDto) {
    try {
      return await this.prisma.featuredCollection.create({
        data: {
          title: data.title,
          handle: data.handle,
          products: data.productIds
            ? {
                connect: data.productIds.map((id: number) => ({ id })),
              }
            : undefined,
        },
        include: { products: true },
      });
    } catch (err: any) {
      if (err?.code === 'P2002') {
        throw new ConflictException(`A collection with handle "${data.handle}" already exists.`);
      }
      throw err;
    }
  }

  async updateCollection(id: string, data: UpdateCollectionDto) {
    try {
      return await this.prisma.featuredCollection.update({
        where: { id },
        data: {
          ...(data.title !== undefined ? { title: data.title } : {}),
          ...(data.handle !== undefined ? { handle: data.handle } : {}),
          products: data.productIds
            ? {
                set: data.productIds.map((pid: number) => ({ id: pid })),
              }
            : undefined,
        },
        include: { products: true },
      });
    } catch (err: any) {
      if (err?.code === 'P2002') {
        throw new ConflictException(`A collection with handle "${data.handle}" already exists.`);
      }
      throw err;
    }
  }

  async deleteCollection(id: string) {
    await this.prisma.featuredCollection.delete({ where: { id } });
    return { success: true };
  }

  // Blogs
  async getBlogs() {
    return this.prisma.blogPost.findMany({
      orderBy: { date: 'desc' },
    });
  }

  async createBlog(data: CreateBlogDto) {
    return this.prisma.blogPost.create({
      data: {
        title: data.title,
        subtitle: data.subtitle ?? null,
        content: data.content,
        date: data.date ? new Date(data.date) : undefined,
        images: data.images || [],
      },
    });
  }

  async updateBlog(id: string, data: UpdateBlogDto) {
    return this.prisma.blogPost.update({
      where: { id },
      data: {
        ...(data.title !== undefined ? { title: data.title } : {}),
        ...(data.subtitle !== undefined ? { subtitle: data.subtitle } : {}),
        ...(data.content !== undefined ? { content: data.content } : {}),
        ...(data.date !== undefined ? { date: new Date(data.date) } : {}),
        ...(data.images !== undefined ? { images: data.images } : {}),
      },
    });
  }

  async deleteBlog(id: string) {
    await this.prisma.blogPost.delete({ where: { id } });
    return { success: true };
  }
}
