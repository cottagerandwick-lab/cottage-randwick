"use client";

import Photo from "./Photo";
import {
  CATEGORIES,
  MENU,
  DRINKS,
  POPULAR_IDS,
  REVIEWS,
  DEAL_PRICE,
  STORE,
  money,
  dishById,
} from "../lib/menu";

export function Hero() {
  return (
    <header className="hero">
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
        <b>136 Avoca Street, Randwick.</b>
      </p>
    </header>
  );
}

export function ServicePills() {
  return (
    <div className="pills">
      <div className="pill">
        <span className="ic">🍽</span>Dine-In
      </div>
      <div className="pill">
        <span className="ic">🛍</span>Pickup
      </div>
      <div className="pill">
        <span className="ic">🛵</span>Delivery
      </div>
    </div>
  );
}

export function SearchBar({ q, onChange, onJump }) {
  return (
    <div className="search-row">
      <label className="search">
        <span>⌕</span>
        <input
          value={q}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Search for food or restaurant"
          aria-label="Search the menu"
        />
        {q && (
          <button className="clear" aria-label="Clear search" onClick={() => onChange("")}>
            ✕
          </button>
        )}
      </label>
      <button className="icon-btn" aria-label="Jump to full menu" onClick={onJump}>
        ⏷
      </button>
    </div>
  );
}

export function CategoryChips({ active, onSelect }) {
  return (
    <div className="chips" role="tablist" aria-label="Menu categories">
      {CATEGORIES.map((c) => (
        <button
          key={c.id}
          role="tab"
          className={`chip ${active === c.id ? "active" : ""}`}
          onClick={() => onSelect(c.id)}
        >
          <span className="thumb">
            <Photo src={c.img} alt="" initial={c.label[0]} />
          </span>
          {c.label}
        </button>
      ))}
    </div>
  );
}

export function DealCard({ onOrder }) {
  return (
    <section className="section" aria-label="Today's Deal">
      <div className="deal">
        <div className="deal-text">
          <div className="kicker">🔥 Today&apos;s Deal</div>
          <h3>
            Double Decker
            <br />
            <span>Burger Combo</span>
          </h3>
          <button className="btn-order" onClick={onOrder}>
            Order Now →
          </button>
        </div>
        <div className="deal-img">
          <Photo src="double-decker.jpg" alt="Double Decker Burger Combo" initial="D" />
        </div>
        <div className="off-badge">
          <b>25%</b>
          <span>OFF</span>
        </div>
      </div>
    </section>
  );
}

function Badge({ badge }) {
  if (!badge) return null;
  if (badge === "Hot")
    return (
      <span className="badge hot">🔥 Hot</span>
    );
  return <span className="badge bestseller">{badge}</span>;
}

function Rating({ rating, reviews }) {
  return (
    <div className="stars">
      <span className="gold">★</span> {rating} ({reviews})
    </div>
  );
}

export function DishCard({ dish, onOpen, onQuickAdd }) {
  return (
    <article className="card">
      <button
        className="thumb"
        style={{ display: "block", width: "100%", padding: 0, textAlign: "left" }}
        onClick={() => onOpen(dish)}
        aria-label={`${dish.name} — customise and order`}
      >
        <Photo src={dish.img} alt={dish.name} initial={dish.name[0]} />
      </button>
      <div className="body">
        <Badge badge={dish.badge} />
        <h3>{dish.name}</h3>
        <Rating rating={dish.rating} reviews={dish.reviews} />
        <div className="row">
          <span className="price">{money(dish.price)}</span>
          <button
            className="add-btn"
            aria-label={`Add ${dish.name} to order`}
            onClick={() => onQuickAdd(dish)}
          >
            +
          </button>
        </div>
      </div>
    </article>
  );
}

export function PopularPicks({ onOpen, onQuickAdd, onSeeAll }) {
  return (
    <section className="section">
      <div className="section-head">
        <h2>Popular Picks</h2>
        <button className="link" onClick={onSeeAll}>
          See All →
        </button>
      </div>
      <div className="picks">
        {POPULAR_IDS.map((id) => {
          const d = dishById(id);
          return <DishCard key={d.id} dish={d} onOpen={onOpen} onQuickAdd={onQuickAdd} />;
        })}
      </div>
    </section>
  );
}

export function MenuSection({ category, query, onOpen, onQuickAdd, menuRef }) {
  const q = query.trim().toLowerCase();
  let items = [];
  let subtitle = "Tap any dish to customise & order";

  if (q) {
    items = MENU.filter((d) => d.name.toLowerCase().includes(q));
    subtitle = items.length
      ? `${items.length} result(s) for “${query.trim()}”`
      : `No matches — try “burger” or “shawarma”`;
  } else if (category === "drinks") {
    items = null; // drinks render as list rows below
  } else {
    items = MENU.filter((d) => d.cat === category);
  }

  return (
    <section className="section" id="menuSection" ref={menuRef}>
      <div className="section-head">
        <h2>Our Menu</h2>
      </div>
      <p className="section-sub">{subtitle}</p>

      {q && items.length === 0 && (
        <p className="empty">Nothing matched. Clear the search to see the full menu.</p>
      )}

      {category === "drinks" && !q ? (
        DRINKS.map((dr) => (
          <div className="drink-row" key={dr.id}>
            <span className="dot" />
            <div className="info">
              <b>{dr.name}</b>
              <span>{dr.note}</span>
            </div>
            <span className="price">{money(dr.price)}</span>
            <button
              className="add-btn"
              aria-label={`Add ${dr.name} to order`}
              onClick={() => onQuickAdd({ ...dr, isDrink: true })}
            >
              +
            </button>
          </div>
        ))
      ) : (
        <div className="grid">
          {items &&
            items.map((d) => (
              <DishCard key={d.id} dish={d} onOpen={onOpen} onQuickAdd={onQuickAdd} />
            ))}
        </div>
      )}
    </section>
  );
}

export function Story() {
  return (
    <section className="section">
      <div className="section-head">
        <h2>Our Story</h2>
      </div>
      <div className="story-card">
        <div className="thumb">
          <Photo
            src="mixed-grill.jpg"
            alt="Cottage Randwick mixed grill platter with dips and flatbread"
            initial="M"
          />
        </div>
        <div className="inner">
          <div className="kicker">MADE WITH PASSION</div>
          <h3>
            Made With Passion.
            <br />
            <span>Served With Love.</span>
          </h3>
          <p>
            At Cottage Randwick, we bring fresh food, bold flavours and quality ingredients
            together. From burgers and shawarma to grilled favourites, every visit is made to
            feel welcoming and memorable.
          </p>
          <div className="stats">
            <div className="stat">
              <b>4.9 ★</b>
              <span>Guest rating</span>
            </div>
            <div className="stat">
              <b>25+</b>
              <span>Dishes &amp; combos</span>
            </div>
            <div className="stat">
              <b>7 days</b>
              <span>Open every week</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Reviews() {
  return (
    <section className="section">
      <div className="section-head">
        <h2>What Guests Say</h2>
      </div>
      {REVIEWS.map((r) => (
        <article className="review" key={r.name}>
          <div className="stars5">★★★★★</div>
          <p>“{r.text}”</p>
          <div className="who">
            <span className="av">{r.name[0]}</span>
            <div>
              <b>{r.name}</b>
              <span>{r.place}</span>
            </div>
          </div>
        </article>
      ))}
    </section>
  );
}

export function Visit({ visitRef }) {
  return (
    <section className="section" id="visitSection" ref={visitRef}>
      <div className="section-head">
        <h2>Visit Our Store</h2>
      </div>
      <div className="visit-card">
        <div className="kicker">RANDWICK · SYDNEY</div>
        <h3>
          Cottage <span>Randwick</span>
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
          <span className="ic">☎</span>
          <div>
            <b>{STORE.phone}</b>
            <span>Call for pickup, dine-in bookings &amp; catering</span>
          </div>
        </div>
        <div className="contact-row">
          <span className="ic">✉</span>
          <div>
            <b>{STORE.email}</b>
            <span>We reply within one business day</span>
          </div>
        </div>
        <div className="btn-row">
          <a className="btn-primary" href={STORE.phoneHref}>
            Call the Store
          </a>
          <a className="btn-dark" href={STORE.directions} target="_blank" rel="noreferrer">
            Get Directions ↗
          </a>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer>
      <div className="brand">
        COTTAGE <span>RANDWICK</span>
      </div>
      Freshly prepared. Packed with care. Made for you.
      <br />
      {STORE.address} · <a href={STORE.phoneHref}>{STORE.phone}</a>
      <br />© 2026 Cottage Randwick. All rights reserved.
    </footer>
  );
}
