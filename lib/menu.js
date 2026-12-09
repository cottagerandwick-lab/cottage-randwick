// Menu data for the SCREENSHOT UI (dark + orange food-app design).
// Verified prices are copied from the first build's menu (which reproduced
// the original site's prices). Anything marked PROPOSED was not on the
// original site / not verified — it comes from the screenshot UI brief
// only, and must be confirmed by Faraz / the store before going live.

export const CATEGORIES = [
  { id: "burgers", label: "Burgers", emoji: "🍔" },
  { id: "pizza", label: "Pizza", emoji: "🍕" },
  { id: "salads", label: "Salads", emoji: "🥗" },
  { id: "drinks", label: "Drinks", emoji: "🥤" },
  { id: "fries", label: "Fries", emoji: "🍟" },
];

export const MENU = [
  // --- Burgers ---
  {
    id: "bbq-bacon-burger",
    name: "BBQ Bacon Burger",
    price: 7.49, // PROPOSED — screenshot-UI detail price, NOT verified from the original site
    rating: 4.9,
    reviews: 328,
    badge: "Bestseller",
    cat: "burgers",
    emoji: "🍔",
    desc: "Flame-grilled beef patty with smoky BBQ sauce, crispy bacon, melted cheese, lettuce and tomato in a toasted brioche bun.",
  },
  {
    id: "cheeseburger",
    name: "Cheeseburger",
    price: 13.0, // verified (original site)
    rating: 4.7,
    reviews: 320,
    badge: null,
    cat: "burgers",
    emoji: "🍔",
    desc: "Smashed beef patty with melted American cheese, lettuce, tomato, red onion and our house burger sauce in a toasted brioche bun.",
  },
  {
    id: "double-decker",
    name: "Double Decker",
    price: 18.0, // verified (original site)
    rating: 4.8,
    reviews: 265,
    badge: null,
    cat: "burgers",
    emoji: "🍔",
    desc: "Two smashed beef patties, double cheese, pickles, tomato and onion stacked high in a sesame brioche bun. Big appetite required.",
  },
  {
    id: "fried-chicken-burger",
    name: "Fried Chicken Burger",
    price: 13.0, // verified (original site)
    rating: 4.8,
    reviews: 265,
    badge: "Hot",
    cat: "burgers",
    emoji: "🍔",
    desc: "Crispy golden fried chicken fillet with crunchy slaw, pickles and honey-mayo in a soft toasted bun. Crunch in every bite.",
  },
  {
    id: "chicken-royale",
    name: "Chicken Royale",
    price: 13.99, // verified (original site)
    rating: 4.6,
    reviews: 154,
    badge: null,
    cat: "burgers",
    emoji: "🍔",
    desc: "Flame-grilled chicken breast with melted cheese, fresh lettuce, tomato and garlic aioli — a Cottage classic.",
  },
  {
    id: "veg-burger",
    name: "Veg Burger",
    price: 13.0, // verified (original site)
    rating: 4.5,
    reviews: 121,
    badge: null,
    cat: "burgers",
    emoji: "🍔",
    desc: "Crisp vegetable patty with lettuce, tomato, red onion and our signature sauce. Fresh, crunchy and full of flavour.",
  },
  // --- Signature / Cottage favourites ---
  {
    id: "shawarma",
    name: "Arabic Chicken Shawarma",
    price: 14.9, // verified (original site)
    rating: 4.9,
    reviews: 412,
    badge: "Bestseller",
    cat: "signature",
    emoji: "🥙",
    desc: "Char-grilled marinated chicken shaved off the spit, wrapped in warm flatbread with garlic sauce, pickles, fries and fresh salad — the wrap Randwick queues for.",
  },
  {
    id: "mixed-grill",
    name: "Cottage Mixed Grill",
    price: 24.9, // verified (original site)
    rating: 4.9,
    reviews: 287,
    badge: "Bestseller",
    cat: "signature",
    emoji: "🍢",
    desc: "A generous platter of grilled kebabs and chicken with warm flatbread, hummus, garlic dip, pickles and salad — made for sharing.",
  },
  {
    id: "lamb-kebab-plate",
    name: "Lamb Kebab Plate",
    price: 18.9, // PROPOSED — no verified price from the original site
    rating: 4.8,
    reviews: 196,
    badge: null,
    cat: "signature",
    emoji: "🍢",
    desc: "Char-grilled lamb kebabs with warm flatbread, garlic dip, pickles and fresh salad.",
  },
  // --- Pizza ---
  {
    id: "margherita",
    name: "Woodfired Margherita",
    price: 15.9, // verified (original site)
    rating: 4.7,
    reviews: 176,
    badge: null,
    cat: "pizza",
    emoji: "🍕",
    desc: "San Marzano-style tomato base, fresh mozzarella and basil on a blistered woodfired crust.",
  },
  {
    id: "bbq-chicken-pizza",
    name: "BBQ Chicken Pizza",
    price: 19.9, // verified (original site)
    rating: 4.6,
    reviews: 143,
    badge: null,
    cat: "pizza",
    emoji: "🍕",
    desc: "Smoky BBQ base loaded with grilled chicken, red onion, mozzarella and a swirl of BBQ sauce.",
  },
  {
    id: "beef-pepperoni-pizza",
    name: "Beef Pepperoni Pizza",
    price: 19.9, // PROPOSED — no verified price from the original site
    rating: 4.7,
    reviews: 158,
    badge: null,
    cat: "pizza",
    emoji: "🍕",
    desc: "Beef pepperoni, mozzarella and tomato sauce on a woodfired crust.",
  },
  // --- Salads ---
  {
    id: "caesar-salad",
    name: "Chicken Caesar Salad",
    price: 13.9, // verified (original site)
    rating: 4.7,
    reviews: 158,
    badge: null,
    cat: "salads",
    emoji: "🥗",
    desc: "Grilled chicken, crisp cos lettuce, parmesan, croutons and creamy Caesar dressing.",
  },
  {
    id: "garden-salad",
    name: "Garden Salad",
    price: 10.9, // verified (original site)
    rating: 4.6,
    reviews: 97,
    badge: null,
    cat: "salads",
    emoji: "🥗",
    desc: "Fresh garden greens, tomato, cucumber, red onion and olives with a light lemon-herb dressing.",
  },
  // --- Fries ---
  {
    id: "chips",
    name: "Chips — Small",
    price: 5.0, // verified (original site)
    rating: 4.7,
    reviews: 302,
    badge: null,
    cat: "fries",
    emoji: "🍟",
    desc: "Golden, crispy and seasoned — our famous chips, cooked fresh to order.",
  },
  {
    id: "schnitzel-fries",
    name: "Schnitzel Fries",
    price: 18.9, // verified (original site)
    rating: 4.8,
    reviews: 233,
    badge: "Hot",
    cat: "fries",
    emoji: "🍟",
    desc: "Crispy fries loaded with chopped chicken schnitzel, melted cheese sauce, garlic aioli and herbs. The full works.",
  },
  {
    id: "loaded-fries",
    name: "Loaded Fries (Veg)",
    price: 16.9, // verified (original site)
    rating: 4.6,
    reviews: 148,
    badge: null,
    cat: "fries",
    emoji: "🍟",
    desc: "Golden fries piled with cheese sauce, jalapeños, diced veg and a drizzle of house sauce. Veg, but never boring.",
  },
];

export const DRINKS = [
  { id: "iced-cola", name: "Iced Cola", note: "Chilled glass · 375ml", price: 4.5, emoji: "🥤" },
  { id: "soft-drink-can", name: "Soft Drink Can", note: "Coke, Sprite, Fanta & more · 375ml", price: 3.5, emoji: "🥤" },
  { id: "mint-lemonade", name: "Fresh Mint Lemonade", note: "Made in-store daily", price: 6.5, emoji: "🥤" },
  { id: "bottled-water", name: "Bottled Water", note: "Still · 600ml", price: 3.0, emoji: "🥤" },
];

export const POPULAR_IDS = [
  "shawarma",
  "fried-chicken-burger",
  "mixed-grill",
  "cheeseburger",
  "schnitzel-fries",
];

export const FAVOURITE_IDS = ["shawarma", "lamb-kebab-plate", "beef-pepperoni-pizza"];

export const SIZES = [
  { id: "regular", label: "Regular", add: 0 },
  { id: "large", label: "Large", add: 3 },
  { id: "xl", label: "XL", add: 5 },
];

export const EXTRAS = [
  { id: "cheese", label: "Extra Cheese", add: 1.5, on: true },
  { id: "bacon", label: "Add Bacon", add: 2.5, on: false },
  { id: "sauce", label: "Extra Sauce", add: 0.5, on: false },
];

// Today's Deal: Double Decker Burger Combo, 25% OFF badge (as in the
// screenshot). Deal price $17.90 as coded in the first build — NOT 25% off
// $18.00 ($13.50); the 25% badge is the screenshot's presentation.
export const DEAL_PRICE = 17.9;
export const DELIVERY_FEE = 4.9;

export const STORE = {
  name: "Cottage Randwick",
  address: "136 Avoca Street, Randwick NSW 2031",
  phone: "+61 401 402 736",
  phoneHref: "tel:+61401402736",
  email: "cottagerandwick@gmail.com",
  directions:
    "https://www.google.com/maps/search/?api=1&query=136+Avoca+Street+Randwick+NSW+2031",
  // Opening hours as given in the screenshot-UI brief: 10 AM – 10 PM.
  // (The first build used a Mon–Thu / Fri–Sat / Sun split — that was a
  // proposal, NOT verified. This single line replaces it here.)
  hoursLine: "10 AM – 10 PM",
  hours: [{ days: "Every day", time: "10 AM – 10 PM" }],
};

export function money(n) {
  return `$${n.toFixed(2)}`;
}

export function dishById(id) {
  return MENU.find((d) => d.id === id) || null;
}

export function drinkAsDish(drink) {
  return {
    id: drink.id,
    name: drink.name,
    price: drink.price,
    rating: 4.8,
    reviews: 210,
    badge: null,
    cat: "drinks",
    emoji: drink.emoji,
    desc: `${drink.note}. Chilled and ready to go with any meal.`,
  };
}
