import { AdminService } from './admin.service';
export declare class AdminController {
    private readonly adminService;
    constructor(adminService: AdminService);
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
    updateProduct(id: string, data: any): Promise<{
        id: string;
        name: import("@prisma/client/runtime/library").JsonValue;
        description: import("@prisma/client/runtime/library").JsonValue;
        price: import("@prisma/client/runtime/library").Decimal;
        discountPrice: import("@prisma/client/runtime/library").Decimal | null;
        quantity: number;
        isAvailable: boolean;
        requestsCount: number;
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
    applyOrder(id: string): Promise<{
        id: string;
        userId: string;
        total: import("@prisma/client/runtime/library").Decimal;
        phone: string;
        status: string;
        createdAt: Date;
    }>;
    importProducts(file: Express.Multer.File): Promise<{
        message: string;
    }>;
}
