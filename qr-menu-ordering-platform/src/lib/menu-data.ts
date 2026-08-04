export interface MenuItem {
  name: string;
  description: string;
  price: number;
}

export interface MenuCategory {
  id: string;
  name: string;
  emoji: string;
  items: MenuItem[];
}

// ============================================================
// MENU DATA — Edit prices and items here
// ============================================================
export const menuCategories: MenuCategory[] = [
  {
    id: "starters",
    name: "Starters",
    emoji: "🍗",
    items: [
      {
        name: "Chicken 65",
        description: "Spicy deep-fried chicken, curry leaf tempering",
        price: 280,
      },
      {
        name: "Chicken BBQ",
        description: "Charcoal grilled, house marinade",
        price: 340,
      },
      {
        name: "Prawns Fry",
        description: "Pan tossed with Andhra spices",
        price: 380,
      },
      {
        name: "Fish Fingers",
        description: "Crumb fried, served with dip",
        price: 320,
      },
    ],
  },
  {
    id: "biryani",
    name: "Biryani",
    emoji: "🍚",
    items: [
      {
        name: "Chicken Biryani",
        description: "Slow-cooked dum style, raita included",
        price: 350,
      },
      {
        name: "Prawns Biryani",
        description: "Coastal style, mild spice",
        price: 420,
      },
      {
        name: "Fish Biryani",
        description: "Boneless fillets, fragrant rice",
        price: 400,
      },
    ],
  },
  {
    id: "rice-noodles",
    name: "Rice & Noodles",
    emoji: "🍜",
    items: [
      {
        name: "Chicken Fried Rice",
        description: "Wok tossed, soy and pepper",
        price: 220,
      },
      {
        name: "Veg Fried Rice",
        description: "Mixed vegetables, garlic",
        price: 180,
      },
      {
        name: "Chicken Noodles",
        description: "Hakka style, schezwan option",
        price: 240,
      },
    ],
  },
  {
    id: "seafood",
    name: "Seafood Specials",
    emoji: "🦐",
    items: [
      {
        name: "Prawns Masala",
        description: "Rich onion tomato gravy",
        price: 450,
      },
      {
        name: "Fish Curry",
        description: "Tangy tamarind base",
        price: 380,
      },
      {
        name: "Grilled Fish",
        description: "Whole fillet, herb butter",
        price: 480,
      },
    ],
  },
  {
    id: "beverages",
    name: "Beverages",
    emoji: "🥤",
    items: [
      {
        name: "Fresh Lime Soda",
        description: "Sweet or salted",
        price: 90,
      },
      {
        name: "Mocktail",
        description: "Ask for today's special flavor",
        price: 150,
      },
      {
        name: "Soft Drink",
        description: "330ml can",
        price: 80,
      },
    ],
  },
];