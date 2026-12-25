import {
  Injectable,
  Logger,
  OnModuleInit,
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import {
  DEFAULT_BRAND_GROUPS_SEED,
  DEFAULT_CATEGORIES_SEED,
  SeedCategoryNode,
} from './default-categories.seed';
import {
  CreateCategoryDto,
  UpdateCategoryDto,
  ReorderCategoriesDto,
  CreateBrandGroupDto,
  UpdateBrandGroupDto,
  SaveBrandsMenuDto,
} from './dto/category.dto';
import {
  normalizeCategoryId as staticNormalizeCategoryId,
  normalizeSubcategoryId as staticNormalizeSubcategoryId,
} from '../admin/category-normalizer';

export interface LocalizedName {
  en: string;
  ru: string;
  arm: string;
}

export interface CategoryTreeNode {
  id: string;
  parentId: string | null;
  name: LocalizedName;
  sortOrder: number;
  isVisible: boolean;
  productCount?: number;
  subcategories: CategoryTreeNode[];
}

export interface CatalogBrandOption {
  brandName: string;
  productCount: number;
  inStockCount: number;
  isVisible: boolean;
  groupId: string | null;
  sortOrder: number;
}

const SLUG_RE = /^[a-z0-9][a-z0-9_-]{0,79}$/;

export function slugifyCategoryId(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
}

export function normalizeLocalizedName(input: {
  en: string;
  ru?: string;
  arm?: string;
}): LocalizedName {
  const en = (input.en || '').trim();
  const ru = (input.ru || '').trim() || en;
  const arm = (input.arm || '').trim() || en;
  if (!en) {
    throw new BadRequestException('English category name is required.');
  }
  return { en, ru, arm };
}

function parseJsonName(raw: any, fallbackId: string): LocalizedName {
  if (raw && typeof raw === 'object') {
    const en = String(raw.en || raw.arm || raw.ru || fallbackId).trim() || fallbackId;
    return {
      en,
      ru: String(raw.ru || en).trim() || en,
      arm: String(raw.arm || en).trim() || en,
    };
  }
  return { en: fallbackId, ru: fallbackId, arm: fallbackId };
}

function buildTree(
  rows: Array<{
    id: string;
    parentId: string | null;
    name: any;
    sortOrder: number;
    isVisible: boolean;
  }>,
  options: { onlyVisible: boolean; countsByNodeId?: Map<string, number> },
): CategoryTreeNode[] {
  const filtered = options.onlyVisible ? rows.filter((r) => r.isVisible) : rows;
  const byParent = new Map<string | null, typeof filtered>();

  for (const row of filtered) {
    const key = row.parentId ?? null;
    const list = byParent.get(key) || [];
    list.push(row);
    byParent.set(key, list);
  }

  for (const list of byParent.values()) {
    list.sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id));
  }

  const buildBranch = (parentId: string | null, depth: number): CategoryTreeNode[] => {
    if (depth > 3) return [];
    const list = byParent.get(parentId) || [];
    return list.map((row) => ({
      id: row.id,
      parentId: row.parentId,
      name: parseJsonName(row.name, row.id),
      sortOrder: row.sortOrder,
      isVisible: row.isVisible,
      ...(options.countsByNodeId !== undefined
        ? { productCount: options.countsByNodeId.get(row.id) ?? 0 }
        : {}),
      subcategories: buildBranch(row.id, depth + 1),
    }));
  };

  return buildBranch(null, 1);
}

@Injectable()
export class CategoryService implements OnModuleInit {
  private readonly logger = new Logger(CategoryService.name);
  private seedPromise: Promise<void> | null = null;

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    try {
      await this.ensureSeeded();
    } catch (err: any) {
      this.logger.warn(`Deferred category seeding: ${err?.message || err}`);
    }
  }

  async ensureSeeded(): Promise<void> {
    if (!this.seedPromise) {
      this.seedPromise = this.runSeedIfEmpty().catch((err) => {
        this.seedPromise = null;
        throw err;
      });
    }
    return this.seedPromise;
  }

  private async runSeedIfEmpty(): Promise<void> {
    const existingCount = await this.prisma.category.count();
    if (existingCount === 0) {
      this.logger.log('Seeding default 3-level category taxonomy into PostgreSQL...');
      const flatRows: Array<{
        id: string;
        parentId: string | null;
        name: LocalizedName;
        sortOrder: number;
        isVisible: boolean;
      }> = [];

      const flatten = (nodes: SeedCategoryNode[], parentId: string | null) => {
        nodes.forEach((node, idx) => {
          flatRows.push({
            id: node.id,
            parentId,
            name: node.name,
            sortOrder: idx,
            isVisible: true,
          });
          if (node.subcategories?.length) {
            flatten(node.subcategories, node.id);
          }
        });
      };

      flatten(DEFAULT_CATEGORIES_SEED, null);

      await this.prisma.$transaction(
        flatRows.map((row) =>
          this.prisma.category.upsert({
            where: { id: row.id },
            create: {
              ...row,
              name: row.name as any,
            },
            update: {},
          }),
        ),
      );
      this.logger.log(`Seeded ${flatRows.length} categories.`);
    }

    const groupCount = await this.prisma.brandMenuGroup.count();
    if (groupCount === 0) {
      await this.prisma.$transaction(
        DEFAULT_BRAND_GROUPS_SEED.map((g, idx) =>
          this.prisma.brandMenuGroup.upsert({
            where: { id: g.id },
            create: { id: g.id, name: g.name as any, sortOrder: idx, isVisible: true },
            update: {},
          }),
        ),
      );
    }

    // If BrandMenuEntry is empty, auto-enable distinct catalog brands (ungrouped flat list)
    const entryCount = await this.prisma.brandMenuEntry.count();
    if (entryCount === 0) {
      const products = await this.prisma.product.findMany({
        where: { brand: { not: null } },
        select: { brand: true },
      });
      const distinctBrands = Array.from(
        new Set(
          products
            .map((p) => (p.brand || '').trim())
            .filter(Boolean),
        ),
      ).sort((a, b) => a.localeCompare(b));

      if (distinctBrands.length > 0) {
        await this.prisma.brandMenuEntry.createMany({
          data: distinctBrands.map((brandName, idx) => ({
            brandName,
            groupId: null,
            sortOrder: idx,
            isVisible: true,
          })),
          skipDuplicates: true,
        });
        this.logger.log(
          `Auto-seeded ${distinctBrands.length} catalog brands into Brands menu.`,
        );
      }
    }
  }

  /**
   * Public taxonomy consumed by MegaMenu, CategorySidebar, ProductCard, and AdminProductForm.
   */
  async getPublicCatalogTaxonomy() {
    await this.ensureSeeded();

    const [allCategories, brandGroups, brandEntries] = await Promise.all([
      this.prisma.category.findMany({ orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] }),
      this.prisma.brandMenuGroup.findMany({
        where: { isVisible: true },
        orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      }),
      this.prisma.brandMenuEntry.findMany({
        where: { isVisible: true },
        orderBy: [{ sortOrder: 'asc' }, { brandName: 'asc' }],
      }),
    ]);

    const visibleTree = buildTree(allCategories, { onlyVisible: true });

    const allTranslations: Record<string, LocalizedName> = {
      brands: { en: 'Brands', ru: 'Бренды', arm: 'Բրենդներ' },
    };
    for (const c of allCategories) {
      allTranslations[c.id.toLowerCase()] = parseJsonName(c.name, c.id);
    }
    for (const g of brandGroups) {
      allTranslations[g.id.toLowerCase()] = parseJsonName(g.name, g.id);
    }

    const groupIdSet = new Set(brandGroups.map((g) => g.id));
    const entriesByGroup = new Map<string, string[]>();
    const ungroupedBrands: string[] = [];

    for (const entry of brandEntries) {
      if (entry.groupId && groupIdSet.has(entry.groupId)) {
        const list = entriesByGroup.get(entry.groupId) || [];
        list.push(entry.brandName);
        entriesByGroup.set(entry.groupId, list);
      } else {
        ungroupedBrands.push(entry.brandName);
      }
    }

    const groups = brandGroups
      .map((g) => ({
        id: g.id,
        name: parseJsonName(g.name, g.id),
        sortOrder: g.sortOrder,
        brands: entriesByGroup.get(g.id) || [],
      }))
      .filter((g) => g.brands.length > 0);

    return {
      categories: visibleTree,
      brandsMenu: {
        visible: groups.length > 0 || ungroupedBrands.length > 0,
        name: { en: 'Brands', ru: 'Бренды', arm: 'Բրենդներ' },
        groups,
        ungroupedBrands,
      },
      allTranslations,
    };
  }

  /**
   * Full admin taxonomy including hidden categories, live product counts per node,
   * and all distinct brands currently found in PostgreSQL merged with saved menu selections.
   */
  async getAdminTaxonomy() {
    await this.ensureSeeded();

    const [allCategories, products, brandGroups, brandEntries] = await Promise.all([
      this.prisma.category.findMany({ orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] }),
      this.prisma.product.findMany({
        select: {
          category: true,
          subcategory1: true,
          subcategory2: true,
          brand: true,
          quantity: true,
          isAvailable: true,
        },
      }),
      this.prisma.brandMenuGroup.findMany({ orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] }),
      this.prisma.brandMenuEntry.findMany({ orderBy: [{ sortOrder: 'asc' }, { brandName: 'asc' }] }),
    ]);

    const countsByNodeId = new Map<string, number>();
    const bump = (id: string | null | undefined) => {
      if (!id) return;
      countsByNodeId.set(id, (countsByNodeId.get(id) ?? 0) + 1);
    };

    const brandStats = new Map<
      string,
      { canonicalName: string; productCount: number; inStockCount: number }
    >();

    for (const p of products) {
      bump(p.category);
      bump(p.subcategory1);
      bump(p.subcategory2);

      const cleanBrand = (p.brand || '').trim();
      if (cleanBrand) {
        const key = cleanBrand.toLowerCase();
        const existing = brandStats.get(key);
        const inStock = p.isAvailable && p.quantity > 0 ? 1 : 0;
        if (existing) {
          existing.productCount += 1;
          existing.inStockCount += inStock;
        } else {
          brandStats.set(key, {
            canonicalName: cleanBrand,
            productCount: 1,
            inStockCount: inStock,
          });
        }
      }
    }

    const entryByLower = new Map(
      brandEntries.map((e) => [e.brandName.trim().toLowerCase(), e]),
    );

    const catalogBrands: CatalogBrandOption[] = [];
    const seenLower = new Set<string>();

    for (const [lowerKey, stats] of brandStats.entries()) {
      seenLower.add(lowerKey);
      const saved = entryByLower.get(lowerKey);
      catalogBrands.push({
        brandName: saved?.brandName || stats.canonicalName,
        productCount: stats.productCount,
        inStockCount: stats.inStockCount,
        isVisible: saved ? saved.isVisible : false,
        groupId: saved?.groupId ?? null,
        sortOrder: saved?.sortOrder ?? 9999,
      });
    }

    // Include any manually curated brand that currently has 0 products so admin can manage/uncheck it
    for (const entry of brandEntries) {
      const lowerKey = entry.brandName.trim().toLowerCase();
      if (seenLower.has(lowerKey)) continue;
      catalogBrands.push({
        brandName: entry.brandName,
        productCount: 0,
        inStockCount: 0,
        isVisible: entry.isVisible,
        groupId: entry.groupId ?? null,
        sortOrder: entry.sortOrder,
      });
    }

    catalogBrands.sort(
      (a, b) =>
        Number(b.isVisible) - Number(a.isVisible) ||
        a.sortOrder - b.sortOrder ||
        b.productCount - a.productCount ||
        a.brandName.localeCompare(b.brandName),
    );

    const tree = buildTree(allCategories, {
      onlyVisible: false,
      countsByNodeId,
    });

    return {
      categories: tree,
      totalCategoryCount: allCategories.length,
      brandGroups: brandGroups.map((g) => ({
        id: g.id,
        name: parseJsonName(g.name, g.id),
        sortOrder: g.sortOrder,
        isVisible: g.isVisible,
      })),
      catalogBrands,
    };
  }

  private async getCategoryDepth(categoryId: string): Promise<number> {
    let depth = 1;
    let cursor = await this.prisma.category.findUnique({
      where: { id: categoryId },
      select: { parentId: true },
    });
    while (cursor?.parentId) {
      depth += 1;
      if (depth > 4) break;
      cursor = await this.prisma.category.findUnique({
        where: { id: cursor.parentId },
        select: { parentId: true },
      });
    }
    return depth;
  }

  async createCategory(dto: CreateCategoryDto) {
    await this.ensureSeeded();
    const normalizedName = normalizeLocalizedName(dto.name);
    const parentId = dto.parentId?.trim() || null;

    if (parentId) {
      const parent = await this.prisma.category.findUnique({ where: { id: parentId } });
      if (!parent) {
        throw new NotFoundException(`Parent category "${parentId}" not found.`);
      }
      const parentDepth = await this.getCategoryDepth(parentId);
      if (parentDepth >= 3) {
        throw new BadRequestException(
          'Categories support up to 3 levels (Category -> Subcategory 1 -> Subcategory 2).',
        );
      }
    }

    const rawSlug = dto.id?.trim() ? slugifyCategoryId(dto.id) : slugifyCategoryId(normalizedName.en);
    if (!rawSlug || !SLUG_RE.test(rawSlug)) {
      throw new BadRequestException(
        'Could not derive a valid slug ID. Use lowercase letters, numbers, or underscores.',
      );
    }
    if (rawSlug === 'brands') {
      throw new BadRequestException('"brands" is reserved for the dynamic Brands menu.');
    }

    // If caller didn't specify a custom ID and slug collides, auto-append _2, _3...
    let candidateId = rawSlug;
    if (!dto.id?.trim()) {
      let suffix = 2;
      while (await this.prisma.category.findUnique({ where: { id: candidateId } })) {
        candidateId = `${rawSlug}_${suffix}`;
        suffix += 1;
      }
    } else {
      const exists = await this.prisma.category.findUnique({ where: { id: candidateId } });
      if (exists) {
        throw new ConflictException(`Category ID "${candidateId}" already exists.`);
      }
    }

    let sortOrder = dto.sortOrder;
    if (sortOrder === undefined) {
      const agg = await this.prisma.category.aggregate({
        where: { parentId },
        _max: { sortOrder: true },
      });
      sortOrder = (agg._max.sortOrder ?? -1) + 1;
    }

    return this.prisma.category.create({
      data: {
        id: candidateId,
        parentId,
        name: normalizedName as any,
        sortOrder,
        isVisible: dto.isVisible ?? true,
      },
    });
  }

  async updateCategory(id: string, dto: UpdateCategoryDto) {
    await this.ensureSeeded();
    const existing = await this.prisma.category.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Category "${id}" not found.`);
    }

    const nextName = dto.name ? normalizeLocalizedName(dto.name) : undefined;

    return this.prisma.category.update({
      where: { id },
      data: {
        ...(nextName ? { name: nextName as any } : {}),
        ...(dto.isVisible !== undefined ? { isVisible: dto.isVisible } : {}),
        ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
      },
    });
  }

  async reorderCategories(dto: ReorderCategoriesDto) {
    await this.ensureSeeded();
    const uniqueIds = Array.from(new Set(dto.orderedIds.map((s) => s.trim()).filter(Boolean)));
    if (uniqueIds.length === 0) {
      return { updated: 0 };
    }

    await this.prisma.$transaction(
      uniqueIds.map((id, idx) =>
        this.prisma.category.updateMany({
          where: { id },
          data: { sortOrder: idx },
        }),
      ),
    );
    return { updated: uniqueIds.length };
  }

  async deleteCategory(id: string) {
    await this.ensureSeeded();
    const existing = await this.prisma.category.findUnique({
      where: { id },
      include: { _count: { select: { children: true } } },
    });
    if (!existing) {
      throw new NotFoundException(`Category "${id}" not found.`);
    }

    if (existing._count.children > 0) {
      throw new ConflictException(
        `This category has ${existing._count.children} subcategories. Remove or hide its subcategories first.`,
      );
    }

    const productCount = await this.prisma.product.count({
      where: {
        OR: [{ category: id }, { subcategory1: id }, { subcategory2: id }],
      },
    });

    if (productCount > 0) {
      throw new ConflictException(
        `${productCount} product(s) are assigned to this category. Hide it instead, or reassign those products before deleting.`,
      );
    }

    await this.prisma.category.delete({ where: { id } });
    return { success: true };
  }

  async createBrandGroup(dto: CreateBrandGroupDto) {
    await this.ensureSeeded();
    const normalizedName = normalizeLocalizedName(dto.name);
    const rawSlug = dto.id?.trim() ? slugifyCategoryId(dto.id) : slugifyCategoryId(normalizedName.en);
    if (!rawSlug || !SLUG_RE.test(rawSlug)) {
      throw new BadRequestException('Invalid brand group slug.');
    }

    let candidateId = rawSlug;
    if (!dto.id?.trim()) {
      let suffix = 2;
      while (await this.prisma.brandMenuGroup.findUnique({ where: { id: candidateId } })) {
        candidateId = `${rawSlug}_${suffix}`;
        suffix += 1;
      }
    } else if (await this.prisma.brandMenuGroup.findUnique({ where: { id: candidateId } })) {
      throw new ConflictException(`Brand group "${candidateId}" already exists.`);
    }

    const agg = await this.prisma.brandMenuGroup.aggregate({ _max: { sortOrder: true } });
    return this.prisma.brandMenuGroup.create({
      data: {
        id: candidateId,
        name: normalizedName as any,
        sortOrder: (agg._max.sortOrder ?? -1) + 1,
        isVisible: dto.isVisible ?? true,
      },
    });
  }

  async updateBrandGroup(id: string, dto: UpdateBrandGroupDto) {
    await this.ensureSeeded();
    const existing = await this.prisma.brandMenuGroup.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Brand group "${id}" not found.`);
    }

    const nextName = dto.name ? normalizeLocalizedName(dto.name) : undefined;
    return this.prisma.brandMenuGroup.update({
      where: { id },
      data: {
        ...(nextName ? { name: nextName as any } : {}),
        ...(dto.isVisible !== undefined ? { isVisible: dto.isVisible } : {}),
        ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
      },
    });
  }

  async deleteBrandGroup(id: string) {
    await this.ensureSeeded();
    const existing = await this.prisma.brandMenuGroup.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Brand group "${id}" not found.`);
    }
    // Entries in this group automatically have groupId set to null (ungrouped) via onDelete: SetNull
    await this.prisma.brandMenuGroup.delete({ where: { id } });
    return { success: true };
  }

  async saveBrandsMenu(dto: SaveBrandsMenuDto) {
    await this.ensureSeeded();

    const validGroups = new Set(
      (await this.prisma.brandMenuGroup.findMany({ select: { id: true } })).map((g) => g.id),
    );

    // Deduplicate case-insensitively
    const deduped = new Map<
      string,
      { brandName: string; groupId: string | null; sortOrder: number; isVisible: boolean }
    >();
    dto.entries.forEach((entry, idx) => {
      const cleanName = entry.brandName.trim();
      if (!cleanName) return;
      const groupId = entry.groupId && validGroups.has(entry.groupId) ? entry.groupId : null;
      deduped.set(cleanName.toLowerCase(), {
        brandName: cleanName,
        groupId,
        sortOrder: entry.sortOrder ?? idx,
        isVisible: Boolean(entry.isVisible),
      });
    });

    const items = Array.from(deduped.values());

    await this.prisma.$transaction(async (tx) => {
      await tx.brandMenuEntry.deleteMany({});
      if (items.length > 0) {
        await tx.brandMenuEntry.createMany({ data: items });
      }
    });

    return {
      savedCount: items.length,
      visibleCount: items.filter((i) => i.isVisible).length,
    };
  }

  /**
   * Builds a live alias resolver combining static aliases + all DB category EN/RU/ARM names
   * so custom categories created in /admin also normalize automatically on Excel/CSV import.
   */
  async buildLiveCategoryNormalizer(): Promise<{
    normalizeCategory: (raw: string) => string;
    normalizeSubcategory: (parentId: string, raw: string) => string;
  }> {
    await this.ensureSeeded();
    const rows = await this.prisma.category.findMany();

    const clean = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase();
    const rootLookup = new Map<string, string>();
    const childByParent = new Map<string, Map<string, string>>();
    const globalChild = new Map<string, string>();

    for (const row of rows) {
      const name = parseJsonName(row.name, row.id);
      const keys = [row.id, name.en, name.ru, name.arm].map(clean).filter(Boolean);

      if (!row.parentId) {
        for (const k of keys) rootLookup.set(k, row.id);
      } else {
        const scoped = childByParent.get(row.parentId) || new Map<string, string>();
        for (const k of keys) {
          scoped.set(k, row.id);
          if (!globalChild.has(k)) globalChild.set(k, row.id);
        }
        childByParent.set(row.parentId, scoped);
      }
    }

    return {
      normalizeCategory: (raw: string) => {
        const trimmed = raw.trim();
        if (!trimmed) return '';
        const k = clean(trimmed);
        return rootLookup.get(k) || staticNormalizeCategoryId(trimmed);
      },
      normalizeSubcategory: (parentId: string, raw: string) => {
        const trimmed = raw.trim();
        if (!trimmed) return '';
        const k = clean(trimmed);
        return (
          childByParent.get(parentId)?.get(k) ||
          globalChild.get(k) ||
          staticNormalizeSubcategoryId(parentId, trimmed)
        );
      },
    };
  }
}
