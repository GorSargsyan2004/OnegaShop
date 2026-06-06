import { OrderService } from './order.service';
export declare class OrderController {
    private readonly orderService;
    constructor(orderService: OrderService);
    createOrder(req: any, body: any): Promise<{
        id: string;
        userId: string;
        total: import("@prisma/client/runtime/library").Decimal;
        phone: string;
        status: string;
        createdAt: Date;
    }>;
    getMyOrders(req: any): Promise<({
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
