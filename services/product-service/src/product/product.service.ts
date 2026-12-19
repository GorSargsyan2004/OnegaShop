import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class ProductService {
  constructor(private prisma: PrismaService) {}

  async getAllProducts() {
    return this.prisma.product.findMany();
  }

  async getProductsByCategory(categoryName: string) {
    return this.prisma.product.findMany({
      where: {
        category: categoryName,
      },
    });
  }

  async getProductById(id: number) {
    return this.prisma.product.findUnique({
      where: { id },
    });
  }

  async getBlogs() {
    return this.prisma.blogPost.findMany({
      orderBy: { date: 'desc' }
    });
  }

  async getCollections() {
    return this.prisma.featuredCollection.findMany({
      include: { products: true }
    });
  }

  async requestRestock(id: number) {
    return this.prisma.product.update({
      where: { id },
      data: {
        requestsCount: {
          increment: 1,
        },
      },
    });
  }
}
