import { PrismaService } from '../prisma.service';
export declare class ProductService {
    private prisma;
    constructor(prisma: PrismaService);
    getAllProducts(): Promise<{
        id: string;
        name: import("@prisma/client/runtime/library").JsonValue;
        description: import("@prisma/client/runtime/library").JsonValue;
        price: import("@prisma/client/runtime/library").Decimal;
        discountPrice: import("@prisma/client/runtime/library").Decimal | null;
        quantity: number;
        isAvailable: boolean;
        requestsCount: number;
    }[]>;
    getProductsByCategory(categoryName: string): Promise<{
        id: string;
        name: import("@prisma/client/runtime/library").JsonValue;
        description: import("@prisma/client/runtime/library").JsonValue;
        price: import("@prisma/client/runtime/library").Decimal;
        discountPrice: import("@prisma/client/runtime/library").Decimal | null;
        quantity: number;
        isAvailable: boolean;
        requestsCount: number;
    }[]>;
    getProductById(id: number): Promise<{
        id: string;
        name: import("@prisma/client/runtime/library").JsonValue;
        description: import("@prisma/client/runtime/library").JsonValue;
        price: import("@prisma/client/runtime/library").Decimal;
        discountPrice: import("@prisma/client/runtime/library").Decimal | null;
        quantity: number;
        isAvailable: boolean;
        requestsCount: number;
    }>;
    requestRestock(id: number): Promise<{
        id: string;
        name: import("@prisma/client/runtime/library").JsonValue;
        description: import("@prisma/client/runtime/library").JsonValue;
        price: import("@prisma/client/runtime/library").Decimal;
        discountPrice: import("@prisma/client/runtime/library").Decimal | null;
        quantity: number;
        isAvailable: boolean;
        requestsCount: number;
    }>;
}
