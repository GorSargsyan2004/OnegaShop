const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log("Starting DB purge...");
  
  try {
    // 1. Data Purge (Sequential Order)
    console.log("Deleting OrderItems...");
    await prisma.$executeRaw`DELETE FROM "OrderItem"`;
    
    console.log("Deleting CartItems...");
    await prisma.$executeRaw`DELETE FROM "CartItem"`;
    
    console.log("Deleting BlogPosts...");
    await prisma.$executeRaw`DELETE FROM "BlogPost"`;
    
    console.log("Deleting FeaturedCollections CASCADE...");
    await prisma.$executeRaw`DELETE FROM "FeaturedCollection" CASCADE`;
    
    console.log("Deleting Products CASCADE...");
    await prisma.$executeRaw`DELETE FROM "Product" CASCADE`;

    console.log("Data purge complete. Starting Seed Regeneration...");

    // 2. Generate 10 unique Product records
    const productsData = [
      { id: 1, name: "Hydrating Cleanser", cat: "Skincare", sub1: "Cleansers", img: "🧼", price: 1500 },
      { id: 2, name: "Vitamin C Serum", cat: "Skincare", sub1: "Serums", img: "💧", price: 3200 },
      { id: 3, name: "Matte Lipstick", cat: "Makeup", sub1: "Lips", img: "💄", price: 1200 },
      { id: 4, name: "Night Repair Cream", cat: "Skincare", sub1: "Moisturizers", img: "🌙", price: 4500 },
      { id: 5, name: "Ocean Breeze Perfume", cat: "Fragrance", sub1: "Women", img: "🌊", price: 6000 },
      { id: 6, name: "Sunscreen SPF 50", cat: "Skincare", sub1: "Sun Care", img: "☀️", price: 2100 },
      { id: 7, name: "Volume Mascara", cat: "Makeup", sub1: "Eyes", img: "👁️", price: 1800 },
      { id: 8, name: "Rose Blush", cat: "Makeup", sub1: "Face", img: "🌸", price: 1400 },
      { id: 9, name: "Men's Cologne", cat: "Fragrance", sub1: "Men", img: "🌲", price: 5500 },
      { id: 10, name: "Charcoal Face Mask", cat: "Skincare", sub1: "Masks", img: "⚫", price: 2500 }
    ];

    const products = [];
    for (const p of productsData) {
      const product = await prisma.product.create({
        data: {
          id: p.id,
          name: {
            "en": p.name,
            "ru": `${p.name} (ru)`,
            "arm": `${p.name} (arm)`
          },
          description: {
            "en": `Experience the best ${p.name}. High quality ingredients.`,
            "ru": `Испытайте лучший ${p.name}. Высококачественные ингредиенты.`,
            "arm": `Փորձեք լավագույն ${p.name}: Բարձրորակ բաղադրիչներ:`
          },
          price: p.price,
          quantity: 20 + p.id * 5,
          category: p.cat,
          subcategory1: p.sub1,
          isNew: p.id % 3 === 0,
          isAvailable: true,
          image: p.img,
          requestsCount: p.id * 10 // simulating likes
        }
      });
      products.push(product);
      console.log(`Created Product: ${product.id}`);
    }

    // Generate 2 unique FeaturedCollection records
    const collectionsData = [
      {
        title: { "en": "Summer Essentials", "ru": "Летняя коллекция", "arm": "Ամառային տեսականի" },
        handle: "summer-essentials",
        productIds: [1, 2, 6, 8]
      },
      {
        title: { "en": "Bestsellers", "ru": "Хиты продаж", "arm": "Լավագույն վաճառքներ" },
        handle: "bestsellers",
        productIds: [2, 3, 4, 7]
      }
    ];

    for (const c of collectionsData) {
      const collection = await prisma.featuredCollection.create({
        data: {
          title: c.title,
          handle: c.handle,
          products: {
            connect: c.productIds.map(id => ({ id }))
          }
        }
      });
      console.log(`Created FeaturedCollection: ${collection.handle}`);
    }

    // Generate 5 unique BlogPost records with dates descending
    const blogTitles = [
      "The Ultimate Summer Skincare Routine",
      "Why You Need Vitamin C Every Day",
      "Top 5 Makeup Trends for 2026",
      "How to Choose the Right Perfume",
      "Understanding SPF: A Complete Guide"
    ];

    for (let i = 0; i < 5; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i * 5); // each post is 5 days older

      const blog = await prisma.blogPost.create({
        data: {
          title: {
            "en": blogTitles[i],
            "ru": `${blogTitles[i]} (ru)`,
            "arm": `${blogTitles[i]} (arm)`
          },
          content: {
            "en": `This is the full content for ${blogTitles[i]}...`,
            "ru": `Это полный контент для ${blogTitles[i]}...`,
            "arm": `Սա ամբողջական բովանդակությունն է ${blogTitles[i]}-ի համար...`
          },
          date: date,
          images: [
            ['📝', '📸', '✨', '📰', '🌟'][i],
            ['📖', '🖼️', '⭐', '🎨', '🔥'][i]
          ]
        }
      });
      console.log(`Created BlogPost: ${blog.id}`);
    }

    console.log("Seed Regeneration complete.");

    // Verification
    const productCount = await prisma.product.count();
    const collectionCount = await prisma.featuredCollection.count();
    const blogCount = await prisma.blogPost.count();

    console.log(`\nVerification Counts:
      Products: ${productCount}
      Collections: ${collectionCount}
      BlogPosts: ${blogCount}
    `);

  } catch (error) {
    console.error("Error during seed:", error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
