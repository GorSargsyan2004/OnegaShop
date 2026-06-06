import { Injectable, BadRequestException, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import * as xlsx from 'xlsx';

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  async createProduct(data: any) {
    let productId = data.id ? parseInt(data.id, 10) : undefined;
    
    if (!productId || isNaN(productId)) {
        let uniqueId: number = 0;
        let exists = true;
        while (exists) {
            uniqueId = Math.floor(10000 + Math.random() * 90000);
            const check = await this.prisma.product.findUnique({ where: { id: uniqueId } });
            if (!check) exists = false;
        }
        productId = uniqueId;
    } else {
        const existing = await this.prisma.product.findUnique({ where: { id: productId } });
        if (existing) {
             throw new ConflictException(`Product ID ${productId} already exists.`);
        }
    }

    return this.prisma.product.create({
      data: {
        id: productId,
        name: data.name,
        description: data.description,
        price: data.price,
        discountPrice: data.discountPrice,
        quantity: data.quantity,
        isAvailable: data.isAvailable ?? true,
        category: data.category,
        subcategory1: data.subcategory1,
        subcategory2: data.subcategory2 || null,
        brand: data.brand || null,
        isNew: data.isNew || false,
        image: data.image || null,
      },
    });
  }

  async updateProduct(id: number, data: any) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) {
      throw new NotFoundException(`Product ${id} not found`);
    }

    return this.prisma.product.update({
      where: { id },
      data: {
        name: data.name,
        description: data.description,
        price: data.price,
        discountPrice: data.discountPrice,
        quantity: data.quantity,
        isAvailable: data.isAvailable ?? true,
        category: data.category,
        subcategory1: data.subcategory1,
        subcategory2: data.subcategory2 || null,
        brand: data.brand || null,
        isNew: data.isNew || false,
        image: data.image || null,
      },
    });
  }

  async importProducts(fileBuffer: Buffer) {
    try {
      const workbook = xlsx.read(fileBuffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      const rows: any[] = xlsx.utils.sheet_to_json(sheet);

      if (rows.length === 0) {
        throw new BadRequestException('File is empty');
      }

      const productsToCreate = [];
      const usedIds = new Set<number>();

      for (const row of rows) {
        if (!row.name || !row.category || !row.subcategory1 || row.price === undefined) {
          throw new BadRequestException(`Missing required fields in row: ${JSON.stringify(row)}`);
        }

        let productId = row.id;

        if (productId) {
          productId = parseInt(productId, 10);
          if (isNaN(productId)) {
             throw new BadRequestException(`Invalid ID in row: ${JSON.stringify(row)}`);
          }
          const existing = await this.prisma.product.findUnique({ where: { id: productId } });
          if (existing || usedIds.has(productId)) {
             throw new ConflictException(`Product ID ${productId} already exists.`);
          }
          usedIds.add(productId);
        } else {
          let uniqueId: number;
          let exists = true;
          while (exists) {
            uniqueId = Math.floor(10000 + Math.random() * 90000);
            const check = await this.prisma.product.findUnique({ where: { id: uniqueId } });
            if (!check && !usedIds.has(uniqueId)) {
              exists = false;
            }
          }
          productId = uniqueId;
          usedIds.add(productId);
        }

        let nameObj = row.name;
        if (typeof nameObj === 'string') {
          try {
            nameObj = JSON.parse(nameObj);
          } catch (e) {
            nameObj = { en: nameObj };
          }
        }

        let descObj = row.description;
        if (typeof descObj === 'string') {
          try {
            descObj = JSON.parse(descObj);
          } catch (e) {
            descObj = { en: descObj };
          }
        }

        productsToCreate.push({
          id: productId,
          name: nameObj,
          description: descObj || null,
          price: parseInt(row.price, 10),
          quantity: row.quantity !== undefined ? parseInt(row.quantity, 10) : 0,
          category: row.category,
          subcategory1: row.subcategory1,
          subcategory2: row.subcategory2 || null,
          brand: row.brand || null,
          isNew: row.new === true || row.new === 'true' || row.new === 1,
          image: row.image || null,
        });
      }

      await this.prisma.$transaction(
        productsToCreate.map(p => this.prisma.product.create({ data: p }))
      );

      return { message: `Successfully imported ${productsToCreate.length} products.` };
    } catch (error) {
      if (error instanceof ConflictException || error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException(`Failed to parse file: ${error.message}`);
    }
  }

  async getOrders() {
    return this.prisma.order.findMany({
      orderBy: { createdAt: 'asc' },
      include: {
        items: true,
      },
    });
  }

  async applyOrder(orderId: string) {
    return this.prisma.$transaction(async (tx) => {
      // 1. Find the order
      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: { items: true },
      });

      if (!order) {
        throw new NotFoundException(`Order ${orderId} not found`);
      }

      if (order.status !== 'PENDING') {
        throw new BadRequestException(`Order ${orderId} is already ${order.status}`);
      }

      // 2. Deduct stock for each item
      for (const item of order.items) {
        const product = await tx.product.findUnique({ where: { id: item.productId } });
        
        if (!product) {
          throw new NotFoundException(`Product ${item.productId} not found`);
        }

        if (product.quantity < item.quantity) {
          throw new BadRequestException(`Insufficient stock for product ${product.id}`);
        }

        await tx.product.update({
          where: { id: product.id },
          data: {
            quantity: {
              decrement: item.quantity,
            },
            // Auto-disable if stock reaches 0? Let's just deduct for now
          },
        });
      }

      // 3. Update order status
      return tx.order.update({
        where: { id: orderId },
        data: { status: 'APPLIED' },
      });
    });
  }
}
