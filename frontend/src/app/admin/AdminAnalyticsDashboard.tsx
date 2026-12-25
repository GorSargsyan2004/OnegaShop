'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Users,
  Eye,
  MousePointerClick,
  UserCheck,
  TrendingUp,
  RefreshCw,
  Heart,
  BellRing,
  Search,
  Globe,
  Smartphone,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { normalizeLang } from '@/utils/categoryTranslations';
import { isMediaUrl, resolveMediaUrl } from '@/utils/mediaUrl';
import { useAdminText } from './adminI18n';
import styles from './admin.module.css';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

type AnalyticsRange = 'today' | '7d' | '30d' | 'all';

interface AnalyticsPayload {
  range: AnalyticsRange;
  generatedAt: string;
  overview: {
    uniqueVisitors: number;
    pageViews: number;
    totalClicks: number;
    productViews: number;
    addToCartClicks: number;
    checkoutClicks: number;
    socialClicks: number;
    searchCount: number;
  };
  users: {
    totalRegistered: number;
    newInRange: number;
    verifiedCount: number;
    breakdown: {
      emailOnly: number;
      googleOnly: number;
      facebookOnly: number;
      multiProvider: number;
      totalGoogle: number;
      totalFacebook: number;
    };
  };
  orders: {
    totalOrders: number;
    confirmedOrders: number;
    pendingOrders: number;
    canceledOrders: number;
    confirmedRevenue: number;
    averageOrderValue: number;
    confirmationRate: number;
  };
  funnel: Array<{ step: string; count: number }>;
  dailySeries: Array<{
    date: string;
    uniqueVisitors: number;
    pageViews: number;
    totalClicks: number;
    orders: number;
    revenue: number;
  }>;
  languages: { arm: number; ru: number; en: number };
  devices: { mobile: number; desktop: number };
  referrers: {
    instagram: number;
    facebook: number;
    google: number;
    direct: number;
    other: number;
  };
  topViewedProducts: Array<{
    id: number;
    name: any;
    image: string | null;
    price: number;
    quantity: number;
    viewsCount: number;
    cartAdds: number;
  }>;
  topWishlistedProducts: Array<{
    id: number;
    name: any;
    image: string | null;
    price: number;
    quantity: number;
    likesCount: number;
  }>;
  topRestockRequests: Array<{
    id: number;
    name: any;
    image: string | null;
    price: number;
    quantity: number;
    requestsCount: number;
  }>;
  topSearches: Array<{
    query: string;
    displayQuery: string;
    count: number;
    zeroResultCount: number;
  }>;
  zeroResultSearches: Array<{
    query: string;
    displayQuery: string;
    count: number;
    zeroResultCount: number;
  }>;
}

function pct(part: number, total: number): number {
  if (!total || total <= 0) return 0;
  return Math.round((part / total) * 100);
}

export default function AdminAnalyticsDashboard() {
  const { lang } = useLanguage();
  const safeLang = normalizeLang(lang);
  const t = useAdminText(lang);

  const [range, setRange] = useState<AnalyticsRange>('7d');
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = useCallback(async (selectedRange: AnalyticsRange) => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/admin/analytics?range=${selectedRange}`, {
        credentials: 'include',
      });
      if (res.ok) {
        const payload: AnalyticsPayload = await res.json();
        setData(payload);
        setError(null);
      } else {
        setError('Failed to load analytics.');
      }
    } catch {
      setError('Network error while loading analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnalytics(range);
  }, [range, fetchAnalytics]);

  const getProductLabel = (nameObj: any, id: number) =>
    nameObj?.[safeLang] || nameObj?.en || nameObj?.arm || `#${id}`;

  const renderBarList = (
    rows: Array<{ label: string; value: number; color?: string }>,
  ) => {
    const total = rows.reduce((sum, r) => sum + r.value, 0);
    if (total === 0) {
      return <div className={styles.analyticsEmptyHint}>{t('analyticsNoDataYet')}</div>;
    }
    return (
      <div className={styles.analyticsBarList}>
        {rows.map((row) => {
          const share = pct(row.value, total);
          return (
            <div key={row.label} className={styles.analyticsBarRow}>
              <div className={styles.analyticsBarHead}>
                <span>{row.label}</span>
                <strong>
                  {row.value.toLocaleString()} ({share}%)
                </strong>
              </div>
              <div className={styles.analyticsBarTrack}>
                <div
                  className={styles.analyticsBarFill}
                  style={{
                    width: `${Math.max(share, row.value > 0 ? 4 : 0)}%`,
                    ...(row.color ? { background: row.color } : {}),
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const funnelLabels: Record<string, string> = {
    visitors: t('analyticsFunnelVisitors'),
    product_views: t('analyticsFunnelViews'),
    add_to_cart: t('analyticsFunnelCart'),
    orders_placed: t('analyticsFunnelOrders'),
    orders_confirmed: t('analyticsFunnelConfirmed'),
  };

  if (loading && !data) {
    return (
      <div style={{ padding: '2.2rem', textAlign: 'center', color: '#7c645c' }}>...</div>
    );
  }
  if (error && !data) {
    return <div className={styles.errorText}>{error}</div>;
  }
  if (!data) return null;

  const maxDailyViews = Math.max(1, ...data.dailySeries.map((d) => d.pageViews));
  const funnelMax = Math.max(1, ...data.funnel.map((f) => f.count));

  return (
    <div>
      {/* Header Toolbar & Timeframe Switcher */}
      <div className={styles.sectionToolbar}>
        <h2 className={styles.sectionHeading}>{t('analyticsHeading')}</h2>
        <div className={styles.toolbarActions}>
          <div className={styles.armsoftSubTabs} style={{ marginBottom: 0 }}>
            {(
              [
                { id: 'today', label: t('analyticsRangeToday') },
                { id: '7d', label: t('analyticsRange7d') },
                { id: '30d', label: t('analyticsRange30d') },
                { id: 'all', label: t('analyticsRangeAll') },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`${styles.armsoftSubTab} ${
                  range === opt.id ? styles.armsoftSubTabActive : ''
                }`}
                onClick={() => setRange(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={() => fetchAnalytics(range)}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? styles.spinIcon : undefined} />
          </button>
        </div>
      </div>

      {/* 5-Card Headline KPI Row */}
      <div className={styles.analyticsKpiGrid}>
        <div className={styles.analyticsStatCard}>
          <div className={styles.analyticsStatTop}>
            <span>{t('analyticsUniqueVisitors')}</span>
            <Users size={16} color="var(--salmon)" />
          </div>
          <strong>{data.overview.uniqueVisitors.toLocaleString()}</strong>
          <small>
            {data.overview.pageViews.toLocaleString()} {t('analyticsPageViews').toLowerCase()}
          </small>
        </div>

        <div className={styles.analyticsStatCard}>
          <div className={styles.analyticsStatTop}>
            <span>{t('analyticsClicks')}</span>
            <MousePointerClick size={16} color="var(--salmon)" />
          </div>
          <strong>{data.overview.totalClicks.toLocaleString()}</strong>
          <small>
            {data.overview.productViews} {t('analyticsViewsLabel')} · {data.overview.addToCartClicks}{' '}
            {t('analyticsCartsLabel')}
          </small>
        </div>

        <div className={styles.analyticsStatCard}>
          <div className={styles.analyticsStatTop}>
            <span>{t('analyticsRegistered')}</span>
            <UserCheck size={16} color="var(--salmon)" />
          </div>
          <strong>{data.users.totalRegistered.toLocaleString()}</strong>
          <small>
            +{data.users.newInRange} {t('analyticsNewSignups')}
          </small>
        </div>

        <div className={styles.analyticsStatCard}>
          <div className={styles.analyticsStatTop}>
            <span>{t('kpiRevenue')}</span>
            <TrendingUp size={16} color="var(--salmon)" />
          </div>
          <strong>
            {data.orders.confirmedRevenue.toLocaleString()}{' '}
            <span style={{ fontSize: '0.82rem' }}>AMD</span>
          </strong>
          <small>
            {t('analyticsAov')}: {data.orders.averageOrderValue.toLocaleString()} AMD (
            {data.orders.confirmationRate}% {t('analyticsConfirmRate')})
          </small>
        </div>
      </div>

      {/* Row 2: Daily Traffic Chart + Conversion Funnel */}
      <div className={styles.analyticsTwoCol}>
        <div className={styles.subGlassPanel} style={{ marginBottom: 0 }}>
          <h3 className={styles.analyticsPanelTitle}>
            <Eye size={16} color="var(--salmon)" />
            {t('analyticsTrafficChart')}
          </h3>
          <div className={styles.analyticsChartArea}>
            {data.dailySeries.map((day) => {
              const viewsPct = Math.round((day.pageViews / maxDailyViews) * 100);
              const uvPct = Math.round((day.uniqueVisitors / maxDailyViews) * 100);
              const shortDate = day.date.slice(5); // MM-DD
              return (
                <div
                  key={day.date}
                  className={styles.analyticsChartCol}
                  title={`${day.date} · ${day.uniqueVisitors} UV · ${day.pageViews} views · ${day.totalClicks} clicks`}
                >
                  <div className={styles.analyticsChartBarWrap}>
                    <div
                      className={styles.analyticsChartBarViews}
                      style={{ height: `${Math.max(viewsPct, day.pageViews > 0 ? 6 : 2)}%` }}
                    />
                    <div
                      className={styles.analyticsChartBarUv}
                      style={{ height: `${Math.max(uvPct, day.uniqueVisitors > 0 ? 6 : 0)}%` }}
                    />
                  </div>
                  <span className={styles.analyticsChartLabel}>{shortDate}</span>
                </div>
              );
            })}
          </div>
          <div className={styles.analyticsLegendRow}>
            <span>
              <i className={styles.legendDotUv} /> {t('analyticsUniqueVisitors')}
            </span>
            <span>
              <i className={styles.legendDotViews} /> {t('analyticsPageViews')}
            </span>
          </div>
        </div>

        <div className={styles.subGlassPanel} style={{ marginBottom: 0 }}>
          <h3 className={styles.analyticsPanelTitle}>
            <TrendingUp size={16} color="var(--salmon)" />
            {t('analyticsFunnelTitle')}
          </h3>
          <div className={styles.analyticsBarList}>
            {data.funnel.map((stage, idx) => {
              const width = Math.round((stage.count / funnelMax) * 100);
              const prevCount = idx > 0 ? data.funnel[idx - 1].count : 0;
              const stepRate = idx > 0 && prevCount > 0 ? pct(stage.count, prevCount) : null;
              return (
                <div key={stage.step} className={styles.analyticsBarRow}>
                  <div className={styles.analyticsBarHead}>
                    <span>{funnelLabels[stage.step] || stage.step}</span>
                    <strong>
                      {stage.count.toLocaleString()}
                      {stepRate !== null ? ` (${stepRate}%)` : ''}
                    </strong>
                  </div>
                  <div className={styles.analyticsBarTrack}>
                    <div
                      className={styles.analyticsBarFill}
                      style={{ width: `${Math.max(width, stage.count > 0 ? 5 : 0)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Row 3: Auth Breakdown + Referrers + Language & Device */}
      <div className={styles.analyticsThreeCol}>
        <div className={styles.subGlassPanel} style={{ marginBottom: 0 }}>
          <h3 className={styles.analyticsPanelTitle}>
            <ShieldCheck size={16} color="var(--salmon)" />
            {t('analyticsAuthTitle')}
          </h3>
          {renderBarList([
            {
              label: t('analyticsAuthEmail'),
              value: data.users.breakdown.emailOnly,
              color: 'var(--salmon)',
            },
            {
              label: t('analyticsAuthGoogle'),
              value: data.users.breakdown.googleOnly,
              color: '#4285F4',
            },
            {
              label: t('analyticsAuthFacebook'),
              value: data.users.breakdown.facebookOnly,
              color: '#1877F2',
            },
            {
              label: t('analyticsAuthMulti'),
              value: data.users.breakdown.multiProvider,
              color: '#238651',
            },
          ])}
          <div className={styles.analyticsAuthFoot}>
            <span>
              Google: <strong>{data.users.breakdown.totalGoogle}</strong>{' '}
              {t('analyticsAuthTotalGoogle')}
            </span>
            <span>
              Facebook: <strong>{data.users.breakdown.totalFacebook}</strong>{' '}
              {t('analyticsAuthTotalFacebook')}
            </span>
          </div>
        </div>

        <div className={styles.subGlassPanel} style={{ marginBottom: 0 }}>
          <h3 className={styles.analyticsPanelTitle}>
            <Share2 size={16} color="var(--salmon)" />
            {t('analyticsSourcesTitle')}
          </h3>
          {renderBarList([
            { label: 'Instagram', value: data.referrers.instagram, color: '#E1306C' },
            { label: 'Facebook', value: data.referrers.facebook, color: '#1877F2' },
            { label: 'Google', value: data.referrers.google, color: '#34A853' },
            { label: t('analyticsRefDirect'), value: data.referrers.direct },
            { label: t('analyticsRefOther'), value: data.referrers.other, color: '#8c726a' },
          ])}
        </div>

        <div className={styles.subGlassPanel} style={{ marginBottom: 0 }}>
          <h3 className={styles.analyticsPanelTitle}>
            <Globe size={16} color="var(--salmon)" />
            {t('analyticsLangTitle')} &amp; {t('analyticsDeviceTitle')}
          </h3>
          {renderBarList([
            { label: '🇦🇲 Հայերեն (ARM)', value: data.languages.arm },
            { label: '🇷🇺 Русский (RU)', value: data.languages.ru, color: '#4f7fa8' },
            { label: '🇺🇸 English (EN)', value: data.languages.en, color: '#8e6ab8' },
          ])}
          <div style={{ marginTop: '0.95rem', paddingTop: '0.8rem', borderTop: '1px solid rgba(var(--salmon-rgb), 0.18)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem', fontWeight: 700, color: '#7c645c', marginBottom: '0.5rem' }}>
              <Smartphone size={14} /> {t('analyticsDeviceTitle')}
            </div>
            {renderBarList([
              { label: t('analyticsDeviceMobile'), value: data.devices.mobile },
              { label: t('analyticsDeviceDesktop'), value: data.devices.desktop, color: '#6b544d' },
            ])}
          </div>
        </div>
      </div>

      {/* Row 4: Product Demand & Search Intelligence */}
      <div className={styles.analyticsTwoCol} style={{ marginTop: '1.15rem' }}>
        <div className={styles.subGlassPanel} style={{ marginBottom: 0 }}>
          <h3 className={styles.analyticsPanelTitle}>
            <Eye size={16} color="var(--salmon)" />
            {t('analyticsTopViewed')}
          </h3>
          {data.topViewedProducts.length === 0 ? (
            <div className={styles.analyticsEmptyHint}>{t('analyticsNoDataYet')}</div>
          ) : (
            <div className={styles.analyticsRankList}>
              {data.topViewedProducts.map((p) => (
                <div key={p.id} className={styles.analyticsRankRow}>
                  <div className={styles.analyticsRankLeft}>
                    {p.image && isMediaUrl(p.image) ? (
                      <img
                        src={resolveMediaUrl(p.image)}
                        alt={getProductLabel(p.name, p.id)}
                        className={styles.analyticsThumb}
                      />
                    ) : (
                      <span className={styles.analyticsThumbFallback}>{p.image || '✨'}</span>
                    )}
                    <div>
                      <div className={styles.productNamePrimary}>
                        {getProductLabel(p.name, p.id)}
                      </div>
                      <div className={styles.productMetaSub}>
                        #{p.id} · {p.price.toLocaleString()} AMD
                      </div>
                    </div>
                  </div>
                  <div className={styles.analyticsRankMetric}>
                    <strong>
                      {p.viewsCount} {t('analyticsViewsLabel')}
                    </strong>
                    <span>
                      {p.cartAdds} {t('analyticsCartsLabel')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={styles.subGlassPanel} style={{ marginBottom: 0 }}>
          <h3 className={styles.analyticsPanelTitle}>
            <Heart size={16} color="var(--salmon)" />
            {t('analyticsTopWishlisted')} &amp; {t('analyticsTopRestock')}
          </h3>
          {data.topWishlistedProducts.length === 0 && data.topRestockRequests.length === 0 ? (
            <div className={styles.analyticsEmptyHint}>{t('analyticsNoDataYet')}</div>
          ) : (
            <div className={styles.analyticsRankList}>
              {data.topWishlistedProducts.map((p) => (
                <div key={`wish-${p.id}`} className={styles.analyticsRankRow}>
                  <div className={styles.analyticsRankLeft}>
                    <Heart size={15} color="var(--salmon)" />
                    <span className={styles.productNamePrimary}>
                      {getProductLabel(p.name, p.id)}
                    </span>
                  </div>
                  <span className={styles.catCountBadgeActive + ' ' + styles.catCountBadge}>
                    {p.likesCount} {t('analyticsLikesLabel')}
                  </span>
                </div>
              ))}
              {data.topRestockRequests.map((p) => (
                <div key={`req-${p.id}`} className={styles.analyticsRankRow}>
                  <div className={styles.analyticsRankLeft}>
                    <BellRing size={15} color="#a66114" />
                    <span className={styles.productNamePrimary}>
                      {getProductLabel(p.name, p.id)}
                    </span>
                  </div>
                  <span className={styles.badge + ' ' + styles.backupKindSafety}>
                    {p.requestsCount} {t('analyticsRequestsLabel')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Row 5: Search Intelligence */}
      <div className={styles.analyticsTwoCol} style={{ marginTop: '1.15rem' }}>
        <div className={styles.subGlassPanel} style={{ marginBottom: 0 }}>
          <h3 className={styles.analyticsPanelTitle}>
            <Search size={16} color="var(--salmon)" />
            {t('analyticsTopSearches')}
          </h3>
          {data.topSearches.length === 0 ? (
            <div className={styles.analyticsEmptyHint}>{t('analyticsNoDataYet')}</div>
          ) : (
            <div className={styles.analyticsChipWrap}>
              {data.topSearches.map((s) => (
                <span key={s.query} className={styles.analyticsSearchChip}>
                  <span>{s.displayQuery}</span>
                  <strong>{s.count}</strong>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className={styles.subGlassPanel} style={{ marginBottom: 0 }}>
          <h3 className={styles.analyticsPanelTitle}>
            <Search size={16} color="#a66114" />
            {t('analyticsZeroSearches')}
          </h3>
          {data.zeroResultSearches.length === 0 ? (
            <div className={styles.analyticsEmptyHint}>{t('analyticsNoDataYet')}</div>
          ) : (
            <div className={styles.analyticsChipWrap}>
              {data.zeroResultSearches.map((s) => (
                <span
                  key={s.query}
                  className={`${styles.analyticsSearchChip} ${styles.analyticsSearchChipWarn}`}
                >
                  <span>{s.displayQuery}</span>
                  <strong>{s.zeroResultCount}</strong>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
