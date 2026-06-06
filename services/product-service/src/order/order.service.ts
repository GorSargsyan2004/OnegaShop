import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class OrderService {
  constructor(private prisma: PrismaService) {}

  async createOrder(userId: string, data: any) {
    const { items, phone, total } = data;

    if (!items || !items.length) {
      throw new BadRequestException('Order must contain at least one item');
    }
    
    if (!phone) {
      throw new BadRequestException('Phone number is required');
    }

    // We use a transaction to ensure all items are valid and the order is fully created
    return this.prisma.$transaction(async (tx) => {
      // Create the order
      const order = await tx.order.create({
        data: {
          userId,
          phone,
          total,
          status: 'PENDING',
        }
      });

      // Fetch products to ensure they exist and to record the historical price
      const productIds = items.map((i: any) => i.productId);
      const products = await tx.product.findMany({
        where: { id: { in: productIds } }
      });

      const productMap = new Map(products.map(p => [p.id, p]));

      // Create order items
      const orderItemsData = items.map((item: any) => {
        const p = productMap.get(item.productId);
        if (!p) {
          throw new BadRequestException(`Product ${item.productId} not found`);
        }
        
        // Use discountPrice if available, else standard price
        const activePrice = p.discountPrice ?? p.price;

        return {
          orderId: order.id,
          productId: p.id,
          quantity: item.quantity,
          price: activePrice
        };
      });

      await tx.orderItem.createMany({
        data: orderItemsData
      });

      return order;
    });
  }

  async getUserOrders(userId: string) {
    return this.prisma.order.findMany({
      where: { userId },
      include: {
        items: {
          include: {
            product: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
  }
}
