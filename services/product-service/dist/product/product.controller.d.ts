import { ProductService } from './product.service';
export declare class ProductController {
    private readonly productService;
    constructor(productService: ProductService);
    handleOrderCreated(data: any): void;
    getProducts(categoryId?: string): Promise<{
        id: string;
        name: import("@prisma/client/runtime/library").JsonValue;
        description: import("@prisma/client/runtime/library").JsonValue;
        price: import("@prisma/client/runtime/library").Decimal;
        discountPrice: import("@prisma/client/runtime/library").Decimal | null;
        quantity: number;
        isAvailable: boolean;
        requestsCount: number;
    }[]>;
    getProductById(id: string): Promise<{
        id: string;
        name: import("@prisma/client/runtime/library").JsonValue;
        description: import("@prisma/client/runtime/library").JsonValue;
        price: import("@prisma/client/runtime/library").Decimal;
        discountPrice: import("@prisma/client/runtime/library").Decimal | null;
        quantity: number;
        isAvailable: boolean;
        requestsCount: number;
    }>;
    requestRestock(id: string): Promise<{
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
