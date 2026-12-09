"use client";

import Photo from "./Photo";
import { STORE } from "../lib/menu";

export function TopBar({ onMenu }) {
  return (
    <div className="topbar">
      <button className="icon-btn" aria-label="Open menu" onClick={onMenu}>
        ☰
      </button>
      <div className="avatar" aria-label="Cottage Randwick">
        <Photo src="hero-shawarma.jpg" alt="Cottage Randwick signature shawarma" initial="C" />
        <span className="dot" />
      </div>
    </div>
  );
}

export function Drawer({ open, onClose, onNav }) {
  if (!open) return null;
  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} />
      <aside className="drawer">
        <div className="brand">
          COTTAGE <span>RANDWICK</span>
        </div>
        <nav>
          <button onClick={() => onNav("home")}>Home</button>
          <button onClick={() => onNav("menu")}>Menu</button>
          <button onClick={() => onNav("orders")}>Orders</button>
          <button onClick={() => onNav("favorites")}>Favorites</button>
          <button onClick={() => onNav("visit")}>Visit the Store</button>
        </nav>
        <div className="foot">
          <a href={STORE.phoneHref}>Call {STORE.phone}</a>
          <br />
          <a href={`mailto:${STORE.email}`}>Email Us</a>
          <br />
          {STORE.address}
          <br />
          <a href={STORE.directions} target="_blank" rel="noreferrer">
            Get Directions ↗
          </a>
        </div>
      </aside>
    </>
  );
}

const NAV = [
  { id: "home", label: "Home", icon: "⌂" },
  { id: "menu", label: "Menu", icon: "▤" },
  { id: "orders", label: "Orders", icon: "▣" },
  { id: "favorites", label: "Favorites", icon: "♡" },
];

export function BottomNav({ active, cartCount, onNav }) {
  return (
    <nav className="bottom-nav">
      {NAV.map((item) => (
        <button
          key={item.id}
          className={active === item.id ? "active" : ""}
          onClick={() => onNav(item.id)}
        >
          <span className="ic">{item.icon}</span>
          {item.label}
          {item.id === "orders" && cartCount > 0 && <span className="count">{cartCount}</span>}
        </button>
      ))}
    </nav>
  );
}

export function Toast({ text }) {
  if (!text) return null;
  return <div className="toast">{text}</div>;
}
