import { hash } from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function seed() {
  console.log("Seeding database...");

  // 1. Create admin user
  const hashedPassword = await hash("admin123", 4);
  const admin = await db.adminUser.upsert({
    where: { email: "admin@chillilounge.com" },
    update: {},
    create: { email: "admin@chillilounge.com", password: hashedPassword },
  });
  console.log("Admin user created:", admin.email);

  // 2. Create counters
  for (const key of ["dine_in", "delivery", "takeaway"]) {
    await db.counter.upsert({
      where: { key },
      update: {},
      create: { key, value: 0 },
    });
  }
  console.log("Counters seeded: dine_in, delivery, takeaway");

  // 3. Create categories
  const categoriesData = [
    { name: "Starters", emoji: "🍗", sortOrder: 0 },
    { name: "Biryani", emoji: "🍚", sortOrder: 1 },
    { name: "Rice & Noodles", emoji: "🍜", sortOrder: 2 },
    { name: "Seafood Specials", emoji: "🦐", sortOrder: 3 },
    { name: "Beverages", emoji: "🥤", sortOrder: 4 },
  ];

  const categoryMap: Record<string, string> = {};
  for (const cat of categoriesData) {
    const created = await db.menuCategory.create({ data: cat });
    categoryMap[cat.name] = created.id;
    console.log(`Category created: ${cat.emoji} ${cat.name}`);
  }

  // 4. Create menu items
  const menuItems = [
    // Starters
    { name: "Chicken 65", description: "Spicy deep-fried chicken, curry leaf tempering", price: 280, category: "Starters" },
    { name: "Chicken BBQ", description: "Charcoal grilled, house marinade", price: 340, category: "Starters" },
    { name: "Prawns Fry", description: "Pan tossed with Andhra spices", price: 380, category: "Starters" },
    { name: "Fish Fingers", description: "Crumb fried, served with dip", price: 320, category: "Starters" },
    // Biryani
    { name: "Chicken Biryani", description: "Slow-cooked dum style, raita included", price: 350, category: "Biryani" },
    { name: "Prawns Biryani", description: "Coastal style, mild spice", price: 420, category: "Biryani" },
    { name: "Fish Biryani", description: "Boneless fillets, fragrant rice", price: 400, category: "Biryani" },
    // Rice & Noodles
    { name: "Chicken Fried Rice", description: "Wok tossed, soy and pepper", price: 220, category: "Rice & Noodles" },
    { name: "Veg Fried Rice", description: "Mixed vegetables, garlic", price: 180, category: "Rice & Noodles" },
    { name: "Chicken Noodles", description: "Hakka style, schezwan option", price: 240, category: "Rice & Noodles" },
    // Seafood
    { name: "Prawns Masala", description: "Rich onion tomato gravy", price: 450, category: "Seafood Specials" },
    { name: "Fish Curry", description: "Tangy tamarind base", price: 380, category: "Seafood Specials" },
    { name: "Grilled Fish", description: "Whole fillet, herb butter", price: 480, category: "Seafood Specials" },
    // Beverages
    { name: "Fresh Lime Soda", description: "Sweet or salted", price: 90, category: "Beverages" },
    { name: "Mocktail", description: "Ask for today's special flavor", price: 150, category: "Beverages" },
    { name: "Soft Drink", description: "330ml can", price: 80, category: "Beverages" },
  ];

  for (let i = 0; i < menuItems.length; i++) {
    const item = menuItems[i];
    await db.menuItem.create({
      data: {
        name: item.name,
        description: item.description,
        price: item.price,
        categoryId: categoryMap[item.category],
        sortOrder: i,
        available: true,
      },
    });
  }
  console.log(`${menuItems.length} menu items created`);

  // 5. Create settings
  await db.setting.upsert({
    where: { key: "takeaway_enabled" },
    update: {},
    create: { key: "takeaway_enabled", value: "false" },
  });
  console.log("Settings seeded: takeaway_enabled = false");

  console.log("Seed complete!");
  await db.$disconnect();
}

seed().catch((e) => {
  console.error("Seed error:", e);
  process.exit(1);
});