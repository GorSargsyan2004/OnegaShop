import { PrismaService } from '../prisma.service';
export declare class AdminService {
    private prisma;
    constructor(prisma: PrismaService);
    createProduct(data: any): Promise<{
        id: string;
        name: import("@prisma/client/runtime/library").JsonValue;
        description: import("@prisma/client/runtime/library").JsonValue;
        price: import("@prisma/client/runtime/library").Decimal;
        discountPrice: import("@prisma/client/runtime/library").Decimal | null;
        quantity: number;
        isAvailable: boolean;
        requestsCount: number;
    }>;
    updateProduct(id: number, data: any): Promise<{
        id: string;
        name: import("@prisma/client/runtime/library").JsonValue;
        description: import("@prisma/client/runtime/library").JsonValue;
        price: import("@prisma/client/runtime/library").Decimal;
        discountPrice: import("@prisma/client/runtime/library").Decimal | null;
        quantity: number;
        isAvailable: boolean;
        requestsCount: number;
    }>;
    importProducts(fileBuffer: Buffer): Promise<{
        message: string;
    }>;
    getOrders(): Promise<({
        items: {
            id: string;
            price: import("@prisma/client/runtime/library").Decimal;
            quantity: number;
            orderId: string;
            productId: string;
        }[];
    } & {
        id: string;
        userId: string;
        total: import("@prisma/client/runtime/library").Decimal;
        phone: string;
        status: string;
        createdAt: Date;
    })[]>;
    applyOrder(orderId: string): Promise<{
        id: string;
        userId: string;
        total: import("@prisma/client/runtime/library").Decimal;
        phone: string;
        status: string;
        createdAt: Date;
    }>;
}
