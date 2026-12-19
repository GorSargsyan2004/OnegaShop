import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class ProductService {
  constructor(private prisma: PrismaService) {}

  private mapProductLikes<T extends { _count?: { likedBy?: number } }>(product: T) {
    const { _count, ...rest } = product;
    return {
      ...rest,
      likesCount: _count?.likedBy ?? 0,
    };
  }

  async getAllProducts() {
    const products = await this.prisma.product.findMany({
      include: { _count: { select: { likedBy: true } } },
    });
    return products.map((p) => this.mapProductLikes(p));
  }

  async getProductsByCategory(categoryName: string) {
    const products = await this.prisma.product.findMany({
      where: {
        category: categoryName,
      },
      include: { _count: { select: { likedBy: true } } },
    });
    return products.map((p) => this.mapProductLikes(p));
  }

  async getProductById(id: number) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: { _count: { select: { likedBy: true } } },
    });
    return product ? this.mapProductLikes(product) : null;
  }

  async getBlogs() {
    return this.prisma.blogPost.findMany({
      orderBy: { date: 'desc' },
    });
  }

  async getCollections() {
    const collections = await this.prisma.featuredCollection.findMany({
      include: {
        products: {
          include: { _count: { select: { likedBy: true } } },
        },
      },
    });
    return collections.map((col) => ({
      ...col,
      products: col.products.map((p) => this.mapProductLikes(p)),
    }));
  }

  async toggleLike(productId: number, userId: string) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: {
        id: true,
        likedBy: { where: { id: userId }, select: { id: true } },
      },
    });

    if (!product) {
      throw new NotFoundException(`Product ${productId} not found`);
    }

    const alreadyLiked = product.likedBy.length > 0;
    const updated = await this.prisma.product.update({
      where: { id: productId },
      data: {
        likedBy: alreadyLiked
          ? { disconnect: { id: userId } }
          : { connect: { id: userId } },
      },
      include: { _count: { select: { likedBy: true } } },
    });

    return {
      liked: !alreadyLiked,
      likesCount: updated._count?.likedBy ?? 0,
    };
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
