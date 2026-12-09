# Cottage Randwick — Screenshot UI (Next.js)

**This is the correct final UI** — the dark + orange food-app design from the
screenshot Faraz sent (home screen: "Delicious Food / Delivered Fast!").
It is a NEW project. It does NOT overwrite `~/workspace/cottage-randwick-nextjs/`
(the first / original-colour UI, which was the wrong one).

## What it is

- Next.js 14, App Router, static export (`output: "export"`)
- Mobile-first 430px phone shell, dark background `#161618`, orange gradient `#ff7d18 → #ff3d00`
- Home screen exactly as in the screenshot: hamburger + shawarma avatar (placeholder),
  "Welcome to Cottage Randwick", "Delicious Food / Delivered Fast!", 136 Avoca Street,
  Randwick subtext, Dine-In / Pickup / Delivery pills, search bar,
  category tiles Burgers / Pizza / Shawarma / Drinks / Fries (in that order),
  Today's Deal — Double Decker Burger Combo, 25% OFF badge, Order Now,
  Popular Picks with ratings + prices, floating bottom nav Home / Menu / Orders / Favorites
- Detail screen (tap any dish): badge, rating, price, Size Regular / Large / XL,
  Extra Cheese / Add Bacon / Extra Sauce toggles, quantity stepper, live
  "Add to Cart · $X.XX" total. Cart total also updates live in Orders.
- Physical store: Dine-In / Pickup / Delivery switch, Cottage Favourites
  (Chicken Shawarma, Lamb Kebab Plate, Beef Pepperoni Pizza), Visit Our Store —
  136 Avoca Street, Randwick NSW 2031, +61 401 402 736, cottagerandwick@gmail.com
- Food images are the ORIGINAL UI photos in `public/images/` (7 files:
  hero-burger, classic-burger, spicy-chicken, combo-burger, shawarma,
  kebab, pizza). The Salads category was replaced by Shawarma on
  10 Dec 2026 (Faraz: "salad wali jagah pe shawarma kar dena") — Chicken
  Caesar Salad and Garden Salad were removed from the menu; the Shawarma
  tile (shawarma.jpg) shows Arabic Chicken Shawarma, Cottage Mixed Grill
  and Lamb Kebab Plate. Dishes with no original photo (all fries,
  all drinks) use a plain dark tile with a single-colour SVG line icon —
  classic-burger photo as the closest burger photo.
- Icons are one unique set of inline SVG line icons (stroke currentColor,
  1.8px, orange/white only): Home = house, Menu = fork & knife,
  Orders = shopping bag, Favorites = heart outline. No emoji anywhere.
- All buttons are flex-centred with equal heights; every "+" add button
  is a 32px circle with the glyph grid-centred (line-height: 0).

## Prices — verified vs proposed

Verified (from the original site, via the first build):
Cheeseburger $13.00, Double Decker $18.00, Arabic Chicken Shawarma $14.90,
Cottage Mixed Grill $24.90, Fried Chicken Burger $13.00, Chicken Royale $13.99,
Veg Burger $13.00, Woodfired Margherita $15.90, BBQ Chicken Pizza $19.90,
Chips — Small $5.00,
Schnitzel Fries $18.90, Loaded Fries (Veg) $16.90, drinks $3.00–$6.50.

**Proposed — NOT verified, confirm with the store before going live:**
- BBQ Bacon Burger **$7.49** (screenshot-UI detail price; the original site
  has no such dish/price — its burgers are $13.00–$18.00)
- Lamb Kebab Plate **$18.90**
- Beef Pepperoni Pizza **$19.90**
- Today's Deal price **$17.90** for the Double Decker Burger Combo — the
  screenshot shows a 25% OFF badge, but 25% off $18.00 would be $13.50, so
  the $17.90 coded in the first build is kept and the badge is presentation only.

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
