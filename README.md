# Cottage Randwick — Screenshot UI (Next.js)

**This is the correct final UI** — the dark + orange food-app design from the
screenshot Faraz sent (home screen: "Delicious Food / Delivered Fast!").
It is a NEW project. It does NOT overwrite `~/workspace/cottage-randwick-nextjs/`
(the first / original-colour UI, which was the wrong one).

## What it is

- Next.js 14, App Router, static export (`output: "export"`)
- Mobile-first 430px phone shell, dark background `#161618`, orange gradient `#ff7d18 → #ff3d00`
- Home screen exactly as in the screenshot: hamburger + shawarma avatar,
  "Welcome to Cottage Randwick", "Delicious Food / Delivered Fast!", 136 Avoca Street,
  Randwick subtext, Dine-In / Pickup / Delivery pills, search bar,
  horizontally scrollable category tiles, Today's Deal — Double Decker Burger
  Combo, Order Now, Popular Picks with ratings + prices, floating bottom nav
  Home / Menu / Orders / Favorites
- Detail screen (tap any dish): badge, rating, the dish's OWN sizes from the
  real menu (e.g. pizzas Medium/Large/Family, burgers Single/Double), "Make it
  a Combo +$7" toggle where the menu offers it, Extras ($2 each: Extra Meat,
  Extra Cheese, Extra Tabouli), quantity stepper, live "Add to Cart · $X.XX"
  total. Cart total also updates live in Orders.
- Physical store: Dine-In / Pickup / Delivery switch, Cottage Favourites,
  Visit Our Store — 136 Avoca Street, Randwick NSW 2031, +61 401 402 736,
  cottagerandwick@gmail.com
- Food images are the ORIGINAL UI photos in `public/images/` (7 files:
  hero-burger, classic-burger, spicy-chicken, combo-burger, shawarma,
  kebab, pizza). Dishes with no original photo use a plain dark tile with a
  single-colour SVG line icon — never emoji, never AI images.
- Icons are one unique set of inline SVG line icons (stroke currentColor,
  1.8px, orange/white only): Home = house, Menu = fork & knife,
  Orders = shopping bag, Favorites = heart outline. No emoji anywhere.
- All buttons are flex-centred with equal heights; every "+" add button
  is a 32px circle with the glyph grid-centred (line-height: 0).

## Menu — complete real menu, 10 Dec 2026

Source: **complete menu photos sent by Faraz, 10 Dec 2026**
(`workspace/user/media_library/image/79` Pizza, `/54` Shawarma + Rolls /
Plates + Snack Packs, `/20` Burgers / Skewer Plates / Chips / Salads / Dips,
`/ed` combined complete menu — combined menu is primary where images conflict).
All 62 dishes, descriptions and prices are from those photos. Old invented /
proposed prices are GONE: no BBQ Bacon Burger $7.49, no Beef Pepperoni Pizza
$19.90, no Lamb Kebab Plate $18.90, no $17.90 deal.

Categories (10 tiles, horizontally scrollable; each tile filters Our Menu to
ONLY that category's dishes):
- Burgers (6) — Beef Single $13 / Double $18; Chicken $13. Make it a Combo +$7.
- Pizza (12) — Medium 9" $22 / Large 12" $29 / Family 15" $35;
  Kebab Crust $24 / $31 / $37. Classic, Chicken and Vegetarian.
- Shawarma (6) — Chicken Roll Single $16 / Combo $23; Lamb & Mix Rolls
  $18 / $25; Arabic Shawarma Plate $25; Grill Roll $16 / $23; Open Plate $25.
- Rolls (8) — Chicken kebab $16, Lamb/Mix kebab $18, Falafel roll $13,
  Falafels only 6 $9 / 12 $14, Kafta/Lamb Shish/Chicken Shish rolls $18.
  Make it a Combo +$7.
- Plates (9) — Shawarma Plate $23, Falafel Plate $17, Snack Pack Large $19 /
  X-Large $25, Cottage Snack Pack $25, Skewer Plates Single $20 / Double $28 /
  Triple $35, Cottage Grill Combo $40.
- Fries (5) — Chips Small $5 / Medium $7 / Large $9; Loaded Fries (Veg);
  Schnitzel Fries; Junior Meal Chicken Nuggets Meal $14.99, Nuggets 8 pcs $8.
- Shakes (8) — Chocolate, Vanilla, Strawberry, Caramel, Banana, Mango,
  Oreo, KitKat — $8 each. These ARE the menu's drinks; there is no separate
  soft-drinks list, and the old invented drinks are gone.
- Desserts (4) — Trilice Cake Strawberry / Mango / Pistachio / Caramel — $8.
- Salads (2) — Tabouli, Fattoush — Medium $9.99 / Large $15.88.
- Dips (2) — Hummus Small $6 / Medium $8 / Large $9.99; Garlic $4 / $6 / $8.
  (Extra 10th tile, added so no menu section is lost.)

Deals (from the menu itself, honest only):
- Make it a Combo +$7 (regular chips + 375ml can or water) — burgers, rolls.
- Today's Deal: Double Decker Burger Combo **$25** = Double Decker Double
  $18 + Combo $7. Badge says "COMBO" — no fake discount %.
- Cottage Grill Combo $40, Snack Pack Large $19 / X-Large $25,
  Cottage Snack Pack $25.
- Extras $2 each: Extra Meat, Extra Cheese, Extra Tabouli. Sauces (Garlic,
  Mint, BBQ, Chilli) are a choice, not a charge.

### Flagged conflicts (values used are the combined-menu ones)

1. Loaded Fries (Veg) **$10** and Schnitzel Fries **$15** on the burgers page
   vs **$16.90 / $18.90** on the combined menu — used $16.90 / $18.90.
2. Arabic Shawarma Plate meat choice **"Chicken, Lamb or Mix"** (shawarma
   page) vs **"Chicken or Beef"** (combined menu) — used "Chicken, Lamb or Mix".

## Opening hours

As given in the screenshot-UI brief: **10 AM – 10 PM** (every day).
The first build's Mon–Thu / Fri–Sat / Sun split was a proposal, not verified.

## Run

```bash
npm install
npm run build   # static export in out/
npm start       # serves the production build
```

## Status

- NOT pushed to GitHub, NOT deployed to Cloudflare, NOT in fazi-uv.
- Local only, in `~/workspace/cottage-randwick-nextjs-screenshot/`.
- Note: a browser push of the PREVIOUS version was running separately while
  this rebuild was done — this rebuilt menu needs its own push afterwards.
