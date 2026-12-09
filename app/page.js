"use client";

import { useCallback, useRef, useState } from "react";
import {
  CATEGORIES,
  MENU,
  DRINKS,
  POPULAR_IDS,
  FAVOURITE_IDS,
  SIZES,
  EXTRAS,
  DEAL_PRICE,
  DELIVERY_FEE,
  STORE,
  money,
  dishById,
  drinkAsDish,
} from "../lib/menu";

const DEAL_DISH = {
  id: "deal-double-decker",
  name: "Double Decker Burger Combo",
  price: DEAL_PRICE,
  rating: 4.8,
  reviews: 265,
  badge: null,
  cat: "burgers",
  emoji: "🍔",
  desc: "Double Decker Burger Combo — Today's Deal, 25% OFF.",
};

function Stars({ rating, reviews }) {
  return (
    <div className="stars">
      <span className="gold">★</span> {rating.toFixed(1)} ({reviews})
    </div>
  );
}

function DishCard({ dish, onOpen, onQuickAdd }) {
  return (
    <button className="card" onClick={() => onOpen(dish)} type="button">
      <div className="thumb">
        <div className="ph" aria-hidden="true">{dish.emoji}</div>
      </div>
      <div className="body">
        {dish.badge ? <span className={`badge ${dish.badge === "Hot" ? "hot" : "bestseller"}`}>{dish.badge}</span> : null}
        <h3>{dish.name}</h3>
        <Stars rating={dish.rating} reviews={dish.reviews} />
        <div className="row">
          <span className="price">{money(dish.price)}</span>
          <span
            className="add-btn"
            role="button"
            aria-label={`Add ${dish.name} to cart`}
            onClick={(e) => {
              e.stopPropagation();
              onQuickAdd(dish);
            }}
          >
            +
          </span>
        </div>
      </div>
    </button>
  );
}

export default function Home() {
  const [category, setCategory] = useState("burgers");
  const [query, setQuery] = useState("");
  const [detail, setDetail] = useState(null);
  const [sheet, setSheet] = useState(null); // "orders" | "favorites" | null
  const [drawer, setDrawer] = useState(false);
  const [cart, setCart] = useState([]);
  const [favs, setFavs] = useState([]);
  const [fulfil, setFulfil] = useState("Dine-In");
  const [confirm, setConfirm] = useState(null);
  const [toast, setToast] = useState("");
  const [activeNav, setActiveNav] = useState("home");

  // Detail-sheet state (BBQ Bacon Burger screen etc.)
  const [size, setSize] = useState("regular");
  const [extras, setExtras] = useState(() => EXTRAS.filter((e) => e.on).map((e) => e.id));
  const [qty, setQty] = useState(1);

  const scrollRef = useRef(null);
  const menuRef = useRef(null);
  const visitRef = useRef(null);
  const toastTimer = useRef(null);

  const showToast = useCallback((text) => {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2200);
  }, []);

  const cartCount = cart.reduce((s, l) => s + l.qty, 0);
  const cartTotal = cart.reduce((s, l) => s + l.unit * l.qty, 0);

  const scrollTo = (ref) => ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  const addLine = useCallback((dish, sizeId, extraIds, q, unit) => {
    const key = `${dish.id}|${sizeId}|${extraIds.join("+")}`;
    const sizeLabel = SIZES.find((s) => s.id === sizeId)?.label || "Regular";
    const extraLabels = extraIds.map((id) => EXTRAS.find((e) => e.id === id)?.label).filter(Boolean);
    const label = `${dish.name} · ${sizeLabel}${extraLabels.length ? ` · ${extraLabels.join(", ")}` : ""}`;
    setCart((prev) => {
      const i = prev.findIndex((l) => l.key === key);
      if (i >= 0) {
        const next = [...prev];
        next[i] = { ...next[i], qty: next[i].qty + q };
        return next;
      }
      return [...prev, { key, dish, label, size: sizeId, extras: extraIds, qty: q, unit }];
    });
  }, []);

  const quickAdd = useCallback(
    (dish) => {
      const d = dish.isDrink ? drinkAsDish(dish) : dish;
      addLine(d, "regular", [], 1, d.price);
      showToast(`Added to order · ${d.name}`);
    },
    [addLine, showToast]
  );

  const openDetail = (dish) => {
    setDetail(dish);
    setSize("regular");
    setExtras(EXTRAS.filter((e) => e.on).map((e) => e.id));
    setQty(1);
  };

  const detailUnit = detail
    ? detail.price +
      (SIZES.find((s) => s.id === size)?.add || 0) +
      extras.reduce((s, id) => s + (EXTRAS.find((e) => e.id === id)?.add || 0), 0)
    : 0;

  const handleDetailAdd = () => {
    if (!detail) return;
    addLine(detail, size, extras, qty, detailUnit);
    setDetail(null);
    setConfirm(null);
    setSheet("orders");
    setActiveNav("orders");
  };

  const toggleFav = (dish) => {
    setFavs((prev) => {
      const has = prev.some((f) => f.id === dish.id);
      showToast(has ? "Removed from favorites" : "Saved to favorites");
      return has ? prev.filter((f) => f.id !== dish.id) : [...prev, dish];
    });
  };

  const changeQty = useCallback((key, delta) => {
    setCart((prev) =>
      prev.map((l) => (l.key === key ? { ...l, qty: l.qty + delta } : l)).filter((l) => l.qty > 0)
    );
  }, []);

  const placeOrder = () => {
    const number = `CR-${1000 + Math.floor(Math.random() * 9000)}`;
    const total = cartTotal + (fulfil === "Delivery" ? DELIVERY_FEE : 0);
    setConfirm({ number, lines: cart, fulfil, total });
    setCart([]);
  };

  const nav = (id) => {
    setDrawer(false);
    if (id === "home") {
      setSheet(null);
      setActiveNav("home");
      scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    } else if (id === "menu") {
      setSheet(null);
      setActiveNav("menu");
      scrollTo(menuRef);
    } else if (id === "visit") {
      setSheet(null);
      setActiveNav("home");
      scrollTo(visitRef);
    } else {
      setConfirm(null);
      setSheet(id);
      setActiveNav(id);
    }
  };

  const closeSheet = () => {
    setSheet(null);
    setActiveNav("home");
  };

  const q = query.trim().toLowerCase();
  const visibleMenu =
    category === "drinks"
      ? DRINKS.filter((d) => !q || d.name.toLowerCase().includes(q)).map((d) => ({ ...d, isDrink: true }))
      : MENU.filter(
          (d) => d.cat === category && (!q || d.name.toLowerCase().includes(q) || d.desc.toLowerCase().includes(q))
        );
  const popular = POPULAR_IDS.map(dishById).filter(Boolean);
  const favourites = FAVOURITE_IDS.map(dishById).filter(Boolean);

  return (
    <>
      <div className="backdrop" aria-hidden="true" />
      <div className="shell">
        <header className="topbar">
          <button className="icon-btn" aria-label="Open menu" onClick={() => setDrawer(true)} type="button">
            ☰
          </button>
          <div className="avatar" aria-label="Cottage Randwick">
            <div className="ph">🥙</div>
            <span className="dot" />
          </div>
        </header>

        <main className="scroll" ref={scrollRef}>
          {/* Hero — exactly as in the screenshot */}
          <section className="hero">
            <p className="welcome">
              Welcome to <b>Cottage Randwick</b>
            </p>
            <h1>
              Delicious Food
              <br />
              <span>Delivered Fast!</span>
            </h1>
            <p>
              Arabic shawarma, smashed burgers &amp; grilled favourites from our kitchen at{" "}
              <b>136 Avoca Street, Randwick</b>.
            </p>
          </section>

          {/* Dine-In / Pickup / Delivery */}
          <div className="pills" role="group" aria-label="How would you like your order?">
            {[
              { id: "Dine-In", ic: "🍽️" },
              { id: "Pickup", ic: "🛍️" },
              { id: "Delivery", ic: "🛵" },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                className={`pill${fulfil === p.id ? " active" : ""}`}
                onClick={() => setFulfil(p.id)}
              >
                <span className="ic">{p.ic}</span> {p.id}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="search-row">
            <label className="search">
              <span aria-hidden="true">🔍</span>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search for food or restaurant"
                aria-label="Search for food or restaurant"
              />
              {query ? (
                <button className="clear" type="button" aria-label="Clear search" onClick={() => setQuery("")}>
                  ✕
                </button>
              ) : (
                <span aria-hidden="true">⚙️</span>
              )}
            </label>
          </div>

          {/* Categories — screenshot order */}
          <div className="cats">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`cat${category === c.id ? " active" : ""}`}
                onClick={() => {
                  setCategory(c.id);
                  setQuery("");
                  scrollTo(menuRef);
                }}
              >
                <span className="thumb">{c.emoji}</span>
                {c.label}
              </button>
            ))}
          </div>

          {/* Today's Deal */}
          <section className="section" aria-label="Today's Deal">
            <div className="deal">
              <div className="deal-text">
                <div className="kicker">🔥 Today&apos;s Deal</div>
                <h3>
                  Double Decker
                  <br />
                  <span>Burger Combo</span>
                </h3>
                <button
                  type="button"
                  className="btn-order"
                  onClick={() => {
                    addLine(DEAL_DISH, "regular", [], 1, DEAL_PRICE);
                    setConfirm(null);
                    setSheet("orders");
                    setActiveNav("orders");
                  }}
                >
                  Order Now →
                </button>
              </div>
              <div className="deal-img" aria-hidden="true">🍔</div>
              <div className="off-badge" aria-label="25 percent off">
                <b>25%</b>
                <span>OFF</span>
              </div>
            </div>
          </section>

          {/* Popular Picks */}
          <section className="section">
            <div className="section-head">
              <h2>Popular Picks</h2>
              <button type="button" className="link" onClick={() => scrollTo(menuRef)}>
                See All →
              </button>
            </div>
            <div className="picks">
              {popular.map((d) => (
                <DishCard key={d.id} dish={d} onOpen={openDetail} onQuickAdd={quickAdd} />
              ))}
            </div>
          </section>

          {/* Menu — filtered by the category tile / search */}
          <section className="section" ref={menuRef}>
            <div className="section-head">
              <h2>Our Menu</h2>
            </div>
            <p className="section-sub">
              {CATEGORIES.find((c) => c.id === category)?.label}
              {q ? ` · results for “${query}”` : ""}
            </p>
            {visibleMenu.length === 0 ? (
              <p className="empty">No dishes match “{query}” in this category. Try another category or clear the search.</p>
            ) : category === "drinks" ? (
              visibleMenu.map((d) => (
                <div className="drink-row" key={d.id}>
                  <span className="dot" />
                  <div className="info">
                    <b>{d.name}</b>
                    <span>{d.note}</span>
                  </div>
                  <span className="price">{money(d.price)}</span>
                  <button className="add-btn" type="button" aria-label={`Add ${d.name}`} onClick={() => quickAdd(d)}>
                    +
                  </button>
                </div>
              ))
            ) : (
              <div className="grid">
                {visibleMenu.map((d) => (
                  <DishCard key={d.id} dish={d} onOpen={openDetail} onQuickAdd={quickAdd} />
                ))}
              </div>
            )}
          </section>

          {/* Cottage favourites — physical store */}
          <section className="section">
            <div className="section-head">
              <h2>Cottage Favourites</h2>
            </div>
            <p className="section-sub">The dishes Randwick comes back for — dine-in, pickup or delivery.</p>
            <div className="grid">
              {favourites.map((d) => (
                <DishCard key={d.id} dish={d} onOpen={openDetail} onQuickAdd={quickAdd} />
              ))}
            </div>
            <p className="proposal-note">
              * Lamb Kebab Plate ($18.90) and Beef Pepperoni Pizza ($19.90) are proposed prices — not yet confirmed
              by the store. Chicken Shawarma $14.90 is the verified price.
            </p>
          </section>

          {/* Visit Our Store */}
          <section className="section" ref={visitRef}>
            <div className="visit-card">
              <div className="kicker">Visit Our Store</div>
              <h3>
                Come and <span>say hello</span>
              </h3>
              <address>{STORE.address}</address>
              <div className="hours">
                {STORE.hours.map((h) => (
                  <div key={h.days}>
                    <span>{h.days}</span>
                    <span>{h.time}</span>
                  </div>
                ))}
              </div>
              <div className="contact-row">
                <span className="ic">📞</span>
                <div>
                  <b>{STORE.phone}</b>
                  <span>Call us to order or ask anything</span>
                </div>
              </div>
              <div className="contact-row">
                <span className="ic">✉️</span>
                <div>
                  <b>{STORE.email}</b>
                  <span>Orders &amp; catering enquiries</span>
                </div>
              </div>
              <div className="btn-row">
                <a className="btn-primary" href={STORE.phoneHref}>
                  Call Now
                </a>
                <a className="btn-dark" href={STORE.directions} target="_blank" rel="noreferrer">
                  Get Directions
                </a>
              </div>
            </div>
          </section>

          <footer>
            <div className="brand">
              COTTAGE <span>RANDWICK</span>
            </div>
            136 Avoca Street, Randwick NSW 2031
            <br />
            {STORE.phone} · {STORE.email}
            <br />
            Open {STORE.hoursLine} · Dine-in · Pickup · Delivery
          </footer>
        </main>

        {/* Bottom nav — screenshot style */}
        <nav className="bottom-nav" aria-label="Main navigation">
          <button type="button" className={activeNav === "home" ? "active" : ""} onClick={() => nav("home")}>
            <span className="ic">🏠</span> Home
          </button>
          <button type="button" className={activeNav === "menu" ? "active" : ""} onClick={() => nav("menu")}>
            <span className="ic">🍴</span> Menu
          </button>
          <button type="button" className={activeNav === "orders" ? "active" : ""} onClick={() => nav("orders")}>
            <span className="ic">🛍️</span> Orders
            {cartCount > 0 ? <span className="count">{cartCount}</span> : null}
          </button>
          <button
            type="button"
            className={activeNav === "favorites" ? "active" : ""}
            onClick={() => nav("favorites")}
          >
            <span className="ic">♡</span> Favorites
          </button>
        </nav>

        {/* Drawer */}
        {drawer ? (
          <>
            <div className="drawer-backdrop" onClick={() => setDrawer(false)} />
            <div className="drawer">
              <div className="brand">
                COTTAGE <span>RANDWICK</span>
              </div>
              <nav>
                <button type="button" onClick={() => nav("home")}>Home</button>
                <button type="button" onClick={() => nav("menu")}>Menu</button>
                <button type="button" onClick={() => nav("orders")}>Orders ({cartCount})</button>
                <button type="button" onClick={() => nav("favorites")}>Favorites</button>
                <button type="button" onClick={() => nav("visit")}>Visit Our Store</button>
              </nav>
              <div className="foot">
                136 Avoca Street, Randwick
                <br />
                <a href={STORE.phoneHref}>{STORE.phone}</a>
                <br />
                Open {STORE.hoursLine}
              </div>
            </div>
          </>
        ) : null}

        {toast ? <div className="toast">{toast}</div> : null}

        {/* Detail screen — BBQ Bacon Burger etc. */}
        {detail ? (
          <>
            <div className="sheet-backdrop" onClick={() => setDetail(null)} />
            <div className="sheet" role="dialog" aria-label={`${detail.name} details`}>
              <div className="sheet-hero">
                <div className="ph">{detail.emoji}</div>
                <div className="sheet-top">
                  <button className="icon-btn" type="button" aria-label="Back" onClick={() => setDetail(null)}>
                    ←
                  </button>
                  <button
                    className={`heart-btn${favs.some((f) => f.id === detail.id) ? " saved" : ""}`}
                    type="button"
                    aria-label="Save to favorites"
                    onClick={() => toggleFav(detail)}
                  >
                    {favs.some((f) => f.id === detail.id) ? "♥" : "♡"}
                  </button>
                </div>
              </div>
              <div className="sheet-body">
                {detail.badge ? (
                  <span className={`badge ${detail.badge === "Hot" ? "hot" : "bestseller"}`}>{detail.badge}</span>
                ) : null}
                <h2>{detail.name}</h2>
                <Stars rating={detail.rating} reviews={detail.reviews} />
                <p className="desc">{detail.desc}</p>
                <p className="desc">
                  <b style={{ color: "#fff" }}>{money(detail.price)}</b> · {fulfil}
                </p>

                <h4>Size</h4>
                <div className="size-pills">
                  {SIZES.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className={size === s.id ? "active" : ""}
                      onClick={() => setSize(s.id)}
                    >
                      {s.label}
                      {s.add ? ` +${money(s.add)}` : ""}
                    </button>
                  ))}
                </div>

                <h4>Extras</h4>
                {EXTRAS.map((e) => (
                  <div className="toggle-row" key={e.id}>
                    <div>
                      {e.label} <span>+{money(e.add)}</span>
                    </div>
                    <button
                      type="button"
                      className={`toggle${extras.includes(e.id) ? " on" : ""}`}
                      aria-label={e.label}
                      aria-pressed={extras.includes(e.id)}
                      onClick={() =>
                        setExtras((prev) =>
                          prev.includes(e.id) ? prev.filter((x) => x !== e.id) : [...prev, e.id]
                        )
                      }
                    />
                  </div>
                ))}

                <div className="sheet-foot">
                  <div className="stepper">
                    <button type="button" aria-label="Decrease quantity" onClick={() => setQty((v) => Math.max(1, v - 1))}>
                      −
                    </button>
                    <b>{qty}</b>
                    <button type="button" aria-label="Increase quantity" onClick={() => setQty((v) => v + 1)}>
                      +
                    </button>
                  </div>
                  <button type="button" className="btn-primary" onClick={handleDetailAdd}>
                    Add to Cart · {money(detailUnit * qty)}
                  </button>
                </div>
              </div>
            </div>
          </>
        ) : null}

        {/* Orders sheet */}
        {sheet === "orders" ? (
          <>
            <div className="sheet-backdrop" onClick={closeSheet} />
            <div className="sheet" role="dialog" aria-label="Your order">
              {confirm ? (
                <div className="confirm">
                  <div className="tick">✓</div>
                  <h2>Order received!</h2>
                  <p>
                    Order number <b style={{ color: "#fff" }}>{confirm.number}</b> · {confirm.fulfil}
                    <br />
                    Please call the store on {STORE.phone} to confirm your order.
                  </p>
                  <div className="lines">
                    {confirm.lines.map((l) => (
                      <div key={l.key}>
                        {l.qty} × {l.label} — {money(l.unit * l.qty)}
                      </div>
                    ))}
                    <div>
                      <b>Total: {money(confirm.total)}</b>
                    </div>
                  </div>
                  <button type="button" className="btn-primary" onClick={closeSheet}>
                    Back to Home
                  </button>
                </div>
              ) : (
                <>
                  <div className="sheet-head">
                    <h2>Your Order</h2>
                    <button className="icon-btn" type="button" aria-label="Close" onClick={closeSheet}>
                      ✕
                    </button>
                  </div>
                  <div className="fulfil">
                    {["Dine-In", "Pickup", "Delivery"].map((f) => (
                      <button
                        key={f}
                        type="button"
                        className={fulfil === f ? "active" : ""}
                        onClick={() => setFulfil(f)}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                  <div className="order-list">
                    {cart.length === 0 ? (
                      <p className="empty">
                        Your cart is empty.
                        <br />
                        Tap a dish to add it — the cart total updates live here.
                      </p>
                    ) : (
                      cart.map((l) => (
                        <div className="order-line" key={l.key}>
                          <div className="thumb">
                            <div className="ph">{l.dish.emoji}</div>
                          </div>
                          <div className="info">
                            <b>{l.label}</b>
                            <span>{money(l.unit)} each</span>
                            <div className="mini-stepper">
                              <button type="button" aria-label="Decrease" onClick={() => changeQty(l.key, -1)}>
                                −
                              </button>
                              <b>{l.qty}</b>
                              <button type="button" aria-label="Increase" onClick={() => changeQty(l.key, 1)}>
                                +
                              </button>
                            </div>
                          </div>
                          <span className="line-total">{money(l.unit * l.qty)}</span>
                        </div>
                      ))
                    )}
                  </div>
                  {cart.length > 0 ? (
                    <>
                      <div className="totals">
                        <div>
                          <span>Subtotal</span>
                          <span>{money(cartTotal)}</span>
                        </div>
                        <div>
                          <span>Delivery</span>
                          <span>{fulfil === "Delivery" ? money(DELIVERY_FEE) : "—"}</span>
                        </div>
                        <div className="total">
                          <span>Total</span>
                          <span>{money(cartTotal + (fulfil === "Delivery" ? DELIVERY_FEE : 0))}</span>
                        </div>
                      </div>
                      <div className="place-wrap">
                        <button type="button" className="btn-primary" onClick={placeOrder}>
                          Place Order · {money(cartTotal + (fulfil === "Delivery" ? DELIVERY_FEE : 0))}
                        </button>
                      </div>
                    </>
                  ) : null}
                </>
              )}
            </div>
          </>
        ) : null}

        {/* Favorites sheet */}
        {sheet === "favorites" ? (
          <>
            <div className="sheet-backdrop" onClick={closeSheet} />
            <div className="sheet" role="dialog" aria-label="Favorites">
              <div className="sheet-head">
                <h2>Favorites</h2>
                <button className="icon-btn" type="button" aria-label="Close" onClick={closeSheet}>
                  ✕
                </button>
              </div>
              <div className="order-list">
                {favs.length === 0 ? (
                  <p className="empty">No favorites yet. Tap the ♡ on any dish to save it here.</p>
                ) : (
                  favs.map((d) => (
                    <div className="order-line" key={d.id}>
                      <div className="thumb">
                        <div className="ph">{d.emoji}</div>
                      </div>
                      <div className="info">
                        <b>{d.name}</b>
                        <span>{money(d.price)}</span>
                      </div>
                      <button className="add-btn" type="button" aria-label={`Add ${d.name}`} onClick={() => quickAdd(d)}>
                        +
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        ) : null}
      </div>
    </>
  );
}
