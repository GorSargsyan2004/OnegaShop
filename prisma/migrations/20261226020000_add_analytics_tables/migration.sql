-- CreateTable
CREATE TABLE "AnalyticsDaily" (
    "date" TEXT NOT NULL,
    "pageViews" INTEGER NOT NULL DEFAULT 0,
    "uniqueVisitors" INTEGER NOT NULL DEFAULT 0,
    "totalClicks" INTEGER NOT NULL DEFAULT 0,
    "productViews" INTEGER NOT NULL DEFAULT 0,
    "addToCartClicks" INTEGER NOT NULL DEFAULT 0,
    "checkoutClicks" INTEGER NOT NULL DEFAULT 0,
    "socialClicks" INTEGER NOT NULL DEFAULT 0,
    "searchCount" INTEGER NOT NULL DEFAULT 0,
    "mobileViews" INTEGER NOT NULL DEFAULT 0,
    "desktopViews" INTEGER NOT NULL DEFAULT 0,
    "langArm" INTEGER NOT NULL DEFAULT 0,
    "langRu" INTEGER NOT NULL DEFAULT 0,
    "langEn" INTEGER NOT NULL DEFAULT 0,
    "refInstagram" INTEGER NOT NULL DEFAULT 0,
    "refFacebook" INTEGER NOT NULL DEFAULT 0,
    "refGoogle" INTEGER NOT NULL DEFAULT 0,
    "refDirect" INTEGER NOT NULL DEFAULT 0,
    "refOther" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AnalyticsDaily_pkey" PRIMARY KEY ("date")
);

-- CreateTable
CREATE TABLE "ProductAnalytics" (
    "productId" INTEGER NOT NULL,
    "viewsCount" INTEGER NOT NULL DEFAULT 0,
    "cartAdds" INTEGER NOT NULL DEFAULT 0,
    "lastViewedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductAnalytics_pkey" PRIMARY KEY ("productId")
);

-- CreateTable
CREATE TABLE "SearchQueryLog" (
    "query" TEXT NOT NULL,
    "displayQuery" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 1,
    "zeroResultCount" INTEGER NOT NULL DEFAULT 0,
    "lastSearchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SearchQueryLog_pkey" PRIMARY KEY ("query")
);

-- CreateIndex
CREATE INDEX "ProductAnalytics_viewsCount_idx" ON "ProductAnalytics"("viewsCount");

-- CreateIndex
CREATE INDEX "SearchQueryLog_count_idx" ON "SearchQueryLog"("count");

-- AddForeignKey
ALTER TABLE "ProductAnalytics" ADD CONSTRAINT "ProductAnalytics_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;
