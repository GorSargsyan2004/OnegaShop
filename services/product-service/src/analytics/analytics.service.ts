import { Injectable, Logger } from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma.service';
import { ProductRedisService } from '../product/product-redis.service';
import { TrackEventDto } from './dto/analytics.dto';

export type AnalyticsRange = 'today' | '7d' | '30d' | 'all';
export type ReferrerBucket = 'instagram' | 'facebook' | 'google' | 'direct' | 'other';

const BOT_UA_RE =
  /(bot\b|crawler|spider|slurp|headless|lighthouse|pingdom|uptime|monitor|curl\/|wget\/|python-requests|go-http-client|facebookexternalhit|bingpreview|bytespider|ahrefs|semrush|mj12|yandexbot)/i;

const MOBILE_UA_RE =
  /\b(android|iphone|ipad|ipod|mobile|blackberry|iemobile|opera mini|webos)\b/i;

const OWN_HOST_RE = /(^|\.)onega\.am$|^localhost$|^127\.0\.0\.1$|^100\./i;

const HLL_DAILY_TTL_SECONDS = 40 * 86400; // 40 days for accurate 7d / 30d HyperLogLog unions

export function isLikelyBot(userAgent: string | undefined | null): boolean {
  if (!userAgent || !userAgent.trim()) return true;
  return BOT_UA_RE.test(userAgent);
}

export function isMobileUserAgent(userAgent: string | undefined | null): boolean {
  if (!userAgent) return false;
  return MOBILE_UA_RE.test(userAgent);
}

export function classifyReferrer(referrer: string | undefined | null): ReferrerBucket {
  if (!referrer || !referrer.trim()) return 'direct';
  try {
    const host = new URL(referrer.trim()).hostname.toLowerCase();
    if (!host || OWN_HOST_RE.test(host)) return 'direct';
    if (host.includes('instagram.com') || host.includes('ig.me')) return 'instagram';
    if (
      host.includes('facebook.com') ||
      host.includes('fb.com') ||
      host.includes('fb.me') ||
      host.includes('messenger.com')
    ) {
      return 'facebook';
    }
    if (host.includes('google.')) return 'google';
    return 'other';
  } catch {
    return 'direct';
  }
}

export function formatUtcDate(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

export function buildDateKeys(days: number, now: Date = new Date()): string[] {
  const keys: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
    keys.push(formatUtcDate(d));
  }
  return keys;
}

export function hashVisitorFingerprint(
  scope: string,
  ip: string,
  userAgent: string,
  visitorId?: string,
): string {
  const salt = process.env.INTERNAL_API_SECRET || 'onega-analytics-salt';
  const raw = visitorId && visitorId.trim().length >= 8
    ? `${scope}:vid:${visitorId.trim()}`
    : `${scope}:net:${ip}:${userAgent.slice(0, 120)}`;
  return crypto.createHmac('sha256', salt).update(raw).digest('hex').slice(0, 24);
}

@Injectable()
export class AnalyticsService {
  private readonly logger = new Logger(AnalyticsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: ProductRedisService,
  ) {}

  async trackEvent(
    dto: TrackEventDto,
    meta: { ip: string; userAgent: string },
  ): Promise<{ tracked: boolean }> {
    // Ignore bots, crawlers, and admin dashboard traffic
    if (isLikelyBot(meta.userAgent)) {
      return { tracked: false };
    }
    if (dto.path && (dto.path.startsWith('/admin') || dto.path.startsWith('/auth/callback'))) {
      return { tracked: false };
    }

    const todayKey = formatUtcDate();

    try {
      if (dto.type === 'page_view') {
        const dailyHash = hashVisitorFingerprint(todayKey, meta.ip, meta.userAgent, dto.visitorId);
        const allTimeHash = hashVisitorFingerprint('all', meta.ip, meta.userAgent, dto.visitorId);

        let dailyUniqueCount = 1;
        try {
          dailyUniqueCount = await this.redis.pfAddAndCount(
            `analytics:uv:${todayKey}`,
            dailyHash,
            HLL_DAILY_TTL_SECONDS,
          );
          await this.redis.pfAddAndCount('analytics:uv:all', allTimeHash);
        } catch (err: any) {
          this.logger.warn(`Redis HLL update skipped: ${err?.message}`);
        }

        const isMobile = isMobileUserAgent(meta.userAgent);
        const refBucket = classifyReferrer(dto.referrer);

        const langInc =
          dto.lang === 'arm'
            ? { langArm: { increment: 1 } }
            : dto.lang === 'ru'
              ? { langRu: { increment: 1 } }
              : { langEn: { increment: 1 } };

        const refInc =
          refBucket === 'instagram'
            ? { refInstagram: { increment: 1 } }
            : refBucket === 'facebook'
              ? { refFacebook: { increment: 1 } }
              : refBucket === 'google'
                ? { refGoogle: { increment: 1 } }
                : refBucket === 'direct'
                  ? { refDirect: { increment: 1 } }
                  : { refOther: { increment: 1 } };

        await this.prisma.analyticsDaily.upsert({
          where: { date: todayKey },
          create: {
            date: todayKey,
            pageViews: 1,
            uniqueVisitors: dailyUniqueCount,
            mobileViews: isMobile ? 1 : 0,
            desktopViews: isMobile ? 0 : 1,
            langArm: dto.lang === 'arm' ? 1 : 0,
            langRu: dto.lang === 'ru' ? 1 : 0,
            langEn: !dto.lang || dto.lang === 'en' ? 1 : 0,
            refInstagram: refBucket === 'instagram' ? 1 : 0,
            refFacebook: refBucket === 'facebook' ? 1 : 0,
            refGoogle: refBucket === 'google' ? 1 : 0,
            refDirect: refBucket === 'direct' ? 1 : 0,
            refOther: refBucket === 'other' ? 1 : 0,
          },
          update: {
            pageViews: { increment: 1 },
            uniqueVisitors: dailyUniqueCount,
            ...(isMobile ? { mobileViews: { increment: 1 } } : { desktopViews: { increment: 1 } }),
            ...langInc,
            ...refInc,
          },
        });

        return { tracked: true };
      }

      if (dto.type === 'product_view') {
        await this.prisma.analyticsDaily.upsert({
          where: { date: todayKey },
          create: { date: todayKey, totalClicks: 1, productViews: 1 },
          update: { totalClicks: { increment: 1 }, productViews: { increment: 1 } },
        });
        if (dto.productId) {
          const exists = await this.prisma.product.findUnique({
            where: { id: dto.productId },
            select: { id: true },
          });
          if (exists) {
            await this.prisma.productAnalytics.upsert({
              where: { productId: dto.productId },
              create: { productId: dto.productId, viewsCount: 1, lastViewedAt: new Date() },
              update: { viewsCount: { increment: 1 }, lastViewedAt: new Date() },
            });
          }
        }
        return { tracked: true };
      }

      if (dto.type === 'add_to_cart') {
        await this.prisma.analyticsDaily.upsert({
          where: { date: todayKey },
          create: { date: todayKey, totalClicks: 1, addToCartClicks: 1 },
          update: { totalClicks: { increment: 1 }, addToCartClicks: { increment: 1 } },
        });
        if (dto.productId) {
          const exists = await this.prisma.product.findUnique({
            where: { id: dto.productId },
            select: { id: true },
          });
          if (exists) {
            await this.prisma.productAnalytics.upsert({
              where: { productId: dto.productId },
              create: { productId: dto.productId, cartAdds: 1 },
              update: { cartAdds: { increment: 1 } },
            });
          }
        }
        return { tracked: true };
      }

      if (dto.type === 'checkout_start') {
        await this.prisma.analyticsDaily.upsert({
          where: { date: todayKey },
          create: { date: todayKey, totalClicks: 1, checkoutClicks: 1 },
          update: { totalClicks: { increment: 1 }, checkoutClicks: { increment: 1 } },
        });
        return { tracked: true };
      }

      if (dto.type === 'social_click') {
        await this.prisma.analyticsDaily.upsert({
          where: { date: todayKey },
          create: { date: todayKey, totalClicks: 1, socialClicks: 1 },
          update: { totalClicks: { increment: 1 }, socialClicks: { increment: 1 } },
        });
        return { tracked: true };
      }

      if (dto.type === 'search') {
        const displayQuery = (dto.query || '').trim().slice(0, 80);
        const normalizedQuery = displayQuery.toLowerCase().replace(/\s+/g, ' ');
        await this.prisma.analyticsDaily.upsert({
          where: { date: todayKey },
          create: { date: todayKey, totalClicks: 1, searchCount: 1 },
          update: { totalClicks: { increment: 1 }, searchCount: { increment: 1 } },
        });
        if (normalizedQuery.length >= 2) {
          const isZero = dto.resultCount === 0;
          await this.prisma.searchQueryLog.upsert({
            where: { query: normalizedQuery },
            create: {
              query: normalizedQuery,
              displayQuery,
              count: 1,
              zeroResultCount: isZero ? 1 : 0,
              lastSearchedAt: new Date(),
            },
            update: {
              count: { increment: 1 },
              ...(isZero ? { zeroResultCount: { increment: 1 } } : {}),
              lastSearchedAt: new Date(),
            },
          });
        }
        return { tracked: true };
      }

      // Generic high-intent ui_click
      await this.prisma.analyticsDaily.upsert({
        where: { date: todayKey },
        create: { date: todayKey, totalClicks: 1 },
        update: { totalClicks: { increment: 1 } },
      });
      return { tracked: true };
    } catch (err: any) {
      this.logger.warn(`Analytics trackEvent failed silently: ${err?.message || err}`);
      return { tracked: false };
    }
  }

  async getAdminAnalytics(rawRange?: string) {
    const range: AnalyticsRange =
      rawRange === 'today' || rawRange === '7d' || rawRange === '30d' || rawRange === 'all'
        ? rawRange
        : '7d';

    const now = new Date();
    const daysCount = range === 'today' ? 1 : range === '7d' ? 7 : range === '30d' ? 30 : null;
    const dateKeys = daysCount ? buildDateKeys(daysCount, now) : null;
    const startDateKey = dateKeys ? dateKeys[0] : null;
    const startDateObj = startDateKey ? new Date(`${startDateKey}T00:00:00.000Z`) : null;

    const [
      dailyRows,
      allUsers,
      ordersInRange,
      topViewed,
      topWishlisted,
      topRestock,
      topSearches,
      zeroResultSearches,
    ] = await Promise.all([
      this.prisma.analyticsDaily.findMany({
        where: startDateKey ? { date: { gte: startDateKey } } : undefined,
        orderBy: { date: 'asc' },
      }),
      this.prisma.user.findMany({
        select: {
          id: true,
          role: true,
          isVerified: true,
          password: true,
          googleId: true,
          facebookId: true,
          createdAt: true,
        },
      }),
      this.prisma.order.findMany({
        where: startDateObj ? { createdAt: { gte: startDateObj } } : undefined,
        include: {
          items: {
            include: {
              product: { select: { id: true, name: true, brand: true, image: true } },
            },
          },
        },
      }),
      this.prisma.productAnalytics.findMany({
        orderBy: [{ viewsCount: 'desc' }, { cartAdds: 'desc' }],
        take: 8,
        include: {
          product: {
            select: { id: true, name: true, image: true, price: true, quantity: true },
          },
        },
      }),
      this.prisma.product.findMany({
        where: { likedBy: { some: {} } },
        select: {
          id: true,
          name: true,
          image: true,
          price: true,
          quantity: true,
          _count: { select: { likedBy: true } },
        },
        orderBy: { likedBy: { _count: 'desc' } },
        take: 8,
      }),
      this.prisma.product.findMany({
        where: { requestsCount: { gt: 0 } },
        select: {
          id: true,
          name: true,
          image: true,
          price: true,
          quantity: true,
          requestsCount: true,
        },
        orderBy: { requestsCount: 'desc' },
        take: 8,
      }),
      this.prisma.searchQueryLog.findMany({
        orderBy: { count: 'desc' },
        take: 10,
      }),
      this.prisma.searchQueryLog.findMany({
        where: { zeroResultCount: { gt: 0 } },
        orderBy: { zeroResultCount: 'desc' },
        take: 10,
      }),
    ]);

    // Aggregate daily metrics
    let pageViews = 0;
    let sumDailyUnique = 0;
    let totalClicks = 0;
    let productViews = 0;
    let addToCartClicks = 0;
    let checkoutClicks = 0;
    let socialClicks = 0;
    let searchCount = 0;
    let mobileViews = 0;
    let desktopViews = 0;
    let langArm = 0;
    let langRu = 0;
    let langEn = 0;
    let refInstagram = 0;
    let refFacebook = 0;
    let refGoogle = 0;
    let refDirect = 0;
    let refOther = 0;

    const rowByDate = new Map(dailyRows.map((r) => [r.date, r]));
    for (const r of dailyRows) {
      pageViews += r.pageViews;
      sumDailyUnique += r.uniqueVisitors;
      totalClicks += r.totalClicks;
      productViews += r.productViews;
      addToCartClicks += r.addToCartClicks;
      checkoutClicks += r.checkoutClicks;
      socialClicks += r.socialClicks;
      searchCount += r.searchCount;
      mobileViews += r.mobileViews;
      desktopViews += r.desktopViews;
      langArm += r.langArm;
      langRu += r.langRu;
      langEn += r.langEn;
      refInstagram += r.refInstagram;
      refFacebook += r.refFacebook;
      refGoogle += r.refGoogle;
      refDirect += r.refDirect;
      refOther += r.refOther;
    }

    // Deduplicated unique visitors across range via Redis HyperLogLog union
    let uniqueVisitors = sumDailyUnique;
    try {
      if (range === 'all') {
        const hllAll = await this.redis.pfCountUnion(['analytics:uv:all']);
        if (hllAll > 0) uniqueVisitors = hllAll;
      } else if (dateKeys && dateKeys.length > 0) {
        const hllRange = await this.redis.pfCountUnion(
          dateKeys.map((k) => `analytics:uv:${k}`),
        );
        if (hllRange > 0) uniqueVisitors = hllRange;
      }
    } catch {
      // Fallback safely to PostgreSQL daily sum
    }

    // Registered users & OAuth breakdown (exclude nothing or report all users cleanly)
    let newInRange = 0;
    let verifiedCount = 0;
    let emailOnly = 0;
    let googleOnly = 0;
    let facebookOnly = 0;
    let multiProvider = 0;
    let totalGoogle = 0;
    let totalFacebook = 0;

    for (const u of allUsers) {
      if (u.isVerified) verifiedCount += 1;
      if (!startDateObj || u.createdAt >= startDateObj) {
        newInRange += 1;
      }

      const hasPw = Boolean(u.password);
      const hasGoogle = Boolean(u.googleId);
      const hasFb = Boolean(u.facebookId);
      if (hasGoogle) totalGoogle += 1;
      if (hasFb) totalFacebook += 1;

      const methodCount = Number(hasPw) + Number(hasGoogle) + Number(hasFb);
      if (methodCount > 1) {
        multiProvider += 1;
      } else if (hasGoogle) {
        googleOnly += 1;
      } else if (hasFb) {
        facebookOnly += 1;
      } else {
        emailOnly += 1;
      }
    }

    // Order & revenue insights + top selling products & brands
    let confirmedOrders = 0;
    let pendingOrders = 0;
    let canceledOrders = 0;
    let confirmedRevenue = 0;

    const ordersByDate = new Map<string, { orders: number; revenue: number }>();
    const soldByProduct = new Map<
      number,
      { id: number; name: any; image: string | null; units: number; revenue: number }
    >();
    const soldByBrand = new Map<string, { brand: string; units: number; revenue: number }>();

    for (const o of ordersInRange) {
      const dk = formatUtcDate(o.createdAt);
      const bucket = ordersByDate.get(dk) || { orders: 0, revenue: 0 };
      bucket.orders += 1;

      if (o.status === 'APPLIED') {
        confirmedOrders += 1;
        const amt = Number(o.total);
        confirmedRevenue += amt;
        bucket.revenue += amt;

        for (const item of o.items) {
          const lineRev = Number(item.price) * item.quantity;
          const existingP = soldByProduct.get(item.productId);
          if (existingP) {
            existingP.units += item.quantity;
            existingP.revenue += lineRev;
          } else if (item.product) {
            soldByProduct.set(item.productId, {
              id: item.product.id,
              name: item.product.name,
              image: item.product.image,
              units: item.quantity,
              revenue: lineRev,
            });
          }

          const brandName = (item.product?.brand || '').trim();
          if (brandName) {
            const bKey = brandName.toLowerCase();
            const existingB = soldByBrand.get(bKey);
            if (existingB) {
              existingB.units += item.quantity;
              existingB.revenue += lineRev;
            } else {
              soldByBrand.set(bKey, {
                brand: brandName,
                units: item.quantity,
                revenue: lineRev,
              });
            }
          }
        }
      } else if (o.status === 'PENDING') {
        pendingOrders += 1;
      } else if (o.status === 'CANCELED') {
        canceledOrders += 1;
      }

      ordersByDate.set(dk, bucket);
    }

    const totalOrders = ordersInRange.length;
    const averageOrderValue =
      confirmedOrders > 0 ? Math.round(confirmedRevenue / confirmedOrders) : 0;
    const confirmationRate =
      totalOrders > 0 ? Math.round((confirmedOrders / totalOrders) * 100) : 0;

    // Build continuous daily series for chart
    const seriesKeys =
      dateKeys ||
      (dailyRows.length > 0
        ? dailyRows.map((r) => r.date)
        : buildDateKeys(7, now));

    const dailySeries = seriesKeys.map((dk) => {
      const r = rowByDate.get(dk);
      const ob = ordersByDate.get(dk);
      return {
        date: dk,
        uniqueVisitors: r?.uniqueVisitors ?? 0,
        pageViews: r?.pageViews ?? 0,
        totalClicks: r?.totalClicks ?? 0,
        orders: ob?.orders ?? 0,
        revenue: ob?.revenue ?? 0,
      };
    });

    const topSellingProducts = Array.from(soldByProduct.values())
      .sort((a, b) => b.revenue - a.revenue || b.units - a.units)
      .slice(0, 8);

    const topBrands = Array.from(soldByBrand.values())
      .sort((a, b) => b.revenue - a.revenue || b.units - a.units)
      .slice(0, 8);

    return {
      range,
      generatedAt: now.toISOString(),
      overview: {
        uniqueVisitors,
        pageViews,
        totalClicks,
        productViews,
        addToCartClicks,
        checkoutClicks,
        socialClicks,
        searchCount,
      },
      users: {
        totalRegistered: allUsers.length,
        newInRange,
        verifiedCount,
        breakdown: {
          emailOnly,
          googleOnly,
          facebookOnly,
          multiProvider,
          totalGoogle,
          totalFacebook,
        },
      },
      orders: {
        totalOrders,
        confirmedOrders,
        pendingOrders,
        canceledOrders,
        confirmedRevenue,
        averageOrderValue,
        confirmationRate,
      },
      funnel: [
        { step: 'visitors', count: uniqueVisitors },
        { step: 'product_views', count: productViews },
        { step: 'add_to_cart', count: addToCartClicks },
        { step: 'orders_placed', count: totalOrders },
        { step: 'orders_confirmed', count: confirmedOrders },
      ],
      dailySeries,
      languages: { arm: langArm, ru: langRu, en: langEn },
      devices: { mobile: mobileViews, desktop: desktopViews },
      referrers: {
        instagram: refInstagram,
        facebook: refFacebook,
        google: refGoogle,
        direct: refDirect,
        other: refOther,
      },
      topViewedProducts: topViewed.map((v) => ({
        id: v.product.id,
        name: v.product.name,
        image: v.product.image,
        price: v.product.price,
        quantity: v.product.quantity,
        viewsCount: v.viewsCount,
        cartAdds: v.cartAdds,
      })),
      topWishlistedProducts: topWishlisted.map((p) => ({
        id: p.id,
        name: p.name,
        image: p.image,
        price: p.price,
        quantity: p.quantity,
        likesCount: p._count.likedBy,
      })),
      topRestockRequests: topRestock,
      topSellingProducts,
      topBrands,
      topSearches,
      zeroResultSearches,
    };
  }
}
