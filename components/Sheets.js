"use client";

import { useState } from "react";
import Photo from "./Photo";
import { SIZES, EXTRAS, DELIVERY_FEE, STORE, money, drinkAsDish } from "../lib/menu";
import { DishCard } from "./Sections";

function Badge({ badge }) {
  if (!badge) return null;
  if (badge === "Hot") return <span className="badge hot">🔥 Hot</span>;
  return <span className="badge bestseller">{badge}</span>;
}

export function DetailSheet({ dish, isFav, onToggleFav, onClose, onAdd }) {
  const [size, setSize] = useState("regular");
  const [extras, setExtras] = useState(() =>
    Object.fromEntries(EXTRAS.map((e) => [e.id, e.on]))
  );
  const [qty, setQty] = useState(1);

  if (!dish) return null;
  const sizeAdd = SIZES.find((s) => s.id === size).add;
  const extrasAdd = EXTRAS.filter((e) => extras[e.id]).reduce((s, e) => s + e.add, 0);
  const total = (dish.price + sizeAdd + extrasAdd) * qty;
  const sizeLabel = SIZES.find((s) => s.id === size).label;
  const extrasLabels = EXTRAS.filter((e) => extras[e.id]).map((e) => e.label);

  return (
    <>
      <div className="sheet-backdrop" onClick={onClose} />
      <div className="sheet" role="dialog" aria-label={dish.name}>
        <div className="sheet-hero">
          <Photo src={dish.img} alt={dish.name} initial={dish.name[0]} />
          <div className="sheet-top">
            <button className="icon-btn" aria-label="Back" onClick={onClose}>
              ←
            </button>
            <button
              className={`heart-btn ${isFav ? "saved" : ""}`}
              aria-label={isFav ? "Remove from favorites" : "Save to favorites"}
              onClick={() => onToggleFav(dish)}
            >
              {isFav ? "♥" : "♡"}
            </button>
          </div>
        </div>
        <div className="sheet-body">
          <Badge badge={dish.badge} />
          <h2>{dish.name}</h2>
          <div className="stars">
            <span className="gold">★</span> {dish.rating} ({dish.reviews})
          </div>
          <div className="price" style={{ color: "#ff6a00", marginTop: 8 }}>
            {money(dish.price)}
          </div>
          <p className="desc">{dish.desc}</p>

          <h4>Customize</h4>
          <div className="size-pills">
            {SIZES.map((s) => (
              <button
                key={s.id}
                className={size === s.id ? "active" : ""}
                onClick={() => setSize(s.id)}
              >
                {s.label}
                {s.add ? ` +$${s.add}` : ""}
              </button>
            ))}
          </div>

          <div style={{ marginTop: 12 }}>
            {EXTRAS.map((e) => (
              <div className="toggle-row" key={e.id}>
                <div>
                  {e.label} <span>+${e.add.toFixed(2)}</span>
                </div>
                <button
                  className={`toggle ${extras[e.id] ? "on" : ""}`}
                  role="switch"
                  aria-checked={extras[e.id]}
                  aria-label={e.label}
                  onClick={() => setExtras({ ...extras, [e.id]: !extras[e.id] })}
                />
              </div>
            ))}
          </div>

          <div className="sheet-foot">
            <div className="stepper">
              <button aria-label="Decrease quantity" onClick={() => setQty(Math.max(1, qty - 1))}>
                −
              </button>
              <b>{qty}</b>
              <button aria-label="Increase quantity" onClick={() => setQty(Math.min(20, qty + 1))}>
                +
              </button>
            </div>
            <button
              className="btn-primary"
              style={{ flex: 1 }}
              onClick={() =>
                onAdd({
                  dish,
                  size: sizeLabel,
                  extras: extrasLabels,
                  qty,
                  unit: dish.price + sizeAdd + extrasAdd,
                })
              }
            >
              Add to Cart | {money(total)}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

export function OrdersSheet({ lines, fulfil, onFulfil, onChangeQty, onClose, onPlace, confirm }) {
  const subtotal = lines.reduce((s, l) => s + l.unit * l.qty, 0);
  const fee = fulfil === "Delivery" ? DELIVERY_FEE : 0;
  const total = subtotal + fee;

  return (
    <>
      <div className="sheet-backdrop" onClick={onClose} />
      <div className="sheet" role="dialog" aria-label="Your Order">
        <div className="sheet-head">
          <h2>Your Order</h2>
          <button className="icon-btn" aria-label="Close orders" onClick={onClose}>
            ✕
          </button>
        </div>

        {confirm ? (
          <div className="confirm">
            <div className="tick">✓</div>
            <h2>Order {confirm.number} received!</h2>
            <div className="lines">
              {confirm.lines.map((l, i) => (
                <div key={i}>
                  {l.qty} × {l.label} — {money(l.unit * l.qty)}
                </div>
              ))}
            </div>
            <p>
              {confirm.fulfil} · Total {money(confirm.total)}
              <br />
              We&apos;re firing up the grill. To confirm, call us — or just come in, we&apos;ll
              have it hot and ready.
            </p>
            <div className="btn-row">
              <a className="btn-primary" href={STORE.phoneHref}>
                Call {STORE.phone}
              </a>
              <a className="btn-dark" href={STORE.directions} target="_blank" rel="noreferrer">
                Directions ↗
              </a>
            </div>
          </div>
        ) : lines.length === 0 ? (
          <p className="empty" style={{ marginTop: 30 }}>
            Your order is empty. Add something delicious from the menu.
          </p>
        ) : (
          <>
            <div className="fulfil">
              {["Pickup", "Delivery", "Dine-In"].map((f) => (
                <button
                  key={f}
                  className={fulfil === f ? "active" : ""}
                  onClick={() => onFulfil(f)}
                >
                  {f}
                </button>
              ))}
            </div>
            <div className="order-list">
              {lines.map((l) => (
                <div className="order-line" key={l.key}>
                  <div className="thumb">
                    <Photo src={l.dish.img} alt={l.dish.name} initial={l.dish.name[0]} />
                  </div>
                  <div className="info">
                    <b>{l.label}</b>
                    <span>{money(l.unit)} each</span>
                    <div className="mini-stepper">
                      <button aria-label="Decrease" onClick={() => onChangeQty(l.key, -1)}>
                        −
                      </button>
                      <b>{l.qty}</b>
                      <button aria-label="Increase" onClick={() => onChangeQty(l.key, 1)}>
                        +
                      </button>
                    </div>
                  </div>
                  <span className="line-total">{money(l.unit * l.qty)}</span>
                </div>
              ))}
            </div>
            <div className="totals">
              <div>
                <span>Subtotal</span>
                <span>{money(subtotal)}</span>
              </div>
              <div>
                <span>{fulfil === "Delivery" ? "Delivery fee" : `${fulfil} — Free`}</span>
                <span>{fee ? money(fee) : "Free"}</span>
              </div>
              <div className="total">
                <span>Total</span>
                <span>{money(total)}</span>
              </div>
            </div>
            <div className="place-wrap">
              <button className="btn-primary" onClick={() => onPlace(total)}>
                Place Order · {money(total)}
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}

export function FavoritesSheet({ favs, onOpen, onQuickAdd, onClose }) {
  return (
    <>
      <div className="sheet-backdrop" onClick={onClose} />
      <div className="sheet" role="dialog" aria-label="Favorites">
        <div className="sheet-head">
          <h2>Favorites</h2>
          <button className="icon-btn" aria-label="Close favorites" onClick={onClose}>
            ✕
          </button>
        </div>
        {favs.length === 0 ? (
          <p className="empty" style={{ marginTop: 30 }}>
            No favorites yet. Tap the heart on any dish to save it here.
          </p>
        ) : (
          <div className="section">
            <div className="grid">
              {favs.map((f) => {
                const dish = f.isDrink ? drinkAsDish(f) : f;
                return (
                  <DishCard key={f.id} dish={dish} onOpen={onOpen} onQuickAdd={onQuickAdd} />
                );
              })}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
