// Menu data reproduced exactly from the finalized cottage-randwick UI.
// Prices, ratings, review counts, badges and descriptions are verbatim.
// Do not round, normalise or "correct" them.

export const CATEGORIES = [
  { id: "burgers", label: "Burgers", img: "cheeseburger.jpg" },
  { id: "pizza", label: "Pizza", img: "pizza.webp" },
  { id: "salads", label: "Salads", img: "caesar-salad.jpg" },
  { id: "drinks", label: "Drinks", img: "cola.jpg" },
  { id: "fries", label: "Fries", img: "chips.jpg" },
];

export const MENU = [
  {
    id: "shawarma",
    name: "Arabic Chicken Shawarma",
    price: 14.9,
    rating: 4.9,
    reviews: 412,
    badge: "Bestseller",
    cat: "signature",
    img: "hero-shawarma.jpg",
    desc: "Char-grilled marinated chicken shaved off the spit, wrapped in warm flatbread with garlic sauce, pickles, fries and fresh salad — the wrap Randwick queues for.",
  },
  {
    id: "cheeseburger",
    name: "Cheeseburger",
    price: 13.0,
    rating: 4.7,
    reviews: 320,
    badge: null,
    cat: "burgers",
    img: "cheeseburger.jpg",
    desc: "Smashed beef patty with melted American cheese, lettuce, tomato, red onion and our house burger sauce in a toasted brioche bun.",
  },
  {
    id: "double-decker",
    name: "Double Decker",
    price: 18.0,
    rating: 4.8,
    reviews: 265,
    badge: null,
    cat: "burgers",
    img: "double-decker.jpg",
    desc: "Two smashed beef patties, double cheese, pickles, tomato and onion stacked high in a sesame brioche bun. Big appetite required.",
  },
  {
    id: "fried-chicken-burger",
    name: "Fried Chicken Burger",
    price: 13.0,
    rating: 4.8,
    reviews: 265,
    badge: "Hot",
    cat: "burgers",
    img: "fried-chicken.jpg",
    desc: "Crispy golden fried chicken fillet with crunchy slaw, pickles and honey-mayo in a soft toasted bun. Crunch in every bite.",
  },
  {
    id: "chicken-royale",
    name: "Chicken Royale",
    price: 13.99,
    rating: 4.6,
    reviews: 154,
    badge: null,
    cat: "burgers",
    img: "chicken-royale.jpg",
    desc: "Flame-grilled chicken breast with melted cheese, fresh lettuce, tomato and garlic aioli — a Cottage classic.",
  },
  {
    id: "veg-burger",
    name: "Veg Burger",
    price: 13.0,
    rating: 4.5,
    reviews: 121,
    badge: null,
    cat: "burgers",
    img: "veg-burger.jpg",
    desc: "Crisp vegetable patty with lettuce, tomato, red onion and our signature sauce. Fresh, crunchy and full of flavour.",
  },
  {
    id: "mixed-grill",
    name: "Cottage Mixed Grill",
    price: 24.9,
    rating: 4.9,
    reviews: 287,
    badge: "Bestseller",
    cat: "signature",
    img: "mixed-grill.jpg",
    desc: "A generous platter of grilled kebabs and chicken with warm flatbread, hummus, garlic dip, pickles and salad — made for sharing.",
  },
  {
    id: "margherita",
    name: "Woodfired Margherita",
    price: 15.9,
    rating: 4.7,
    reviews: 176,
    badge: null,
    cat: "pizza",
    img: "pizza.webp",
    desc: "San Marzano-style tomato base, fresh mozzarella and basil on a blistered woodfired crust.",
  },
  {
    id: "bbq-chicken-pizza",
    name: "BBQ Chicken Pizza",
    price: 19.9,
    rating: 4.6,
    reviews: 143,
    badge: null,
    cat: "pizza",
    img: "pizza2.jpg",
    desc: "Smoky BBQ base loaded with grilled chicken, red onion, mozzarella and a swirl of BBQ sauce.",
  },
  {
    id: "caesar-salad",
    name: "Chicken Caesar Salad",
    price: 13.9,
    rating: 4.7,
    reviews: 158,
    badge: null,
    cat: "salads",
    img: "caesar-salad.jpg",
    desc: "Grilled chicken, crisp cos lettuce, parmesan, croutons and creamy Caesar dressing.",
  },
  {
    id: "garden-salad",
    name: "Garden Salad",
    price: 10.9,
    rating: 4.6,
    reviews: 97,
    badge: null,
    cat: "salads",
    img: "garden-salad.jpg",
    desc: "Fresh garden greens, tomato, cucumber, red onion and olives with a light lemon-herb dressing.",
  },
  {
    id: "chips",
    name: "Chips — Small",
    price: 5.0,
    rating: 4.7,
    reviews: 302,
    badge: null,
    cat: "fries",
    img: "chips.jpg",
    desc: "Golden, crispy and seasoned — our famous chips, cooked fresh to order.",
  },
  {
    id: "schnitzel-fries",
    name: "Schnitzel Fries",
    price: 18.9,
    rating: 4.8,
    reviews: 233,
    badge: "Hot",
    cat: "fries",
    img: "schnitzel-fries.jpg",
    desc: "Crispy fries loaded with chopped chicken schnitzel, melted cheese sauce, garlic aioli and herbs. The full works.",
  },
  {
    id: "loaded-fries",
    name: "Loaded Fries (Veg)",
    price: 16.9,
    rating: 4.6,
    reviews: 148,
    badge: null,
    cat: "fries",
    img: "loaded-fries.jpg",
    desc: "Golden fries piled with cheese sauce, jalapeños, diced veg and a drizzle of house sauce. Veg, but never boring.",
  },
];

export const DRINKS = [
  { id: "iced-cola", name: "Iced Cola", note: "Chilled glass · 375ml", price: 4.5, img: "cola.jpg" },
  { id: "soft-drink-can", name: "Soft Drink Can", note: "Coke, Sprite, Fanta & more · 375ml", price: 3.5, img: "cola.jpg" },
  { id: "mint-lemonade", name: "Fresh Mint Lemonade", note: "Made in-store daily", price: 6.5, img: "cola.jpg" },
  { id: "bottled-water", name: "Bottled Water", note: "Still · 600ml", price: 3.0, img: "cola.jpg" },
];

export const POPULAR_IDS = [
  "shawarma",
  "fried-chicken-burger",
  "mixed-grill",
  "cheeseburger",
  "schnitzel-fries",
];

export const REVIEWS = [
  {
    name: "Sarah M.",
    place: "Randwick local",
    text: "The Arabic shawarma tastes like home — juicy chicken, proper garlic sauce, wrapped tight and toasted. This is our family's Friday night spot now.",
  },
  {
    name: "Daniel K.",
    place: "Coogee",
    text: "Best burgers on Avoca Street, no contest. The Double Decker is massive and the chips are always crispy. Pickup is ready in ten minutes, every time.",
  },
  {
    name: "Priya S.",
    place: "Kingsford",
    text: "Dined in with the kids last weekend. Warm welcome, generous mixed grill platter, and the loaded fries disappeared in minutes. We'll be back.",
  },
];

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

// Deal price as coded in the finalized UI ($17.90), not 25% off $18.00.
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
  hours: [
    { days: "Mon – Thu", time: "11:00 am – 10:00 pm" },
    { days: "Fri – Sat", time: "11:00 am – 11:00 pm" },
    { days: "Sunday", time: "11:00 am – 9:00 pm" },
  ],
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
    img: drink.img,
    desc: `${drink.note}. Chilled and ready to go with any meal.`,
  };
}
