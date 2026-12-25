import {
  AnalyticsService,
  buildDateKeys,
  classifyReferrer,
  formatUtcDate,
  hashVisitorFingerprint,
  isLikelyBot,
  isMobileUserAgent,
} from './analytics.service';

describe('AnalyticsService pure helpers', () => {
  describe('isLikelyBot', () => {
    it('flags empty or known bot/crawler user agents', () => {
      expect(isLikelyBot('')).toBe(true);
      expect(isLikelyBot(undefined)).toBe(true);
      expect(isLikelyBot('Googlebot/2.1 (+http://www.google.com/bot.html)')).toBe(true);
      expect(isLikelyBot('curl/8.5.0')).toBe(true);
      expect(isLikelyBot('Mozilla/5.0 (compatible; AhrefsBot/7.0)')).toBe(true);
      expect(isLikelyBot('HeadlessChrome/120.0.0.0')).toBe(true);
      expect(isLikelyBot('facebookexternalhit/1.1')).toBe(true);
    });

    it('allows real desktop and mobile browser user agents', () => {
      expect(
        isLikelyBot(
          'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
        ),
      ).toBe(false);
      expect(
        isLikelyBot(
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        ),
      ).toBe(false);
    });
  });

  describe('isMobileUserAgent', () => {
    it('detects mobile vs desktop browsers', () => {
      expect(isMobileUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)')).toBe(true);
      expect(isMobileUserAgent('Mozilla/5.0 (Linux; Android 14; Pixel 8) Mobile')).toBe(true);
      expect(isMobileUserAgent('Mozilla/5.0 (X11; Linux x86_64) Chrome/124.0.0.0')).toBe(false);
      expect(isMobileUserAgent('')).toBe(false);
    });
  });

  describe('classifyReferrer', () => {
    it('classifies Instagram, Facebook, Google, Direct, self-referrals, and Other', () => {
      expect(classifyReferrer('https://l.instagram.com/?u=https%3A%2F%2Fonega.am')).toBe('instagram');
      expect(classifyReferrer('https://ig.me/m/onega')).toBe('instagram');
      expect(classifyReferrer('https://m.facebook.com/onegacosmetics')).toBe('facebook');
      expect(classifyReferrer('https://lm.facebook.com/l.php')).toBe('facebook');
      expect(classifyReferrer('https://www.google.am/search?q=onega')).toBe('google');
      expect(classifyReferrer('https://onega.am/products')).toBe('direct');
      expect(classifyReferrer('https://www.onega.am/')).toBe('direct');
      expect(classifyReferrer('')).toBe('direct');
      expect(classifyReferrer(undefined)).toBe('direct');
      expect(classifyReferrer('not-a-valid-url')).toBe('direct');
      expect(classifyReferrer('https://t.me/somechannel')).toBe('other');
    });
  });

  describe('date and fingerprint helpers', () => {
    it('formats UTC dates and builds continuous date keys', () => {
      const ref = new Date('2026-12-26T15:30:00.000Z');
      expect(formatUtcDate(ref)).toBe('2026-12-26');
      expect(buildDateKeys(3, ref)).toEqual(['2026-12-24', '2026-12-25', '2026-12-26']);
    });

    it('produces deterministic 24-char HMAC visitor hashes', () => {
      const h1 = hashVisitorFingerprint('2026-12-26', '1.2.3.4', 'Chrome', 'visitor-abc-1234');
      const h2 = hashVisitorFingerprint('2026-12-26', '9.9.9.9', 'Safari', 'visitor-abc-1234');
      const h3 = hashVisitorFingerprint('2026-12-26', '1.2.3.4', 'Chrome');
      expect(h1).toHaveLength(24);
      expect(h1).toBe(h2); // visitorId takes precedence over IP/UA
      expect(h1).not.toBe(h3);
    });
  });
});

describe('AnalyticsService', () => {
  const createMocks = () => {
    const prisma: any = {
      analyticsDaily: {
        upsert: jest.fn().mockResolvedValue({}),
        findMany: jest.fn().mockResolvedValue([]),
      },
      product: {
        findUnique: jest.fn().mockResolvedValue({ id: 42 }),
        findMany: jest.fn().mockResolvedValue([]),
      },
      productAnalytics: {
        upsert: jest.fn().mockResolvedValue({}),
        findMany: jest.fn().mockResolvedValue([]),
      },
      searchQueryLog: {
        upsert: jest.fn().mockResolvedValue({}),
        findMany: jest.fn().mockResolvedValue([]),
      },
      user: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      order: {
        findMany: jest.fn().mockResolvedValue([]),
      },
    };
    const redis: any = {
      pfAddAndCount: jest.fn().mockResolvedValue(5),
      pfCountUnion: jest.fn().mockResolvedValue(12),
    };
    const service = new AnalyticsService(prisma, redis);
    return { service, prisma, redis };
  };

  const mobileUA =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1';

  it('ignores bots and admin/auth-callback paths', async () => {
    const { service, prisma } = createMocks();

    const r1 = await service.trackEvent(
      { type: 'page_view', path: '/' },
      { ip: '1.1.1.1', userAgent: 'curl/8.5.0' },
    );
    const r2 = await service.trackEvent(
      { type: 'page_view', path: '/admin' },
      { ip: '1.1.1.1', userAgent: mobileUA },
    );
    const r3 = await service.trackEvent(
      { type: 'page_view', path: '/auth/callback' },
      { ip: '1.1.1.1', userAgent: mobileUA },
    );

    expect(r1).toEqual({ tracked: false });
    expect(r2).toEqual({ tracked: false });
    expect(r3).toEqual({ tracked: false });
    expect(prisma.analyticsDaily.upsert).not.toHaveBeenCalled();
  });

  it('tracks page_view with Redis HLL deduplication, device, language, and referrer', async () => {
    const { service, prisma, redis } = createMocks();

    const res = await service.trackEvent(
      {
        type: 'page_view',
        path: '/products',
        lang: 'arm',
        referrer: 'https://l.instagram.com/',
        visitorId: 'vid-12345678',
      },
      { ip: '10.0.0.1', userAgent: mobileUA },
    );

    expect(res).toEqual({ tracked: true });
    expect(redis.pfAddAndCount).toHaveBeenCalledTimes(2);
    expect(prisma.analyticsDaily.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({
          pageViews: 1,
          uniqueVisitors: 5,
          mobileViews: 1,
          desktopViews: 0,
          langArm: 1,
          refInstagram: 1,
        }),
        update: expect.objectContaining({
          pageViews: { increment: 1 },
          uniqueVisitors: 5,
          mobileViews: { increment: 1 },
          langArm: { increment: 1 },
          refInstagram: { increment: 1 },
        }),
      }),
    );
  });

  it('tracks product_view and add_to_cart into both daily counters and ProductAnalytics', async () => {
    const { service, prisma } = createMocks();

    await service.trackEvent(
      { type: 'product_view', productId: 42 },
      { ip: '10.0.0.1', userAgent: mobileUA },
    );
    await service.trackEvent(
      { type: 'add_to_cart', productId: 42 },
      { ip: '10.0.0.1', userAgent: mobileUA },
    );

    expect(prisma.productAnalytics.upsert).toHaveBeenCalledTimes(2);
    expect(prisma.productAnalytics.upsert).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        where: { productId: 42 },
        create: expect.objectContaining({ productId: 42, viewsCount: 1 }),
      }),
    );
    expect(prisma.productAnalytics.upsert).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        where: { productId: 42 },
        create: expect.objectContaining({ productId: 42, cartAdds: 1 }),
      }),
    );
  });

  it('logs normalized search queries and tracks zero-result searches', async () => {
    const { service, prisma } = createMocks();

    await service.trackEvent(
      { type: 'search', query: '  Chanel   No 5  ', resultCount: 0 },
      { ip: '10.0.0.1', userAgent: mobileUA },
    );

    expect(prisma.searchQueryLog.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { query: 'chanel no 5' },
        create: expect.objectContaining({
          query: 'chanel no 5',
          displayQuery: 'Chanel   No 5',
          count: 1,
          zeroResultCount: 1,
        }),
      }),
    );
  });

  it('aggregates admin analytics with accurate OAuth user breakdown, funnel, and revenue', async () => {
    const { service, prisma, redis } = createMocks();
    const today = formatUtcDate();

    prisma.analyticsDaily.findMany.mockResolvedValue([
      {
        date: today,
        pageViews: 40,
        uniqueVisitors: 10,
        totalClicks: 25,
        productViews: 15,
        addToCartClicks: 6,
        checkoutClicks: 3,
        socialClicks: 1,
        searchCount: 4,
        mobileViews: 30,
        desktopViews: 10,
        langArm: 22,
        langRu: 10,
        langEn: 8,
        refInstagram: 18,
        refFacebook: 6,
        refGoogle: 4,
        refDirect: 10,
        refOther: 2,
      },
    ]);

    const now = new Date();
    const oldDate = new Date('2025-01-01T00:00:00.000Z');
    prisma.user.findMany.mockResolvedValue([
      { id: 1, role: 'ADMIN', isVerified: true, password: 'hash', googleId: null, facebookId: null, createdAt: oldDate },
      { id: 2, role: 'USER', isVerified: true, password: null, googleId: 'g-1', facebookId: null, createdAt: now },
      { id: 3, role: 'USER', isVerified: true, password: null, googleId: null, facebookId: 'fb-1', createdAt: now },
      { id: 4, role: 'USER', isVerified: true, password: 'hash', googleId: 'g-2', facebookId: 'fb-2', createdAt: now },
    ]);

    prisma.order.findMany.mockResolvedValue([
      {
        id: 101,
        status: 'APPLIED',
        total: 35000,
        createdAt: now,
        items: [
          {
            productId: 42,
            quantity: 1,
            price: 35000,
            product: { id: 42, name: { en: 'Versace Eros' }, brand: 'Versace', image: '/img.jpg' },
          },
        ],
      },
      {
        id: 102,
        status: 'PENDING',
        total: 15000,
        createdAt: now,
        items: [],
      },
    ]);

    redis.pfCountUnion.mockResolvedValue(14);

    const report = await service.getAdminAnalytics('today');

    expect(report.range).toBe('today');
    expect(report.overview.uniqueVisitors).toBe(14);
    expect(report.overview.pageViews).toBe(40);
    expect(report.overview.totalClicks).toBe(25);
    expect(report.users).toEqual({
      totalRegistered: 4,
      newInRange: 3,
      verifiedCount: 4,
      breakdown: {
        emailOnly: 1,
        googleOnly: 1,
        facebookOnly: 1,
        multiProvider: 1,
        totalGoogle: 2,
        totalFacebook: 2,
      },
    });
    expect(report.orders).toEqual({
      totalOrders: 2,
      confirmedOrders: 1,
      pendingOrders: 1,
      canceledOrders: 0,
      confirmedRevenue: 35000,
      averageOrderValue: 35000,
      confirmationRate: 50,
    });
    expect(report.funnel).toEqual([
      { step: 'visitors', count: 14 },
      { step: 'product_views', count: 15 },
      { step: 'add_to_cart', count: 6 },
      { step: 'orders_placed', count: 2 },
      { step: 'orders_confirmed', count: 1 },
    ]);
    expect(report.topBrands).toEqual([{ brand: 'Versace', units: 1, revenue: 35000 }]);
  });
});
