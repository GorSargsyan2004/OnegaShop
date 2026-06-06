import { PrismaService } from '../prisma.service';
export declare class OrderService {
    private prisma;
    constructor(prisma: PrismaService);
    createOrder(userId: string, data: any): Promise<{
        id: string;
        userId: string;
        total: import("@prisma/client/runtime/library").Decimal;
        phone: string;
        status: string;
        createdAt: Date;
    }>;
    getUserOrders(userId: string): Promise<({
        items: ({
            product: {
                id: string;
                name: import("@prisma/client/runtime/library").JsonValue;
                description: import("@prisma/client/runtime/library").JsonValue;
                price: import("@prisma/client/runtime/library").Decimal;
                discountPrice: import("@prisma/client/runtime/library").Decimal | null;
                quantity: number;
                isAvailable: boolean;
                requestsCount: number;
            };
        } & {
            id: string;
            price: import("@prisma/client/runtime/library").Decimal;
            quantity: number;
            orderId: string;
            productId: string;
        })[];
    } & {
        id: string;
        userId: string;
        total: import("@prisma/client/runtime/library").Decimal;
        phone: string;
        status: string;
        createdAt: Date;
    })[]>;
}
