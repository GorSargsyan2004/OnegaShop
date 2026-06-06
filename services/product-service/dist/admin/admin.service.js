"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdminService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma.service");
const xlsx = __importStar(require("xlsx"));
let AdminService = class AdminService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async createProduct(data) {
        let productId = data.id ? parseInt(data.id, 10) : undefined;
        if (!productId || isNaN(productId)) {
            let uniqueId = 0;
            let exists = true;
            while (exists) {
                uniqueId = Math.floor(10000 + Math.random() * 90000);
                const check = await this.prisma.product.findUnique({ where: { id: uniqueId } });
                if (!check)
                    exists = false;
            }
            productId = uniqueId;
        }
        else {
            const existing = await this.prisma.product.findUnique({ where: { id: productId } });
            if (existing) {
                throw new common_1.ConflictException(`Product ID ${productId} already exists.`);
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
    async updateProduct(id, data) {
        const product = await this.prisma.product.findUnique({ where: { id } });
        if (!product) {
            throw new common_1.NotFoundException(`Product ${id} not found`);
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
    async importProducts(fileBuffer) {
        try {
            const workbook = xlsx.read(fileBuffer, { type: 'buffer' });
            const sheetName = workbook.SheetNames[0];
            const sheet = workbook.Sheets[sheetName];
            const rows = xlsx.utils.sheet_to_json(sheet);
            if (rows.length === 0) {
                throw new common_1.BadRequestException('File is empty');
            }
            const productsToCreate = [];
            const usedIds = new Set();
            for (const row of rows) {
                if (!row.name || !row.category || !row.subcategory1 || row.price === undefined) {
                    throw new common_1.BadRequestException(`Missing required fields in row: ${JSON.stringify(row)}`);
                }
                let productId = row.id;
                if (productId) {
                    productId = parseInt(productId, 10);
                    if (isNaN(productId)) {
                        throw new common_1.BadRequestException(`Invalid ID in row: ${JSON.stringify(row)}`);
                    }
                    const existing = await this.prisma.product.findUnique({ where: { id: productId } });
                    if (existing || usedIds.has(productId)) {
                        throw new common_1.ConflictException(`Product ID ${productId} already exists.`);
                    }
                    usedIds.add(productId);
                }
                else {
                    let uniqueId;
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
                    }
                    catch (e) {
                        nameObj = { en: nameObj };
                    }
                }
                let descObj = row.description;
                if (typeof descObj === 'string') {
                    try {
                        descObj = JSON.parse(descObj);
                    }
                    catch (e) {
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
            await this.prisma.$transaction(productsToCreate.map(p => this.prisma.product.create({ data: p })));
            return { message: `Successfully imported ${productsToCreate.length} products.` };
        }
        catch (error) {
            if (error instanceof common_1.ConflictException || error instanceof common_1.BadRequestException) {
                throw error;
            }
            throw new common_1.BadRequestException(`Failed to parse file: ${error.message}`);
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
    async applyOrder(orderId) {
        return this.prisma.$transaction(async (tx) => {
            const order = await tx.order.findUnique({
                where: { id: orderId },
                include: { items: true },
            });
            if (!order) {
                throw new common_1.NotFoundException(`Order ${orderId} not found`);
            }
            if (order.status !== 'PENDING') {
                throw new common_1.BadRequestException(`Order ${orderId} is already ${order.status}`);
            }
            for (const item of order.items) {
                const product = await tx.product.findUnique({ where: { id: item.productId } });
                if (!product) {
                    throw new common_1.NotFoundException(`Product ${item.productId} not found`);
                }
                if (product.quantity < item.quantity) {
                    throw new common_1.BadRequestException(`Insufficient stock for product ${product.id}`);
                }
                await tx.product.update({
                    where: { id: product.id },
                    data: {
                        quantity: {
                            decrement: item.quantity,
                        },
                    },
                });
            }
            return tx.order.update({
                where: { id: orderId },
                data: { status: 'APPLIED' },
            });
        });
    }
};
exports.AdminService = AdminService;
exports.AdminService = AdminService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], AdminService);
//# sourceMappingURL=admin.service.js.map