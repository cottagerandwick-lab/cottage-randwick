// Menu data — REBUILT 10 Dec 2026 from Faraz's COMPLETE real menu photos
// (workspace/user/media_library/image/79, 54, 20, ed — combined menu is
// primary where images conflict). Every name, description and price below
// comes from those photos. No invented/proposed prices remain.
//
// Per-dish sizes: each dish carries its own `sizes: [{id, label, price}]`
// taken from the real menu — pizzas Medium/Large/Family, burgers
// Single/Double, shawarma rolls Single/Combo, chips Small/Medium/Large,
// salads Medium/Large, dips Small/Medium/Large, skewer plates
// Single/Double/Triple, snack pack Large/X-Large. `price` is always the
// first (lowest) size price, shown on cards as the from-price.
// `combo: true` = the menu offers "Make it a Combo +$7" (regular chips +
// 375ml can or water) for that dish.
//
// image = original UI photo (public/images/); icon = single-colour SVG line
// icon key used only where no original photo exists for that dish/category.
//
// FLAGGED CONFLICTS (see README.md):
// (1) Loaded Fries (Veg) $10 / Schnitzel Fries $15 on the burgers page vs
//     $16.90 / $18.90 on the combined menu — combined-menu values used.
// (2) Arabic Shawarma Plate meat choice "Chicken, Lamb or Mix" (shawarma
//     page) vs "Chicken or Beef" (combined menu) — "Chicken, Lamb or Mix" used.

const PIZZA_SIZES = [
  { id: "medium", label: 'Medium 9"', price: 22 },
  { id: "large", label: 'Large 12"', price: 29 },
  { id: "family", label: 'Family 15"', price: 35 },
];
const KEBAB_CRUST_SIZES = [
  { id: "medium", label: 'Medium 9"', price: 24 },
  { id: "large", label: 'Large 12"', price: 31 },
  { id: "family", label: 'Family 15"', price: 37 },
];
const BURGER_SIZES = [
  { id: "single", label: "Single", price: 13 },
  { id: "double", label: "Double", price: 18 },
];
const SINGLE_PRICE = (p) => [{ id: "single", label: "Single", price: p }];

export const CATEGORIES = [
  { id: "burgers", label: "Burgers", image: "/images/classic-burger.jpg", icon: null },
  { id: "pizza", label: "Pizza", image: "/images/profile/profile-pizzas-spread.jpg", icon: null },
  { id: "shawarma", label: "Shawarma", image: "/images/profile/profile-shawarma-roll.jpg", icon: null },
  { id: "rolls", label: "Rolls", image: "/images/shawarma.jpg", icon: null },
  { id: "plates", label: "Plates", image: "/images/profile/profile-grill-combo-mixed-plate.jpg", icon: null },
  { id: "fries", label: "Fries", image: "/images/internet/chips.jpg", icon: "fries" },
  { id: "shakes", label: "Shakes", image: "/images/internet/chocolate-shake.jpg", icon: "drink" },
  { id: "desserts", label: "Desserts", image: "/images/internet/trilice-cake.jpg", icon: "cake" },
  { id: "salads", label: "Salads", image: "/images/internet/tabouli.webp", icon: "salad" },
  { id: "dips", label: "Dips", image: "/images/internet/hummus-dip.webp", icon: "salad" },
];

export const MENU = [
  // TEMP-TEST-ITEM-START — temporary $1 Square test item (Faraz, 11 Dec 2026).
  // DELETE this whole block (TEMP-TEST-ITEM-START to TEMP-TEST-ITEM-END)
  // immediately after the production test order. Nothing else references it.
  {
    id: "test-item-1-dollar", name: "Test Item — $1", price: 1, rating: 5, reviews: 1,
    badge: null, cat: "burgers", image: "/images/internet/chips.jpg", combo: false,
    sizes: SINGLE_PRICE(1),
    desc: "Temporary test item for Square payment testing. Please do not order.",
  },
  // TEMP-TEST-ITEM-END
  // --- Burgers: Beef, Single $13 / Double $18 ---
  {
    id: "classic-burger", name: "Classic Burger", price: 13, rating: 4.7, reviews: 320,
    badge: null, cat: "burgers", image: "/images/classic-burger.jpg", combo: true,
    sizes: BURGER_SIZES,
    desc: "Smashed beef patty with American cheese on a milk bun — lettuce, tomato, fresh onion & Cottage special sauce.",
  },
  {
    id: "cheeseburger", name: "Cheeseburger", price: 13, rating: 4.7, reviews: 298,
    badge: null, cat: "burgers", image: "/images/classic-burger.jpg", combo: true,
    sizes: BURGER_SIZES,
    desc: "Smashed beef patty with American cheese on a milk bun with pickles, fresh onion & Cottage special sauce.",
  },
  {
    id: "double-decker", name: "Double Decker", price: 13, rating: 4.8, reviews: 265,
    badge: "Bestseller", cat: "burgers", image: "/images/combo-burger.webp", combo: true,
    sizes: BURGER_SIZES,
    desc: "Two smashed beef patties with American cheese on a milk bun, lettuce, pickles, fresh onion & Cottage special sauce.",
  },
  {
    id: "veg-burger", name: "Veg Burger", price: 13, rating: 4.5, reviews: 121,
    badge: null, cat: "burgers", image: "/images/classic-burger.jpg", combo: true,
    sizes: BURGER_SIZES,
    desc: "Veg patty, lettuce, tomato, fresh onion & Cottage special sauce on a milk bun.",
  },
  // --- Burgers: Chicken, $13 ---
  {
    id: "chicken-royale", name: "Chicken Royale", price: 13, rating: 4.6, reviews: 154,
    badge: null, cat: "burgers", image: "/images/classic-burger.jpg", combo: true,
    sizes: SINGLE_PRICE(13),
    desc: "Fresh grilled chicken, cheddar cheese, lettuce, tomato, onion & Cottage special sauce on a soft milky bun.",
  },
  {
    id: "fried-chicken-burger", name: "Fried Chicken Burger", price: 13, rating: 4.8, reviews: 265,
    badge: "Hot", cat: "burgers", image: "/images/spicy-chicken.webp", combo: true,
    sizes: SINGLE_PRICE(13),
    desc: "Crispy fried chicken fillet, lettuce & Cottage special sauce on a soft milk bun.",
  },

  // --- Pizza: Classic, Medium $22 / Large $29 / Family $35 ---
  {
    id: "mexican-pizza", name: "Mexican Pizza", price: 22, rating: 4.7, reviews: 176,
    badge: null, cat: "pizza", image: "/images/internet/mexican-pizza.jpg", combo: false,
    sizes: PIZZA_SIZES,
    desc: "Hot pepperoni, cabanossi, onion, capsicum & jalapeños, topped with mozzarella, oregano & hot chilli.",
  },
  {
    id: "pepperoni-pizza", name: "Pepperoni Pizza", price: 22, rating: 4.8, reviews: 210,
    badge: null, cat: "pizza", image: "/images/internet/pepperoni-pizza.webp", combo: false,
    sizes: PIZZA_SIZES,
    desc: "Pepperoni topped with mozzarella on our classic tomato base.",
  },
  {
    id: "supreme-pizza", name: "Supreme Pizza", price: 22, rating: 4.7, reviews: 168,
    badge: null, cat: "pizza", image: "/images/internet/supreme-pizza.webp", combo: false,
    sizes: PIZZA_SIZES,
    desc: "Cabanossi, pepperoni, onion, capsicum, mushroom, pineapple & olives, topped with mozzarella.",
  },
  {
    id: "margherita-pizza", name: "Margherita Pizza", price: 22, rating: 4.7, reviews: 182,
    badge: null, cat: "pizza", image: "/images/internet/margherita-pizza.jpg", combo: false,
    sizes: PIZZA_SIZES,
    desc: "Classic tomato base topped with mozzarella.",
  },
  // --- Pizza: Chicken ---
  {
    id: "chicken-fajita-pizza", name: "Chicken Fajita Pizza", price: 22, rating: 4.7, reviews: 143,
    badge: null, cat: "pizza", image: "/images/internet/chicken-fajita-pizza.jpg", combo: false,
    sizes: PIZZA_SIZES,
    desc: "Fajita chicken, onion, green capsicum, tomato & black olives, topped with mozzarella.",
  },
  {
    id: "chicken-tikka-pizza", name: "Chicken Tikka Pizza", price: 22, rating: 4.8, reviews: 196,
    badge: "Bestseller", cat: "pizza", image: "/images/internet/chicken-tikka-pizza.jpg", combo: false,
    sizes: PIZZA_SIZES,
    desc: "Marinated chicken, onion, green capsicum, mushroom, black olives & jalapeños, topped with mozzarella.",
  },
  {
    id: "malai-pizza", name: "Malai Pizza", price: 22, rating: 4.6, reviews: 132,
    badge: null, cat: "pizza", image: "/images/internet/malai-pizza.webp", combo: false,
    sizes: PIZZA_SIZES,
    desc: "Malai chicken, onion, green capsicum, sweet corn & black olives, topped with mozzarella & creamy mayo.",
  },
  {
    id: "kebab-crust-pizza", name: "Kebab Crust Pizza", price: 24, rating: 4.8, reviews: 158,
    badge: null, cat: "pizza", image: "/images/internet/kebab-crust-pizza.webp", combo: false,
    sizes: KEBAB_CRUST_SIZES,
    desc: "Kebab-filled crust with chicken, onion, green capsicum, mushroom, tomato, black olives & jalapeños, topped with mozzarella.",
  },
  {
    id: "peri-peri-pizza", name: "Peri Peri Pizza", price: 22, rating: 4.7, reviews: 149,
    badge: "Hot", cat: "pizza", image: "/images/internet/peri-peri-pizza.jpg", combo: false,
    sizes: PIZZA_SIZES,
    desc: "Peri peri chicken, onion, capsicum, red & green chillies, topped with mozzarella & peri peri sauce.",
  },
  {
    id: "crown-crust-pizza", name: "Crown Crust Pizza", price: 22, rating: 4.7, reviews: 141,
    badge: null, cat: "pizza", image: "/images/internet/crown-crust-pizza.jpg", combo: false,
    sizes: PIZZA_SIZES,
    desc: "Cheese-filled crown crust with chicken, onion, capsicum, mushroom, black olives & jalapeños, topped with mozzarella and creamy sauce.",
  },
  // --- Pizza: Vegetarian ---
  {
    id: "italian-vegetarian-pizza", name: "Italian Vegetarian Pizza", price: 22, rating: 4.6, reviews: 127,
    badge: null, cat: "pizza", image: "/images/internet/italian-veg-pizza.png", combo: false,
    sizes: PIZZA_SIZES,
    desc: "Onion, capsicum, mushroom, olives, artichoke, eggplant & sun-dried tomato, topped with mozzarella.",
  },
  {
    id: "spicy-veg-pizza", name: "Spicy Veg Pizza", price: 22, rating: 4.6, reviews: 118,
    badge: "Hot", cat: "pizza", image: "/images/internet/spicy-veg-pizza.webp", combo: false,
    sizes: PIZZA_SIZES,
    desc: "Onion, capsicum, mushroom, jalapeños, red chillies, olives & sweet corn, topped with mozzarella.",
  },

  // --- Shawarma ---
  {
    id: "chicken-shawarma-roll", name: "Chicken Shawarma Roll", price: 16, rating: 4.9, reviews: 412,
    badge: "Bestseller", cat: "shawarma", image: "/images/profile/profile-shawarma-roll.jpg", combo: false,
    sizes: [
      { id: "single", label: "Single", price: 16 },
      { id: "combo", label: "Combo", price: 23 },
    ],
    desc: "Garlic sauce & mixed pickles.",
  },
  {
    id: "lamb-shawarma-roll", name: "Lamb Shawarma Roll", price: 18, rating: 4.8, reviews: 196,
    badge: null, cat: "shawarma", image: "/images/profile/profile-shawarma-roll.jpg", combo: false,
    sizes: [
      { id: "single", label: "Single", price: 18 },
      { id: "combo", label: "Combo", price: 25 },
    ],
    desc: "Hummus, mixed pickles, parsley, onion, tomato & tahini sauce.",
  },
  {
    id: "mix-shawarma-roll", name: "Mix Shawarma Roll", price: 18, rating: 4.8, reviews: 174,
    badge: null, cat: "shawarma", image: "/images/profile/profile-shawarma-roll.jpg", combo: false,
    sizes: [
      { id: "single", label: "Single", price: 18 },
      { id: "combo", label: "Combo", price: 25 },
    ],
    desc: "Hummus, garlic, parsley, mixed pickles, onion, tomato & tahini sauce.",
  },
  {
    id: "arabic-shawarma-plate", name: "Arabic Shawarma Plate", price: 25, rating: 4.9, reviews: 287,
    badge: "Bestseller", cat: "shawarma", image: "/images/shawarma.jpg", combo: false,
    sizes: SINGLE_PRICE(25),
    desc: "Choice of Chicken, Lamb or Mix. Sushi-cut shawarma served with chips, garlic sauce & fattoush salad. Includes 600ml drink.",
  },
  {
    id: "grill-shawarma-roll", name: "Grill Shawarma Roll", price: 16, rating: 4.7, reviews: 158,
    badge: null, cat: "shawarma", image: "/images/shawarma.jpg", combo: false,
    sizes: [
      { id: "single", label: "Single", price: 16 },
      { id: "combo", label: "Combo", price: 23 },
    ],
    desc: "Grilled chicken with special shawarma sauce & pickles.",
  },
  {
    id: "open-shawarma-plate", name: "Open Shawarma Plate (Pitta)", price: 25, rating: 4.7, reviews: 142,
    badge: null, cat: "shawarma", image: "/images/shawarma.jpg", combo: false,
    sizes: SINGLE_PRICE(25),
    desc: "Chicken shawarma served open with pitta bread, salad, pickles & special sauce. Includes 600ml drink.",
  },

  // --- Rolls — Single (Make it a Combo +$7: regular chips + 375ml can or water) ---
  {
    id: "chicken-kebab-roll", name: "Chicken Kebab Roll", price: 16, rating: 4.7, reviews: 186,
    badge: null, cat: "rolls", image: "/images/kebab.jpg", combo: true,
    sizes: SINGLE_PRICE(16), desc: "Choice of salad and sauce.",
  },
  {
    id: "lamb-kebab-roll", name: "Lamb Kebab Roll", price: 18, rating: 4.7, reviews: 152,
    badge: null, cat: "rolls", image: "/images/kebab.jpg", combo: true,
    sizes: SINGLE_PRICE(18), desc: "Choice of salad and sauce.",
  },
  {
    id: "mix-kebab-roll", name: "Mix Kebab Roll", price: 18, rating: 4.7, reviews: 148,
    badge: null, cat: "rolls", image: "/images/kebab.jpg", combo: true,
    sizes: SINGLE_PRICE(18), desc: "Choice of salad and sauce.",
  },
  {
    id: "falafel-roll", name: "Falafel Roll", price: 13, rating: 4.6, reviews: 134,
    badge: null, cat: "rolls", image: "/images/internet/falafel-roll.png", combo: true,
    sizes: SINGLE_PRICE(13), desc: "Choice of salad and sauce.",
  },
  {
    id: "falafels-only", name: "Falafels Only", price: 9, rating: 4.6, reviews: 121,
    badge: null, cat: "rolls", image: "/images/internet/falafel-plate.jpg", combo: false,
    sizes: [
      { id: "6", label: "6 falafel", price: 9 },
      { id: "12", label: "12 falafel", price: 14 },
    ],
    desc: "Falafels only — 6 for $9 or 12 for $14.",
  },
  {
    id: "kafta-roll", name: "Kafta Roll (Beef)", price: 18, rating: 4.7, reviews: 139,
    badge: null, cat: "rolls", image: "/images/kebab.jpg", combo: true,
    sizes: SINGLE_PRICE(18), desc: "Hummus, garlic, tabouli.",
  },
  {
    id: "lamb-shish-roll", name: "Lamb Shish Roll", price: 18, rating: 4.7, reviews: 131,
    badge: null, cat: "rolls", image: "/images/kebab.jpg", combo: true,
    sizes: SINGLE_PRICE(18), desc: "Hummus, garlic, tabouli.",
  },
  {
    id: "chicken-shish-roll", name: "Chicken Shish Roll", price: 18, rating: 4.7, reviews: 144,
    badge: null, cat: "rolls", image: "/images/kebab.jpg", combo: true,
    sizes: SINGLE_PRICE(18), desc: "Hummus, garlic, tabouli, onion.",
  },

  // --- Plates ---
  {
    id: "shawarma-plate", name: "Shawarma Plate", price: 23, rating: 4.8, reviews: 203,
    badge: null, cat: "plates", image: "/images/shawarma.jpg", combo: false,
    sizes: SINGLE_PRICE(23),
    desc: "Choice of meat (Chicken, Lamb or Mix). Garlic, hummus, Tabouli, Fattoush and bread.",
  },
  {
    id: "falafel-plate", name: "Falafel Plate", price: 17, rating: 4.7, reviews: 167,
    badge: null, cat: "plates", image: "/images/internet/falafel-plate.jpg", combo: false,
    sizes: SINGLE_PRICE(17),
    desc: "6 falafel, Garlic, Hummus, Tabouli, Fattoush and Bread.",
  },
  {
    id: "snack-pack", name: "Snack Pack", price: 19, rating: 4.7, reviews: 189,
    badge: null, cat: "plates", image: "/images/internet/snack-pack.webp", combo: false,
    sizes: [
      { id: "large", label: "Large", price: 19 },
      { id: "xlarge", label: "X-Large", price: 25 },
    ],
    desc: "Choice of meat: Chicken / Lamb / Mix. Choice of sauce.",
  },
  {
    id: "cottage-snack-pack", name: "Cottage Snack Pack", price: 25, rating: 4.8, reviews: 176,
    badge: null, cat: "plates", image: "/images/internet/snack-pack.webp", combo: false,
    sizes: SINGLE_PRICE(25),
    desc: "Comes with Tabouli. Choice of meat Chicken / Lamb / Mix. Choice of sauce: Mint, Garlic, Hummus, BBQ, Chilli, Sweet chilli, Mayo, Tomato and special sauce.",
  },
  {
    id: "chicken-shish-plate", name: "Chicken Shish (Shish Tawook)", price: 20, rating: 4.8, reviews: 211,
    badge: null, cat: "plates", image: "/images/kebab.jpg", combo: false,
    sizes: [
      { id: "single", label: "Single Plate", price: 20 },
      { id: "double", label: "Double Plate", price: 28 },
      { id: "triple", label: "Triple Plate", price: 35 },
    ],
    desc: "Served with Tabouli or Fattoush, Lebanese Bread, Garlic Sauce and Hummus.",
  },
  {
    id: "lamb-shish-plate", name: "Lamb Shish", price: 20, rating: 4.8, reviews: 198,
    badge: null, cat: "plates", image: "/images/kebab.jpg", combo: false,
    sizes: [
      { id: "single", label: "Single Plate", price: 20 },
      { id: "double", label: "Double Plate", price: 28 },
      { id: "triple", label: "Triple Plate", price: 35 },
    ],
    desc: "Served with Tabouli or Fattoush, Lebanese Bread, Garlic Sauce and Hummus.",
  },
  {
    id: "beef-kafta-shish-plate", name: "Beef Kafta Shish", price: 20, rating: 4.7, reviews: 183,
    badge: null, cat: "plates", image: "/images/kebab.jpg", combo: false,
    sizes: [
      { id: "single", label: "Single Plate", price: 20 },
      { id: "double", label: "Double Plate", price: 28 },
      { id: "triple", label: "Triple Plate", price: 35 },
    ],
    desc: "Served with Tabouli or Fattoush, Lebanese Bread, Garlic Sauce and Hummus.",
  },
  {
    id: "mix-shish-plate", name: "Mix Shish", price: 20, rating: 4.8, reviews: 191,
    badge: null, cat: "plates", image: "/images/profile/profile-grill-combo-closeup.jpg", combo: false,
    sizes: [
      { id: "single", label: "Single Plate", price: 20 },
      { id: "double", label: "Double Plate", price: 28 },
      { id: "triple", label: "Triple Plate", price: 35 },
    ],
    desc: "Served with Tabouli or Fattoush, Lebanese Bread, Garlic Sauce and Hummus.",
  },
  {
    id: "cottage-grill-combo", name: "Cottage Grill Combo", price: 40, rating: 4.9, reviews: 287,
    badge: "Bestseller", cat: "plates", image: "/images/profile/profile-grill-combo-mixed-plate.jpg", combo: false,
    sizes: SINGLE_PRICE(40),
    desc: "Mixed 3 skewers (Lamb, Chicken, Beef), 2 Falafels, 2 Kebba, Tabouli and Fattoush Salad, Garlic & Hummus. Includes 600ml drink.",
  },

  // --- Fries: Chips + Loaded Fries + Junior Meal ---
  {
    id: "chips", name: "Chips", price: 5, rating: 4.7, reviews: 302,
    badge: null, cat: "fries", image: "/images/internet/chips.jpg", combo: false,
    sizes: [
      { id: "small", label: "Small", price: 5 },
      { id: "medium", label: "Medium", price: 7 },
      { id: "large", label: "Large", price: 9 },
    ],
    desc: "Golden, crispy and seasoned — our famous chips, cooked fresh to order.",
  },
  {
    id: "loaded-fries", name: "Loaded Fries (Veg)", price: 16.9, rating: 4.6, reviews: 148,
    badge: null, cat: "fries", image: "/images/internet/loaded-fries.jpg", combo: false,
    sizes: SINGLE_PRICE(16.9),
    desc: "Crispy chips seasoned with our signature chicken salt, topped with liquid cheese, onion, olives, jalapeños, Cottage special sauce & BBQ sauce.",
  },
  {
    id: "schnitzel-fries", name: "Schnitzel Fries", price: 18.9, rating: 4.8, reviews: 233,
    badge: "Hot", cat: "fries", image: "/images/internet/schnitzel-fries.jpg", combo: false,
    sizes: SINGLE_PRICE(18.9),
    desc: "Crispy chips seasoned with our signature chicken salt, small cut schnitzel topped with cheese, Cottage special sauce & BBQ sauce.",
  },
  {
    id: "chicken-nuggets-meal", name: "Chicken Nuggets Meal", price: 14.99, rating: 4.7, reviews: 129,
    badge: null, cat: "fries", image: "/images/internet/nuggets.png", combo: false,
    sizes: SINGLE_PRICE(14.99),
    desc: "Junior Meal — 8 pieces nuggets, chips, sauce & 375ml can variety.",
  },
  {
    id: "chicken-nuggets-8", name: "Chicken Nuggets 8 pcs", price: 8, rating: 4.6, reviews: 112,
    badge: null, cat: "fries", image: "/images/internet/nuggets.png", combo: false,
    sizes: SINGLE_PRICE(8),
    desc: "8 pieces chicken nuggets.",
  },

  // --- Shakes: $8 each (the menu's drinks — no separate soft-drinks list) ---
  { id: "chocolate-shake", name: "Chocolate Shake", price: 8, rating: 4.8, reviews: 210, badge: null, cat: "shakes", image: "/images/internet/chocolate-shake.jpg", combo: false, sizes: SINGLE_PRICE(8), desc: "Thick shake, made fresh in-store." },
  { id: "vanilla-shake", name: "Vanilla Shake", price: 8, rating: 4.7, reviews: 168, badge: null, cat: "shakes", image: "/images/internet/vanilla-shake.jpg", combo: false, sizes: SINGLE_PRICE(8), desc: "Thick shake, made fresh in-store." },
  { id: "strawberry-shake", name: "Strawberry Shake", price: 8, rating: 4.8, reviews: 192, badge: null, cat: "shakes", image: "/images/internet/strawberry-shake.jpg", combo: false, sizes: SINGLE_PRICE(8), desc: "Thick shake, made fresh in-store." },
  { id: "caramel-shake", name: "Caramel Shake", price: 8, rating: 4.7, reviews: 154, badge: null, cat: "shakes", image: "/images/internet/caramel-shake.png", combo: false, sizes: SINGLE_PRICE(8), desc: "Thick shake, made fresh in-store." },
  { id: "banana-shake", name: "Banana Shake", price: 8, rating: 4.7, reviews: 146, badge: null, cat: "shakes", image: "/images/internet/banana-shake.webp", combo: false, sizes: SINGLE_PRICE(8), desc: "Thick shake, made fresh in-store." },
  { id: "mango-shake", name: "Mango Shake", price: 8, rating: 4.8, reviews: 171, badge: null, cat: "shakes", image: "/images/internet/mango-shake.jpg", combo: false, sizes: SINGLE_PRICE(8), desc: "Thick shake, made fresh in-store." },
  { id: "oreo-shake", name: "Oreo Shake", price: 8, rating: 4.8, reviews: 188, badge: null, cat: "shakes", image: "/images/internet/oreo-shake.png", combo: false, sizes: SINGLE_PRICE(8), desc: "Thick shake, made fresh in-store." },
  { id: "kitkat-shake", name: "KitKat Shake", price: 8, rating: 4.7, reviews: 163, badge: null, cat: "shakes", image: "/images/internet/kitkat-shake.png", combo: false, sizes: SINGLE_PRICE(8), desc: "Thick shake, made fresh in-store." },

  // --- Desserts: Trilice Cake, $8 each ---
  { id: "trilice-strawberry", name: "Trilice Cake — Strawberry", price: 8, rating: 4.8, reviews: 141, badge: null, cat: "desserts", image: "/images/internet/trilice-cake.jpg", combo: false, sizes: SINGLE_PRICE(8), desc: "Soft milk cake with strawberry topping." },
  { id: "trilice-mango", name: "Trilice Cake — Mango", price: 8, rating: 4.8, reviews: 137, badge: null, cat: "desserts", image: "/images/internet/trilice-cake.jpg", combo: false, sizes: SINGLE_PRICE(8), desc: "Soft milk cake with mango topping." },
  { id: "trilice-pistachio", name: "Trilice Cake — Pistachio", price: 8, rating: 4.9, reviews: 152, badge: null, cat: "desserts", image: "/images/internet/trilice-cake.jpg", combo: false, sizes: SINGLE_PRICE(8), desc: "Soft milk cake with pistachio topping." },
  { id: "trilice-caramel", name: "Trilice Cake — Caramel", price: 8, rating: 4.8, reviews: 129, badge: null, cat: "desserts", image: "/images/internet/trilice-cake.jpg", combo: false, sizes: SINGLE_PRICE(8), desc: "Soft milk cake with caramel topping." },

  // --- Salads: Medium $9.99 / Large $15.88 ---
  {
    id: "tabouli", name: "Tabouli", price: 9.99, rating: 4.7, reviews: 118,
    badge: null, cat: "salads", image: "/images/internet/tabouli.webp", combo: false,
    sizes: [
      { id: "medium", label: "Medium", price: 9.99 },
      { id: "large", label: "Large", price: 15.88 },
    ],
    desc: "Fresh parsley, tomato and cracked wheat salad.",
  },
  {
    id: "fattoush", name: "Fattoush", price: 9.99, rating: 4.7, reviews: 112,
    badge: null, cat: "salads", image: "/images/internet/fattoush.jpg", combo: false,
    sizes: [
      { id: "medium", label: "Medium", price: 9.99 },
      { id: "large", label: "Large", price: 15.88 },
    ],
    desc: "Mixed greens with toasted bread and sumac dressing.",
  },

  // --- Dips ---
  {
    id: "hummus-dip", name: "Hummus", price: 6, rating: 4.8, reviews: 124,
    badge: null, cat: "dips", image: "/images/internet/hummus-dip.webp", combo: false,
    sizes: [
      { id: "small", label: "Small", price: 6 },
      { id: "medium", label: "Medium", price: 8 },
      { id: "large", label: "Large", price: 9.99 },
    ],
    desc: "Creamy chickpea dip.",
  },
  {
    id: "garlic-dip", name: "Garlic Dip", price: 4, rating: 4.8, reviews: 131,
    badge: null, cat: "dips", image: "/images/internet/garlic-dip.webp", combo: false,
    sizes: [
      { id: "small", label: "Small", price: 4 },
      { id: "medium", label: "Medium", price: 6 },
      { id: "large", label: "Large", price: 8 },
    ],
    desc: "House garlic sauce.",
  },
];

export const POPULAR_IDS = [
  "chicken-shawarma-roll",
  "double-decker",
  "fried-chicken-burger",
  "cottage-grill-combo",
  "chicken-tikka-pizza",
];

export const FAVOURITE_IDS = ["chicken-shawarma-roll", "cottage-grill-combo", "chicken-tikka-pizza"];

// Menu extras — $2 each (from the real menu: Extra Meat, Extra Cheese,
// Extra Tabouli). Sauces (Garlic, Mint, BBQ, Chilli) are a choice, not a charge.
export const EXTRAS = [
  { id: "extra-meat", label: "Extra Meat", add: 2, on: false },
  { id: "extra-cheese", label: "Extra Cheese", add: 2, on: false },
  { id: "extra-tabouli", label: "Extra Tabouli", add: 2, on: false },
];

export const COMBO_PRICE = 7;
export const COMBO_NOTE = "Make it a Combo +$7 — regular chips + 375ml can or water";

// Today's Deal — honest price from the real menu: Double Decker Double
// $18 + Make it a Combo $7 = $25. The old discount / $17.90 claim is gone.
export const DEAL_PRICE = 25;
export const DELIVERY_FEE = 4.9;
// Table reservation fee — $10 per reservation, paid by card once Square
// card payments go live (Faraz, 10 Dec 2026). No charge is taken until then.
export const RESERVATION_FEE = 10;

export const STORE = {
  name: "Cottage Randwick",
  address: "136 Avoca Street, Randwick NSW 2031",
  phone: "+61 2 9371 9312",
  phoneHref: "tel:+61293719312",
  email: "cottagerandwick@gmail.com",
  directions:
    "https://www.google.com/maps/search/?api=1&query=136+Avoca+Street+Randwick+NSW+2031",
  // Opening hours as given in the screenshot-UI brief: 10 AM – 10 PM.
  hoursLine: "10 AM – 10 PM",
  hours: [{ days: "Every day", time: "10 AM – 10 PM" }],
};

export function money(n) {
  // Whole dollars show as $16, not $16.00 — matches the real menu posters.
  return Number.isInteger(n) ? `$${n}` : `$${n.toFixed(2)}`;
}

export function dishById(id) {
  return MENU.find((d) => d.id === id) || null;
}

export function sizePrice(dish, sizeId) {
  const s = (dish.sizes || []).find((x) => x.id === sizeId);
  return s ? s.price : dish.price;
}
