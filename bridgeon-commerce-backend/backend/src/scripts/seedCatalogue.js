import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { Category } from "../models/Category.js";
import { Product } from "../models/Product.js";

const categories = [
  { name: "Electronics", description: "Everyday electronic accessories.", imageUrl: "/catalogue-images/electronics.svg" },
  { name: "Home & Living", description: "Practical products for the home.", imageUrl: "/catalogue-images/home-living.svg" },
  { name: "Stationery", description: "Writing and desk supplies.", imageUrl: "/catalogue-images/stationery.svg" },
];

const products = [
  { sku: "DEMO-EL-01", name: "Wireless Mouse", category: "Electronics", price: 24.99, stock: 45 },
  { sku: "DEMO-EL-02", name: "USB-C Hub", category: "Electronics", price: 39.99, stock: 28 },
  { sku: "DEMO-EL-03", name: "Desk Headphones", category: "Electronics", price: 59.99, stock: 19 },
  { sku: "DEMO-EL-04", name: "Portable Charger", category: "Electronics", price: 29.99, stock: 32 },
  { sku: "DEMO-HL-01", name: "LED Desk Lamp", category: "Home & Living", price: 34.99, stock: 24 },
  { sku: "DEMO-HL-02", name: "Ceramic Mug", category: "Home & Living", price: 12.50, stock: 60 },
  { sku: "DEMO-HL-03", name: "Storage Basket", category: "Home & Living", price: 19.99, stock: 36 },
  { sku: "DEMO-ST-01", name: "Hardcover Notebook", category: "Stationery", price: 14.99, stock: 50 },
  { sku: "DEMO-ST-02", name: "Gel Pen Set", category: "Stationery", price: 8.99, stock: 75 },
  { sku: "DEMO-ST-03", name: "Weekly Planner", category: "Stationery", price: 16.99, stock: 42 },
];

try {
  await connectDatabase();
  await Promise.all([Category.init(), Product.init()]);
  const categoryIds = new Map();
  let createdCategories = 0;
  let createdProducts = 0;
  const timestamps = { createdAt: new Date(), updatedAt: new Date() };
  for (const category of categories) {
    const nameKey = category.name.toLowerCase();
    const result = await Category.updateOne({ nameKey }, { $setOnInsert: { ...category, nameKey, ...timestamps } }, { upsert: true, timestamps: false });
    createdCategories += result.upsertedCount;
    await Category.updateOne({ nameKey, $or: [{ imageUrl: { $exists: false } }, { imageUrl: "" }, { imageUrl: null }] }, { $set: { imageUrl: category.imageUrl } }, { timestamps: false });
    categoryIds.set(category.name, (await Category.findOne({ nameKey }).select("_id"))._id);
  }
  for (const product of products) {
    const productImage = `/catalogue-images/${product.sku.toLowerCase()}.svg`;
    const result = await Product.updateOne({ sku: product.sku }, {
      $setOnInsert: { ...product, category: categoryIds.get(product.category), imageUrl: productImage, status: "active", description: `Demo catalogue item: ${product.name}.`, ...timestamps },
    }, { upsert: true, timestamps: false });
    createdProducts += result.upsertedCount;
    await Product.updateOne({ sku: product.sku, $or: [{ imageUrl: { $exists: false } }, { imageUrl: "" }, { imageUrl: null }] }, { $set: { imageUrl: productImage } }, { timestamps: false });
  }
  console.log(`Demo catalogue ready. Created ${createdCategories} categories and ${createdProducts} products.`);
} catch (error) {
  console.error(`Demo catalogue seed failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
