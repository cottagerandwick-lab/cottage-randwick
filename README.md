# Cottage Randwick — Next.js

Real Next.js (App Router, React 18) build of the **finalized** Cottage Randwick UI
(artifact slug `cottage-randwick` — the first UI, original colour scheme).

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
npm start
```

## Photos

The finalized UI uses 15 food photos. Copy them from the finalized build into
`public/images/` with these exact filenames (no logo file was supplied, and
none has been invented):

```
hero-shawarma.jpg  cheeseburger.jpg   chicken-royale.jpg  chips.jpg
cola.jpg           double-decker.jpg  fried-chicken.jpg   caesar-salad.jpg
garden-salad.jpg   loaded-fries.jpg   mixed-grill.jpg     pizza.webp
pizza2.jpg         schnitzel-fries.jpg veg-burger.jpg
```

Until the photos are copied in, each dish shows a dark orange-gradient
placeholder with its initial — the layout, prices and behaviour are unchanged.

## What is replicated

- Dark 430px centred mobile shell on a blurred-hero backdrop, orange gradient
  `#ff7d18 → #ff5a00 → #ff3d00`, Plus Jakarta Sans
- Sections in order: top bar / hero “Delicious Food Delivered Fast!” /
  Dine-In · Pickup · Delivery pills / search / 5 category chips (Burgers,
  Pizza, Salads, Drinks, Fries) / Today’s Deal 25% OFF Double Decker Burger
  Combo / Popular Picks / Our Menu / Our Story / What Guests Say / Visit Our
  Store / footer
- Full catalogue: 14 dishes + 4 drinks, with the exact prices, ratings,
  review counts, badges and descriptions from the finalized UI
  (see `lib/menu.js`)
- Dish detail sheet: Size Regular +$0 / Large +$3 / XL +$5; Extra Cheese
  +$1.50 (on by default), Add Bacon +$2.50, Extra Sauce +$0.50; quantity
  stepper 1–20; live “Add to Cart | $total”
- Cart (in-memory only, no payment/checkout): Pickup / Delivery / Dine-In,
  Delivery fee $4.90, Pickup & Dine-In free; “Place Order” shows
  “Order CR-#### received!” and clears the cart
- Favourites (heart toggle), hamburger drawer, floating bottom nav
  (Home / Menu / Orders / Favorites), toasts
- Address 136 Avoca Street, Randwick NSW 2031; hours Mon–Thu 11:00 am –
  10:00 pm, Fri–Sat 11:00 am – 11:00 pm, Sunday 11:00 am – 9:00 pm;
  phone +61 401 402 736; email cottagerandwick@gmail.com

## Known quirks — preserved exactly, not “fixed”

1. **Deal price:** the deal badge says 25% OFF and the Double Decker alone is
   $18.00, but the finalized UI charges **$17.90** for the
   “Double Decker Combo · Today’s Deal (−25%)”. This build charges $17.90,
   as coded. Confirm with the owner before changing it.
2. **Signature dishes:** Arabic Chicken Shawarma and Cottage Mixed Grill have
   no category chip — they appear only in Popular Picks and via search.
   Preserved as-is.
3. **“25+ Dishes & combos”** in Our Story is the finalized UI’s marketing
   copy; the coded catalogue is 14 dishes + 4 drinks. Preserved verbatim.

## Not done here (per instruction)

- Not pushed to GitHub, and NOT built in the fazi-uv GitHub account.
- Not deployed to Cloudflare or Vercel. Faraz will do Cloudflare himself
  later; the site can then be connected to Cloudflare Pages from a repo.
- No backend, accounts, or payment flow — the cart is client-only, as in
  the finalized UI.
