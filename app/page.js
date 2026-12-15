"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  CATEGORIES,
  MENU,
  POPULAR_IDS,
  FAVOURITE_IDS,
  EXTRAS,
  COMBO_PRICE,
  COMBO_NOTE,
  DEAL_PRICE,
  DELIVERY_FEE,
  RESERVATION_FEE,
  STORE,
  money,
  dishById,
  sizePrice,
} from "../lib/menu";

/* AI chatbot — lazy-loaded (next/dynamic, ssr: false) so it costs nothing
   until Chat is first opened. Fully client-side, no backend needed. */
const ChatPanel = dynamic(() => import("./components/ChatPanel"), { ssr: false });
import { SquareCardField, newAttemptId } from "./SquareCardField";

// Online ordering hours (Australia/Sydney): Sun-Thu 11:00-22:00,
// Fri-Sat 11:00-24:00. Worker enforces this too; this is the UX notice.
function orderingOpenNow() {
  try {
    const parts = new Intl.DateTimeFormat("en-AU", {
      timeZone: "Australia/Sydney",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(new Date());
    const get = (t) => (parts.find((p) => p.type === t) || {}).value || "";
    let hour = parseInt(get("hour"), 10);
    if (hour === 24) hour = 0;
    const minutes = hour * 60 + parseInt(get("minute"), 10);
    const day = get("weekday");
    const close = day === "Fri" || day === "Sat" ? 24 * 60 : 22 * 60;
    return minutes >= 11 * 60 && minutes < close;
  } catch (e) {
    return true;
  }
}
const ORDERING_CLOSED_MSG =
  "Online ordering is closed right now. We take online orders Sunday to Thursday 11am\u201310pm and Friday to Saturday 11am\u201312am.";

/* Delivery is OFF for now (Faraz, 11 Dec 2026): online orders are
   Pickup and Dine-In only; Delivery shows as unavailable and no
   delivery fee is ever added. To re-enable delivery later: set this
   flag to true AND set Worker var DELIVERY_ENABLED=true (both). */
const DELIVERY_ENABLED = false;

/* ------------------------------------------------------------------ */
/* Unique look: one set of inline SVG line icons, stroke currentColor, */
/* 1.8px, orange/white palette only. No colourful emoji anywhere.      */
/* ------------------------------------------------------------------ */
function Icon({ name, size = 20 }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true",
  };
  switch (name) {
    case "home":
      return (
        <svg {...common}>
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 9.5V21h14V9.5" />
          <path d="M9.5 21v-6h5v6" />
        </svg>
      );
    case "menu": // fork and knife
      return (
        <svg {...common}>
          <path d="M7 3v7a2 2 0 0 0 2 2h0a2 2 0 0 0 2-2V3" />
          <path d="M9 3v18" />
          <path d="M17 3c-1.5 1.5-2 4-2 6 0 1.5 1 2 2 2v10" />
        </svg>
      );
    case "bag": // shopping bag — Orders / Pickup
      return (
        <svg {...common}>
          <path d="M5 8h14l-1.2 12.2a1.5 1.5 0 0 1-1.5 1.3H7.7a1.5 1.5 0 0 1-1.5-1.3L5 8Z" />
          <path d="M8.5 10V6.5a3.5 3.5 0 0 1 7 0V10" />
        </svg>
      );
    case "chat": // speech bubble — AI chat
      return (
        <svg {...common}>
          <path d="M21 11.5a8.5 8.5 0 0 1-12.4 7.5L3 21l2-5.6A8.5 8.5 0 1 1 21 11.5Z" />
          <path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01" />
        </svg>
      );
    case "cloche": // Dine-In — serving dome
      return (
        <svg {...common}>
          <path d="M4 17a8 8 0 0 1 16 0" />
          <path d="M2.5 17h19" />
          <path d="M12 9V7.5" />
          <circle cx="12" cy="6.5" r="1" />
        </svg>
      );
    case "truck": // Delivery
      return (
        <svg {...common}>
          <path d="M2.5 6h12v10h-12z" />
          <path d="M14.5 10h4l3 3.5V16h-7" />
          <circle cx="7" cy="18" r="1.8" />
          <circle cx="17.5" cy="18" r="1.8" />
        </svg>
      );
    case "search":
      return (
        <svg {...common}>
          <circle cx="11" cy="11" r="6.5" />
          <path d="m16 16 4.5 4.5" />
        </svg>
      );
    case "sliders":
      return (
        <svg {...common}>
          <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
          <circle cx="16" cy="7" r="2" />
          <circle cx="10" cy="17" r="2" />
        </svg>
      );
    case "phone":
      return (
        <svg {...common}>
          <path d="M5 4h4l1.5 4.5L8 10.5a12 12 0 0 0 5.5 5.5l2-2.5L20 15v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2Z" />
        </svg>
      );
    case "mail":
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m3.5 7 8.5 6 8.5-6" />
        </svg>
      );
    case "flame":
      return (
        <svg {...common}>
          <path d="M12 3s5.5 4.5 5.5 9.5a5.5 5.5 0 0 1-11 0c0-2 1-3.5 2-5 .3 1.2 1 2 2 2.5C10 7.5 11 5 12 3Z" />
        </svg>
      );
    case "drink":
      return (
        <svg {...common}>
          <path d="M6 4h12l-1.5 16h-9L6 4Z" />
          <path d="m13 4 2.5-2.5" />
        </svg>
      );
    case "fries":
      return (
        <svg {...common}>
          <path d="M7 9h10l-1.2 11a1.5 1.5 0 0 1-1.5 1.3H9.7a1.5 1.5 0 0 1-1.5-1.3L7 9Z" />
          <path d="M8.5 9 8 4M12 9V3.5M15.5 9 16 4" />
        </svg>
      );
    case "salad": // bowl with greens
      return (
        <svg {...common}>
          <path d="M4 12h16a8 8 0 0 1-16 0Z" />
          <path d="M8 12c0-3 1.5-5 4-6M12 12c.5-2.5 2-4 3.5-4.5" />
        </svg>
      );
    case "cake": // trilice cake slice
      return (
        <svg {...common}>
          <path d="M4 13h16l-1.5 6.5h-13L4 13Z" />
          <path d="M5 13c1-3 4-4.5 7-4.5S18 10 19 13" />
          <path d="M12 8.5V6" />
        </svg>
      );
    case "close":
      return (
        <svg {...common}>
          <path d="m6 6 12 12M18 6 6 18" />
        </svg>
      );
    case "back":
      return (
        <svg {...common}>
          <path d="M15 5l-7 7 7 7" />
        </svg>
      );
    default:
      return null;
  }
}

/* Photo for a dish, or a plain dark tile with a single-colour line icon
   when the dish has no original photo. Never an emoji, never AI. */
function DishThumb({ dish, className }) {
  if (dish.image) {
    return <img className={className || "dish-img"} src={dish.image} alt={dish.name} loading="lazy" />;
  }
  const icon =
    dish.cat === "fries"
      ? "fries"
      : dish.cat === "shakes"
        ? "drink"
        : dish.cat === "desserts"
          ? "cake"
          : dish.cat === "salads" || dish.cat === "dips"
            ? "salad"
            : "menu";
  return (
    <div className="tile-empty" aria-hidden="true">
      <Icon name={icon} size={34} />
    </div>
  );
}

const HERO_VIDEOS = [
  { src: "/videos/shawarma-grill.mp4", label: "Shawarma grilling" },
  { src: "/videos/pizza-making.mp4", label: "Pizza making" },
  { src: "/videos/burger-grill.mp4", label: "Burger grilling" },
];

const DEAL_DISH = {
  id: "deal-double-decker",
  name: "Double Decker Burger Combo",
  price: DEAL_PRICE,
  rating: 4.8,
  reviews: 265,
  badge: null,
  cat: "burgers",
  image: "/images/combo-burger.webp",
  sizes: [{ id: "combo", label: "Combo", price: DEAL_PRICE }],
  combo: false,
  desc: "Double Decker Double $18 + Make it a Combo $7 = $25. Regular chips + 375ml can or water.",
};

const COMBO_DEALS = [
  { ...DEAL_DISH, id: "deal-double-decker", name: "Double Decker Burger Combo", price: 25, tag: "Today's Deal", desc: "Double Decker Double $18 + Make it a Combo $7 = $25. Regular chips + 375ml can or water." },
  { id: "deal-grill-combo", name: "Cottage Grill Combo", price: 40, rating: 4.9, reviews: 287, cat: "plates", image: "/images/profile/profile-grill-combo-mixed-plate.jpg", tag: "Combo Deal", desc: "Mixed 3 skewers, 2 Falafels, 2 Kebba, Tabouli & Fattoush, Garlic & Hummus. Includes 600ml drink." },
  { id: "deal-chicken-shawarma-combo", name: "Chicken Shawarma Roll Combo", price: 23, rating: 4.9, reviews: 412, cat: "shawarma", image: "/images/profile/profile-shawarma-roll.jpg", tag: "Combo Deal", desc: "Chicken Shawarma Roll Single $16 + Combo $7 = $23. Regular chips + 375ml can or water." },
  { id: "deal-lamb-shawarma-combo", name: "Lamb Shawarma Roll Combo", price: 25, rating: 4.8, reviews: 196, cat: "shawarma", image: "/images/profile/profile-shawarma-roll.jpg", tag: "Combo Deal", desc: "Lamb Shawarma Roll Single $18 + Combo $7 = $25. Regular chips + 375ml can or water." },
  { id: "deal-mix-shawarma-combo", name: "Mix Shawarma Roll Combo", price: 25, rating: 4.8, reviews: 174, cat: "shawarma", image: "/images/profile/profile-shawarma-roll.jpg", tag: "Combo Deal", desc: "Mix Shawarma Roll Single $18 + Combo $7 = $25. Regular chips + 375ml can or water." },
  { id: "deal-grill-shawarma-combo", name: "Grill Shawarma Roll Combo", price: 23, rating: 4.7, reviews: 158, cat: "shawarma", image: "/images/shawarma.jpg", tag: "Combo Deal", desc: "Grill Shawarma Roll Single $16 + Combo $7 = $23. Regular chips + 375ml can or water." },
];

function Stars({ rating, reviews }) {
  const count = reviews >= 1000 ? `${(reviews / 1000).toFixed(1)}K` : `${reviews}`;
  return (
    <div className="stars">
      <span className="gold">★</span> <b>{rating.toFixed(1)}</b> <span className="count">({count})</span>
    </div>
  );
}

/* Every product card is exactly like the Combo Deal card Faraz sent:
   dark left panel, flame kicker, two-tone name, price, orange Order Now
   pill, big photo on the right. No red badge, no rating, no Bestseller tag. */
function DishCard({ dish, onOpen, onQuickAdd }) {
  const cat = CATEGORIES.find((c) => c.id === dish.cat);
  const words = dish.name.split(" ");
  return (
    <div
      className="deal product-deal"
      onClick={() => onOpen(dish)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter") onOpen(dish);
      }}
    >
      <div className="deal-text">
        <div className="kicker">
          <Icon name="flame" size={14} /> {cat?.label || dish.cat}
        </div>
        <h3>
          {words.slice(0, 2).join(" ")}
          <br />
          <span>{words.slice(2).join(" ")}</span>
        </h3>
        <p className="deal-price">{money(dish.price)}</p>
        <button
          type="button"
          className="btn-order"
          onClick={(e) => {
            e.stopPropagation();
            // Order Now opens the product detail first — it does NOT
            // add straight to the cart. The customer adds from the detail.
            onOpen(dish);
          }}
        >
          <span>Order Now</span>
          <span aria-hidden="true">→</span>
        </button>
      </div>
      <div className="deal-img" aria-hidden="true">
        <DishThumb dish={dish} />
      </div>
    </div>
  );
}

export default function Home() {
  const [category, setCategory] = useState("burgers");
  const [query, setQuery] = useState("");
  const [detail, setDetail] = useState(null);
  const [sheet, setSheet] = useState(null); // "orders" | "reserve" | null
  const [drawer, setDrawer] = useState(false);
  const [cart, setCart] = useState([]);
  const [chatOpen, setChatOpen] = useState(false);
  const [fulfil, setFulfil] = useState("Dine-In");
  const [custName, setCustName] = useState("");
  const [custPhone, setCustPhone] = useState("");
  const [custEmail, setCustEmail] = useState("");
  const [custAddress, setCustAddress] = useState("");
  const [addrSuggest, setAddrSuggest] = useState([]);
  const [addrSearching, setAddrSearching] = useState(false);
  const [addrOpen, setAddrOpen] = useState(false);
  const addrTimer = useRef(null);
  const addrReq = useRef(0);
  const [showDetails, setShowDetails] = useState(false); // Place Order first, then name/phone/email, then Confirm Order
  const [formError, setFormError] = useState("");
  const [confirm, setConfirm] = useState(null);
  const [chatBadge, setChatBadge] = useState(false);
  const cardRef = useRef(null);
  const clientAttemptRef = useRef(null); // {id, sig} reused on retry
  const [paying, setPaying] = useState(false);
  const [orderingOpen, setOrderingOpen] = useState(true);
  useEffect(() => {
    const tick = () => setOrderingOpen(orderingOpenNow());
    tick();
    const id = setInterval(tick, 60000);
    return () => clearInterval(id);
  }, []);
  const [myOrders, setMyOrders] = useState([]); const savedDetailsLoadedRef = useRef(false);
  useEffect(() => {
    try { setMyOrders(JSON.parse(localStorage.getItem("cottage-my-orders") || "[]")); } catch (e) {} if (!savedDetailsLoadedRef.current) { savedDetailsLoadedRef.current = true; try { const savedDetails = JSON.parse(localStorage.getItem("cottage-customer-details") || "null"); if (savedDetails) { if (savedDetails.name) setCustName(savedDetails.name); if (savedDetails.phone) setCustPhone(savedDetails.phone); if (savedDetails.email) setCustEmail(savedDetails.email); if (savedDetails.address) setCustAddress(savedDetails.address); if (["Dine-In", "Pickup", "Delivery"].includes(savedDetails.fulfil)) setFulfil(savedDetails.fulfil === "Delivery" && !DELIVERY_ENABLED ? "Pickup" : savedDetails.fulfil); } } catch (e) {} }
  }, [confirm]);
  // Table reservation — date, time (10 AM – 9:30 PM slots), guests, contact.
  const [resDate, setResDate] = useState("");
  const [resTime, setResTime] = useState("7:00 PM");
  const [resGuests, setResGuests] = useState(2);
  const [resName, setResName] = useState("");
  const [resPhone, setResPhone] = useState("");
  const [resEmail, setResEmail] = useState("");
  const [resNote, setResNote] = useState("");
  const [resError, setResError] = useState("");
  const [resConfirm, setResConfirm] = useState(null);
  const [toast, setToast] = useState("");
  const [activeNav, setActiveNav] = useState("home");
  // Hero background making videos: pizza -> burger -> shawarma, muted, no sound.
  const [heroVideo, setHeroVideo] = useState(0);
  const [heroLeaving, setHeroLeaving] = useState(false);
  const heroNext = () => {
    if (heroLeaving) return;
    setHeroLeaving(true);
    // Fast, sharp professional transition: old video exits quickly, next one snaps in.
    setTimeout(() => {
      setHeroVideo((v) => (v + 1) % HERO_VIDEOS.length);
      setHeroLeaving(false);
    }, 350);
  };

  // Detail-sheet state — sizes come from the dish itself (real menu sizes)
  const [size, setSize] = useState(null);
  const [combo, setCombo] = useState(false);
  const [extras, setExtras] = useState([]);
  const [qty, setQty] = useState(1);

  const scrollRef = useRef(null); const conversationIdRef = useRef("chat-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8));



  const dealsRef = useRef(null);
  // Combo Deals slider (top): every 3.5s slide one deal, wrap to start.
  // Popular Picks has NO auto-slider, as Faraz asked.
  useEffect(() => {
    const el = dealsRef.current;
    if (!el) return;
    const t = setInterval(() => {
      const max = el.scrollWidth - el.clientWidth;
      if (el.scrollLeft >= max - 10) el.scrollTo({ left: 0, behavior: "smooth" });
      else el.scrollBy({ left: 340, behavior: "smooth" });
    }, 3500);
    return () => clearInterval(t);
  }, []);
// #admin — open the admin panel. The panel lives on a separate Pages
  // site (https://cottage-randwick-admin.pages.dev/), so the hash just
  // redirects there. No visible UI change. Checked on load and on
  // hashchange, so #admin works even if added after the page loaded.
  useEffect(() => { const goAdmin = () => { if (window.location.hash === "#admin") { window.location.href = "https://cottage-randwick-admin.pages.dev/"; } }; goAdmin(); window.addEventListener("hashchange", goAdmin); return () => window.removeEventListener("hashchange", goAdmin); 
                  }, []); const menuRef = useRef(null);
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

  const addLine = useCallback((dish, sizeId, extraIds, q, unit, comboOn) => {
    const key = `${dish.id}|${sizeId}|${extraIds.join("+")}|${comboOn ? "combo" : ""}`;
    const sizeLabel = (dish.sizes || []).find((s) => s.id === sizeId)?.label || "";
    const extraLabels = extraIds.map((id) => EXTRAS.find((e) => e.id === id)?.label).filter(Boolean);
    const label = `${dish.name}${sizeLabel ? ` · ${sizeLabel}` : ""}${comboOn ? " · Combo" : ""}${extraLabels.length ? ` · ${extraLabels.join(", ")}` : ""}`;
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
      const first = (dish.sizes || [])[0];
      addLine(dish, first ? first.id : "", [], 1, dish.price, false);
      showToast(`Added to order · ${dish.name}`);
    },
    [addLine, showToast]
  );

  const openDetail = (dish) => {
    setDetail(dish);
    setSize((dish.sizes || [])[0]?.id || "");
    setCombo(false);
    setExtras([]);
    setQty(1);
  };

  const detailUnit = detail
    ? sizePrice(detail, size) +
      (combo && detail.combo ? COMBO_PRICE : 0) +
      extras.reduce((s, id) => s + (EXTRAS.find((e) => e.id === id)?.add || 0), 0)
    : 0;

  // What each size actually includes, in detail — Single vs Double etc.
  // Values come from the real menu posters (patty/skewer counts, combo
  // contents, pizza inches). Double Decker is the one exception: its
  // Single already has 2 patties, so Double doubles that to 4.
  const sizeDetail = (dish, sizeId) => {
    const s = (dish.sizes || []).find((x) => x.id === sizeId);
    if (!s) return "";
    if (dish.cat === "burgers") {
      if (dish.id === "chicken-royale" || dish.id === "fried-chicken-burger")
        return "As described above.";
      if (dish.id === "double-decker")
        return sizeId === "double"
          ? "Double Decker with double patties — 4 smashed beef patties in total, same milk bun, cheese, lettuce, pickles, fresh onion & Cottage special sauce."
          : "Double Decker as listed — 2 smashed beef patties, same milk bun, cheese, lettuce, pickles, fresh onion & Cottage special sauce.";
      if (dish.id === "veg-burger")
        return sizeId === "double"
          ? "2 veg patties — lettuce, tomato, fresh onion & Cottage special sauce on a milk bun."
          : "1 veg patty — lettuce, tomato, fresh onion & Cottage special sauce on a milk bun.";
      return sizeId === "double"
        ? "2 smashed beef patties — everything else same as Single."
        : "1 smashed beef patty — as described above.";
    }
    if (dish.cat === "shawarma") {
      return sizeId === "combo"
        ? "Roll + regular chips + 375ml can or water."
        : "Roll only — no chips or drink included.";
    }
    if (["chicken-shish-plate", "lamb-shish-plate", "beef-kafta-shish-plate", "mix-shish-plate"].includes(dish.id)) {
      const n = sizeId === "single" ? 1 : sizeId === "double" ? 2 : 3;
      return `${n} skewer${n > 1 ? "s" : ""} — served with Tabouli or Fattoush, Lebanese Bread, Garlic Sauce and Hummus.`;
    }
    if (dish.cat === "pizza") return `${s.label} pizza — toppings as described above.`;
    if (dish.id === "snack-pack") return `${s.label} Snack Pack — choice of meat Chicken / Lamb / Mix, choice of sauce.`;
    if (dish.id === "falafels-only") return sizeId === "12" ? "12 falafels." : "6 falafels.";
    if (dish.cat === "fries" && dish.id === "chips") return `${s.label} chips.`;
    if (dish.cat === "salads") return `${s.label} salad.`;
    if (dish.cat === "dips") return `${s.label} dip.`;
    return `${s.label} — ${money(s.price)}.`;
  };

  const handleDetailAdd = () => {
    if (!detail) return;
    addLine(detail, size, extras, qty, detailUnit, combo && detail.combo);
    setDetail(null);
    setConfirm(null);
    setSheet("orders");
    setActiveNav("orders");
  };

  /* Repeat a past order: put exactly those items back into the cart. */ const repeatOrder = (order) => { const validLines = (order.lines || []).filter((l) => l && l.dish); if (!validLines.length) { showToast("This past order cannot be repeated."); return; } setCart([]); validLines.forEach((l) => { if (!l || !l.dish) return; addLine(l.dish, l.size || "", l.extras || [], l.qty || 1, l.unit, (l.key || "").endsWith("|combo")); }); setConfirm(null); if (["Dine-In", "Pickup", "Delivery"].includes(order.fulfil)) setFulfil(order.fulfil === "Delivery" && !DELIVERY_ENABLED ? "Pickup" : order.fulfil); if (order.name) setCustName(order.name); if (order.phone) setCustPhone(order.phone); if (order.email) setCustEmail(order.email); if (order.address) setCustAddress(order.address); setFormError(""); setSheet("orders"); setActiveNav("orders"); setShowDetails(true); showToast("Past order ready at checkout."); }; const changeQty = useCallback((key, delta) => {
    setCart((prev) =>
      prev.map((l) => (l.key === key ? { ...l, qty: l.qty + delta } : l)).filter((l) => l.qty > 0)
    );
  }, []);

  // Delivery address auto-suggestion — same free OpenStreetMap
  // Nominatim approach as EK415, no Google key, Sydney-bounded.
  // Free-text entry is always allowed if suggestions fail or are empty.
  const fetchAddrSuggestions = useCallback((value) => {
    const v = value.trim();
    clearTimeout(addrTimer.current);
    if (v.length < 3) {
      setAddrSuggest([]);
      setAddrOpen(false);
      setAddrSearching(false);
      return;
    }
    setAddrSearching(true);
    setAddrOpen(true);
    addrTimer.current = setTimeout(async () => {
      const id = ++addrReq.current;
      try {
        const url = new URL("https://nominatim.openstreetmap.org/search");
        url.searchParams.set("format", "json");
        url.searchParams.set("addressdetails", "1");
        url.searchParams.set("countrycodes", "au");
        url.searchParams.set("viewbox", "150.5,-34.2,151.4,-33.5");
        url.searchParams.set("bounded", "1");
        url.searchParams.set("limit", "5");
        url.searchParams.set("q", v);
        const res = await fetch(url.toString(), { headers: { Accept: "application/json" } });
        if (!res.ok) throw new Error("suggest failed");
        const items = await res.json();
        if (id !== addrReq.current) return;
        setAddrSuggest(
          (Array.isArray(items) ? items : []).map((it) => ({
            display: it.display_name,
            short: (it.address && (it.address.road || it.address.suburb || it.address.town || it.address.city)) || it.display_name.split(",")[0],
          }))
        );
      } catch {
        if (id === addrReq.current) setAddrSuggest([]);
      } finally {
        if (id === addrReq.current) setAddrSearching(false);
      }
    }, 350);
  }, []);

  const pickAddress = (s) => {
    setCustAddress(s.display);
    setAddrSuggest([]);
    setAddrOpen(false);
    setAddrSearching(false);
  };

  const placeOrder = async () => {
    // Card-only online ordering via Square. The order is confirmed ONLY
    // after the Worker reports the Square payment as paid.
    if (!orderingOpenNow()) {
      setFormError(ORDERING_CLOSED_MSG);
      return;
    }
    if (paying) return;
    const name = custName.trim();
    const phone = custPhone.trim();
    const email = custEmail.trim();
    const address = custAddress.trim();
    if (!name || !phone || !email) {
      setFormError("Please enter your name, phone number and email.");
      return;
    }
    if (!email.includes("@") || !email.includes(".")) {
      setFormError("Please enter a valid email address.");
      return;
    }
    if (fulfil === "Delivery" && !DELIVERY_ENABLED) {
      // Delivery is off for now — never send a Delivery order or fee.
      setFulfil("Pickup");
      setFormError("Delivery is unavailable right now. Please choose Pickup or Dine-In.");
      return;
    }
    if (fulfil === "Delivery" && !address) {
      setFormError("Please enter your delivery address.");
      return;
    }
    if (confirm && confirm.pending) return;
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
    if (!apiUrl) {
      setFormError("Card payment is not available right now. Please call the store.");
      return;
    }
    try { localStorage.setItem("cottage-customer-details", JSON.stringify({ name, phone, email, address, fulfil })); } catch (e) {}
    setFormError("");
    const deliveryFee = DELIVERY_ENABLED && fulfil === "Delivery" ? DELIVERY_FEE : 0;
    const total = cartTotal + deliveryFee;
    const snapshot = cart;
    const lines = cart.map((l) => ({ label: l.label, qty: l.qty, unit: l.unit }));
    // One clientAttemptId per unchanged checkout: a retry after a decline
    // reuses the same Cottage order; changing the cart starts a new attempt.
    const sig = JSON.stringify({ fulfil, total, lines: lines.map((l) => [l.label, l.qty, l.unit]) });
    if (!clientAttemptRef.current || clientAttemptRef.current.sig !== sig) {
      clientAttemptRef.current = { id: newAttemptId("checkout"), sig };
    }
    setPaying(true);
    try {
      // Tokenize the card BEFORE showing any banner or posting the order.
      let tok;
      try {
        tok = await cardRef.current.tokenize({ amount: total, name, email, phone, address });
      } catch (e) {
        setFormError((e && e.message) || "Please check your card details and try again.");
        return;
      }
      // Pending banner: "Processing payment…" — never "confirmed" yet.
      setConfirm({ number: "…", lines: snapshot, fulfil, total, name, phone, email, address, pending: true });
      let data = null;
      let resOk = false;
      try {
        const res = await fetch(`${apiUrl.replace(/\/$/, "")}/api/orders`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fulfil,
            name,
            phone,
            email,
            address,
            lines,
            subtotal: cartTotal,
            deliveryFee,
            total,
            paymentMethod: "card",
            sourceId: tok.sourceId,
            verificationToken: tok.verificationToken,
            clientAttemptId: clientAttemptRef.current.id,
            paymentAttemptId: newAttemptId("pay"),
          }),
        });
        resOk = res.ok;
        data = await res.json().catch(() => null);
      } catch (e) {
        // Network failure: payment state unknown. Keep cart + details; a
        // retry reuses clientAttemptId, so the Worker returns the paid
        // order instead of charging again if the first attempt succeeded.
        setConfirm(null);
        setFormError("Payment could not be completed — please check your connection and try again, or call the store.");
        return;
      }
      if (!resOk || !data || !data.ok || data.paymentStatus !== "paid") {
        // Declined/failed: keep cart and details, no confirmation, no
        // my-orders save, no chat confirmation. Customer can retry.
        setConfirm(null);
        setFormError((data && data.error) || "Payment was declined — please check your card and try again.");
        return;
      }
      const number = data.number;
      setConfirm({ number, lines: snapshot, fulfil, total, name, phone, email, address, pending: false });
      setChatBadge(true);
      fetch(`${apiUrl.replace(/\/$/, "")}/api/messages`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ conversationId: conversationIdRef.current, name, phone, email, orderNumber: number, from: "bot", message: "Your order has been confirmed! Order ID: " + number + ". " + fulfil + " · Total " + money(total) + ". Thanks for ordering from Cottage Randwick — we'll have it ready for you soon." }) }).catch(() => {});
      try {
        const mine = JSON.parse(localStorage.getItem("cottage-my-orders") || "[]");
        mine.unshift({ number, lines: cart, fulfil, total, name, phone, email, address, placedAt: new Date().toISOString() });
        localStorage.setItem("cottage-my-orders", JSON.stringify(mine.slice(0, 20)));
        setMyOrders(mine.slice(0, 20));
      } catch (e) {}
      setCart([]);
      clientAttemptRef.current = null;
      /* keep customer details for next time */
      setShowDetails(false);
      setAddrOpen(false);
      setAddrSuggest([]);
    } finally {
      setPaying(false);
    }
  };

  // Table reservation — date, time, guests, contact. Saved to D1 when the
  // Worker is configured; until then confirmed on screen, like orders.
  const RES_TIMES = [
    "10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM", "12:00 PM", "12:30 PM",
    "1:00 PM", "1:30 PM", "2:00 PM", "2:30 PM", "3:00 PM", "3:30 PM",
    "4:00 PM", "4:30 PM", "5:00 PM", "5:30 PM", "6:00 PM", "6:30 PM",
    "7:00 PM", "7:30 PM", "8:00 PM", "8:30 PM", "9:00 PM", "9:30 PM",
  ];
  const placeReservation = async () => {
    const name = resName.trim();
    const phone = resPhone.trim();
    const email = resEmail.trim();
    if (!resDate) {
      setResError("Please choose a date for your table.");
      return;
    }
    if (new Date(resDate + "T00:00:00") < new Date(new Date().toDateString())) {
      setResError("Please choose today or a future date.");
      return;
    }
    if (!name || !phone || !email) {
      setResError("Please enter your name, phone number and email.");
      return;
    }
    if (!email.includes("@") || !email.includes(".")) {
      setResError("Please enter a valid email address.");
      return;
    }
    setResError("");
    let number = `RSV-${1000 + Math.floor(Math.random() * 9000)}`;
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
    if (apiUrl) {
      try {
        const res = await fetch(`${apiUrl.replace(/\/$/, "")}/api/reservations`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            date: resDate,
            time: resTime,
            guests: resGuests,
            name,
            phone,
            email,
            note: resNote.trim(),
          }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.ok) throw new Error((data && data.error) || "Reservation could not be saved.");
        number = data.number || number;
      } catch (e) {
        setResError("Reservation could not be saved — please try again or call the store.");
        return;
      }
    }
    setResConfirm({
      number,
      date: resDate,
      time: resTime,
      guests: resGuests,
      name,
      phone,
      email,
      note: resNote.trim(),
    });
    setResDate("");
    setResName("");
    setResPhone("");
    setResEmail("");
    setResNote("");
  };

  const nav = (id) => {
    setDrawer(false);
    if (id === "chat") {
      setSheet(null);
      setChatBadge(false);
      setChatOpen(true);
      setActiveNav("chat");
      return;
    }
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
    setShowDetails(false);
  };

  const q = query.trim().toLowerCase();
  // Search runs across ALL dishes, not just the selected category —
  // searching "pizza" while Burgers is selected must still find pizzas.
  const visibleMenu = MENU.filter(
    (d) => (q || d.cat === category) && (!q || d.name.toLowerCase().includes(q) || d.desc.toLowerCase().includes(q))
  );
  const popular = POPULAR_IDS.map(dishById).filter(Boolean);
  const favourites = FAVOURITE_IDS.map(dishById).filter(Boolean);
  const fulfilIcons = { "Dine-In": "cloche", Pickup: "bag", Delivery: "truck" };
  const deliveryFeeShown = DELIVERY_ENABLED && fulfil === "Delivery" ? DELIVERY_FEE : 0;

  return (
    <>
      <div className="backdrop" aria-hidden="true" />
      <div className="shell">
        <header className="topbar">
          <button className="icon-btn" aria-label="Open menu" onClick={() => setDrawer(true)} type="button">
            <Icon name="menu" size={19} />
          </button>
          <div className="top-logo" aria-label="Cottage Randwick">
            <span className="logo-text">COTTAGE <b>RANDWICK</b></span>
          </div>
          <button
            className="icon-btn cart-btn"
            type="button"
            aria-label="View cart"
            onClick={() => {
              setConfirm(null);
              setSheet("orders");
              setActiveNav("orders");
            }}
          >
            <Icon name="bag" size={19} />
            {cartCount > 0 ? <span className="cart-count">{cartCount}</span> : null}
          </button>
        </header>

        <main className="scroll" ref={scrollRef}>
          {/* Hero — making videos in the background, muted, looping through pizza / burger / shawarma */}
          <section className="hero">
            <video
              key={HERO_VIDEOS[heroVideo].src}
              className={`hero-video${heroLeaving ? " leaving" : ""}`}
              src={HERO_VIDEOS[heroVideo].src}
              poster="/images/shawarma.jpg"
              autoPlay
              muted
              playsInline
              preload="metadata"
              aria-label={HERO_VIDEOS[heroVideo].label}
              onEnded={heroNext}
            />
            <div className="hero-overlay" aria-hidden="true" />
            <div className="hero-content">
            <p className="welcome">
              Welcome to <b>Cottage Randwick</b>
            </p>
            <h1>
              Delicious Food
              <br />
              <span>{DELIVERY_ENABLED ? "Delivered Fast!" : "Fresh &amp; Fast!"}</span>
            </h1>
            <p>
              Arabic shawarma, smashed burgers &amp; grilled favourites from our kitchen at{" "}
              <b>136 Avoca Street, Randwick</b>.
            </p>
            </div>
          </section>

          {/* Dine-In / Pickup / Delivery */}
          <div className="pills" role="group" aria-label="How would you like your order?">
            {["Dine-In", "Pickup", "Delivery"].map((p) => {
              const unavailable = p === "Delivery" && !DELIVERY_ENABLED;
              return (
              <button
                key={p}
                type="button"
                className={`pill${fulfil === p && !unavailable ? " active" : ""}`}
                onClick={() => { if (!unavailable) setFulfil(p); }}
                disabled={unavailable}
                aria-disabled={unavailable || undefined}
                aria-label={unavailable ? "Delivery unavailable for now" : p}
                title={unavailable ? "Delivery unavailable for now" : undefined}
                style={unavailable ? { opacity: 0.45, cursor: "not-allowed" } : undefined}
              >
                <span className="ic">
                  <Icon name={fulfilIcons[p]} size={17} />
                </span>
                <span style={unavailable ? { display: "flex", flexDirection: "column", lineHeight: 1.15 } : undefined}>
                  {p}
                  {unavailable ? <small style={{ fontSize: 9.5, fontWeight: 600 }}>unavailable</small> : null}
                </span>
              </button>
              );
            })}
          </div>

          {/* Search */}
          <div className="search-row">
            <label className="search">
              <span className="search-ic" aria-hidden="true">
                <Icon name="search" size={17} />
              </span>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search for food or restaurant"
                aria-label="Search for food or restaurant"
              />
              {query ? (
                <button className="clear" type="button" aria-label="Clear search" onClick={() => setQuery("")}>
                  <Icon name="close" size={15} />
                </button>
              ) : (
                <span className="search-ic" aria-hidden="true">
                  <Icon name="sliders" size={17} />
                </span>
              )}
            </label>
            {/* Live suggestions under the search box: small photo, name
                and price for each match. Tapping one opens that dish. */}
            {q ? (
              <div className="search-suggest" role="listbox" aria-label="Search suggestions">
                {visibleMenu.length === 0 ? (
                  <p className="suggest-empty">No dishes match “{query}”.</p>
                ) : (
                  <>
                    {visibleMenu.slice(0, 6).map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        className="suggest-item"
                        onClick={() => {
                          setQuery("");
                          openDetail(d);
                        }}
                      >
                        <span className="suggest-thumb" aria-hidden="true">
                          <DishThumb dish={d} />
                        </span>
                        <span className="suggest-name">{d.name}</span>
                        <span className="suggest-price">{money(d.price)}</span>
                      </button>
                    ))}
                    <button
                      type="button"
                      className="suggest-all"
                      onClick={() => scrollTo(menuRef)}
                    >
                      See all {visibleMenu.length} result{visibleMenu.length === 1 ? "" : "s"} for “{query}” →
                    </button>
                  </>
                )}
              </div>
            ) : null}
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
                <span className="thumb">
                  {c.image ? (
                    <img src={c.image} alt={c.label} loading="lazy" />
                  ) : (
                    <Icon name={c.icon} size={24} />
                  )}
                </span>
                <span>{c.label}</span>
              </button>
            ))}
          </div>

          {/* Combo Deals slider — all combo deals, auto-slide */}
          <section className="section" aria-label="Combo Deals">
            <div className="deals" ref={dealsRef}>
              {COMBO_DEALS.map((deal) => (
                <div className="deal" key={deal.id}>
                  <div className="deal-text">
                    <div className="kicker">
                      <Icon name="flame" size={14} /> {deal.tag}
                    </div>
                    <h3>
                      {deal.name.split(" ").slice(0, 2).join(" ")}
                      <br />
                      <span>{deal.name.split(" ").slice(2).join(" ")}</span>
                    </h3>
                    <p className="deal-price">{money(deal.price)}</p>
                    <button
                      type="button"
                      className="btn-order"
                      onClick={() => {
                        addLine({ ...deal, sizes: [{ id: "combo", label: "Combo", price: deal.price }] }, "combo", [], 1, deal.price, false);
                        setConfirm(null);
                        setSheet("orders");
                        setActiveNav("orders");
                      }}
                    >
                      <span>Order Now</span>
                      <span aria-hidden="true">→</span>
                    </button>
                  </div>
                  <div className="deal-img" aria-hidden="true">
                    <img src={deal.image} alt={deal.name} />
                  </div>
                  <div className="off-badge combo" aria-label="Combo deal">
                    <b>COMBO</b>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Popular Picks */}
          <section className="section">
            <div className="section-head">
              <h2>Popular Picks</h2>
              <button type="button" className="link" onClick={() => scrollTo(menuRef)}>
                <span>See All</span>
                <span aria-hidden="true">→</span>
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
              {q ? "Search results" : CATEGORIES.find((c) => c.id === category)?.label}
              {q ? ` · results for “${query}”` : ""}
            </p>
            {visibleMenu.length === 0 ? (
              <p className="empty">
                {q
                  ? `No dishes match “${query}”. Try another word or clear the search.`
                  : "No dishes in this category yet."}
              </p>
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
            <p className="section-sub">The dishes Randwick comes back for — {DELIVERY_ENABLED ? "dine-in, pickup or delivery" : "dine-in or pickup"}.</p>
            <div className="grid">
              {favourites.map((d) => (
                <DishCard key={d.id} dish={d} onOpen={openDetail} onQuickAdd={quickAdd} />
              ))}
            </div>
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
                <span className="ic">
                  <Icon name="phone" size={17} />
                </span>
                <div>
                  <b>{STORE.phone}</b>
                  <span>Call us to order or ask anything</span>
                </div>
              </div>
              <div className="contact-row">
                <span className="ic">
                  <Icon name="mail" size={17} />
                </span>
                <div>
                  <b>{STORE.email}</b>
                  <span>Orders &amp; catering enquiries</span>
                </div>
              </div>
              <div className="btn-row">
                <a className="btn-primary" href={STORE.phoneHref}>
                  <span>Call Now</span>
                </a>
                <button type="button" className="btn-dark" onClick={() => nav("reserve")}>
                  <span>Reserve a Table</span>
                </button>
                <a className="btn-dark" href={STORE.directions} target="_blank" rel="noreferrer">
                  <span>Get Directions</span>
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
            Open {STORE.hoursLine} · Dine-in · Pickup{DELIVERY_ENABLED ? " · Delivery" : ""}
          <br /><a href="/resources" style={{ fontSize: 12, color: "#f97316", textDecoration: "none" }}>Resources</a></footer>
        </main>

        {/* Bottom nav — screenshot style, unique SVG icons */}
        <nav className="bottom-nav" aria-label="Main navigation">
          <button type="button" className={activeNav === "home" ? "active" : ""} onClick={() => nav("home")}>
            <span className="ic">
              <Icon name="home" size={20} />
            </span>
            <span>Home</span>
          </button>
          <button type="button" className={activeNav === "menu" ? "active" : ""} onClick={() => nav("menu")}>
            <span className="ic">
              <Icon name="menu" size={20} />
            </span>
            <span>Menu</span>
          </button>
          <button type="button" className={activeNav === "orders" ? "active" : ""} onClick={() => nav("orders")}>
            <span className="ic">
              <Icon name="bag" size={20} />
            </span>
            <span>Orders</span>
            {cartCount > 0 ? <span className="count">{cartCount}</span> : null}
          </button>
          <button
            type="button"
            className={activeNav === "chat" ? "active" : ""}
            onClick={() => nav("chat")}
          >
            <span className="ic">
              <Icon name="chat" size={20} />
            </span>
            <span>Chat</span>
            {chatBadge ? <span className="count">1</span> : null}
          </button>
        </nav>

        {/* AI chatbot — full-page chat view, takes over the whole page.
            Lazy-loaded: the component (and its code) only loads when Chat
            is first opened. The X button in the corner closes it. */}
        {chatOpen ? (
          <ChatPanel
            onClose={() => {
              setChatOpen(false);
              setActiveNav("home");
            }}
            lastOrder={confirm} conversationId={conversationIdRef.current}
            onOpenDish={(d) => {
              setChatOpen(false);
              setActiveNav("home");
              openDetail(d);
            }}
          />
        ) : null}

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
                <button type="button" onClick={() => nav("reserve")}>Reserve a Table</button>
                <button type="button" onClick={() => nav("chat")}>Chat</button>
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

        {/* Detail screen */}
        {detail ? (
          <>
            <div className="sheet-backdrop" onClick={() => setDetail(null)} />
            <div className="sheet" role="dialog" aria-label={`${detail.name} details`}>
              <div className="sheet-hero">
                <DishThumb dish={detail} className="hero-img" />
                <div className="sheet-top">
                  <button className="icon-btn" type="button" aria-label="Back" onClick={() => setDetail(null)}>
                    <Icon name="back" size={19} />
                  </button>
                  <button
                    className="chat-with-us-btn"
                    type="button"
                    aria-label="Chat with us"
                    onClick={() => {
                      setDetail(null);
                      setChatOpen(true);
                      setActiveNav("chat");
                    }}
                  >
                    <Icon name="chat" size={18} />
                    <span>Chat with us</span>
                  </button>
                </div>
              </div>
              <div className="sheet-body">
                <h2>{detail.name}</h2>
                <p className="desc">{detail.desc}</p>
                <p className="desc">
                  <b style={{ color: "#fff" }}>{money(detailUnit)}</b> · {fulfil}
                  {detail.sizes && detail.sizes.length > 1 ? ` · from ${money(detail.price)}` : ""}
                </p>

                <h4>Size</h4>
                <div className="size-pills">
                  {(detail.sizes || []).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className={size === s.id ? "active" : ""}
                      onClick={() => setSize(s.id)}
                    >
                      <span>
                        {s.label} · {money(s.price)}
                      </span>
                    </button>
                  ))}
                </div>
                {/* The description changes with the size — tapping Double
                    shows exactly what is extra in Double. Also shown for
                    single-size dishes that offer Make it a Combo, so the
                    whole menu has a live Includes line. */}
                {(detail.sizes || []).length > 1 || detail.combo ? (
                  <p className="desc">
                    <b style={{ color: "#fff" }}>Includes: </b>
                    {sizeDetail(detail, size)}
                    {combo && detail.combo ? " Plus Combo: regular chips + 375ml can or water." : ""}
                  </p>
                ) : null}

                {detail.combo ? (
                  <>
                    <h4>Combo</h4>
                    <div className="toggle-row">
                      <div>
                        Make it a Combo <span>+{money(COMBO_PRICE)}</span>
                        <br />
                        <span style={{ fontSize: 12 }}>{COMBO_NOTE.replace("Make it a Combo +$7 — ", "")}</span>
                      </div>
                      <button
                        type="button"
                        className={`toggle${combo ? " on" : ""}`}
                        aria-label="Make it a Combo"
                        aria-pressed={combo}
                        onClick={() => setCombo((v) => !v)}
                      />
                    </div>
                  </>
                ) : null}

                {["shawarma", "rolls", "plates"].includes(detail.cat) ? (
                  <p className="desc">Choice of sauce: Garlic, Mint, BBQ, Chilli.</p>
                ) : null}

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
                      <span>−</span>
                    </button>
                    <b>{qty}</b>
                    <button type="button" aria-label="Increase quantity" onClick={() => setQty((v) => v + 1)}>
                      <span>+</span>
                    </button>
                  </div>
                  <button type="button" className="btn-primary" onClick={handleDetailAdd}>
                    <span>Add to Cart · {money(detailUnit * qty)}</span>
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
                  <div className="tick">{confirm.pending ? "…" : "✓"}</div>
                  <h2>{confirm.pending ? "Processing payment…" : "Your order has been confirmed."}</h2>
                  <p>
                    {confirm.pending ? (
                      <>Processing your payment securely through Square. Please do not close this page.</>
                    ) : (
                      <>Order number <b style={{ color: "#fff" }}>{confirm.number}</b> · {confirm.fulfil}</>
                    )}
                    <br />
                    {confirm.name} · {confirm.phone}
                    <br />
                    {confirm.email}
                    {confirm.fulfil === "Delivery" && confirm.address ? (
                      <>
                        <br />
                        {confirm.address}
                      </>
                    ) : null}
                    {confirm.pending ? null : (
                      <>
                        <br />
                        A confirmation email will be sent to {confirm.email}.
                        <br />
                        Please call the store on {STORE.phone} to confirm your order.
                      </>
                    )}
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
                  <button type="button" className="btn-primary" onClick={closeSheet} disabled={confirm.pending}>
                    <span>{confirm.pending ? "Processing payment…" : "Back to Home"}</span>
                  </button>
                </div>
              ) : (
                <>
                  <div className="sheet-head">
                    <h2>Your Order</h2>
                    <button className="icon-btn" type="button" aria-label="Close" onClick={closeSheet}>
                      <Icon name="close" size={17} />
                    </button>
                  </div>
                  <div className="fulfil">
                    {["Dine-In", "Pickup", "Delivery"].map((f) => {
                      const unavailable = f === "Delivery" && !DELIVERY_ENABLED;
                      return (
                      <button
                        key={f}
                        type="button"
                        className={fulfil === f && !unavailable ? "active" : ""}
                        onClick={() => { if (!unavailable) setFulfil(f); }}
                        disabled={unavailable}
                        aria-disabled={unavailable || undefined}
                        aria-label={unavailable ? "Delivery unavailable for now" : f}
                        title={unavailable ? "Delivery unavailable for now" : undefined}
                        style={unavailable ? { opacity: 0.45, cursor: "not-allowed" } : undefined}
                      >
                        <span style={unavailable ? { display: "flex", flexDirection: "column", lineHeight: 1.15 } : undefined}>
                          {f}
                          {unavailable ? <small style={{ fontSize: 9.5, fontWeight: 600 }}>unavailable</small> : null}
                        </span>
                      </button>
                      );
                    })}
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
                            <DishThumb dish={l.dish} />
                          </div>
                          <div className="info">
                            <b>{l.label}</b>
                            <span>{money(l.unit)} each</span>
                            <div className="mini-stepper">
                              <button type="button" aria-label="Decrease" onClick={() => changeQty(l.key, -1)}>
                                <span>−</span>
                              </button>
                              <b>{l.qty}</b>
                              <button type="button" aria-label="Increase" onClick={() => changeQty(l.key, 1)}>
                                <span>+</span>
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
                      {/* Step 1: Go to Checkout. Step 2: Checkout — your
                          details and card payment. Step 3: Checkout — Pay &
                          Confirm Order (confirmed only after payment). */}
                      {showDetails ? (
                        <div className="cust-form">
                          <h3>Checkout</h3>
                          <p style={{ margin: 0, fontSize: 13, opacity: 0.75 }}>Your details and card payment — your order is confirmed only after payment succeeds.</p>
                          <input
                            type="text"
                            value={custName}
                            onChange={(e) => setCustName(e.target.value)}
                            placeholder="Your name"
                            aria-label="Your name"
                            autoComplete="name"
                          />
                          <input
                            type="tel"
                            value={custPhone}
                            onChange={(e) => setCustPhone(e.target.value)}
                            placeholder="Phone number"
                            aria-label="Phone number"
                            autoComplete="tel"
                          />
                          <input
                            type="email"
                            value={custEmail}
                            onChange={(e) => setCustEmail(e.target.value)}
                            placeholder="Email address"
                            aria-label="Email address"
                            autoComplete="email"
                          />
                          {DELIVERY_ENABLED && fulfil === "Delivery" ? (
                            <div className="addr-wrap">
                              <input
                                type="text"
                                value={custAddress}
                                onChange={(e) => {
                                  setCustAddress(e.target.value);
                                  fetchAddrSuggestions(e.target.value);
                                }}
                                onFocus={() => {
                                  if (custAddress.trim().length >= 3) fetchAddrSuggestions(custAddress);
                                }}
                                placeholder="Delivery address — start typing, pick a suggestion"
                                aria-label="Delivery address"
                                autoComplete="off"
                              />
                              {addrOpen && (addrSearching || addrSuggest.length > 0) ? (
                                <div className="addr-suggest" role="listbox" aria-label="Address suggestions">
                                  {addrSearching && addrSuggest.length === 0 ? (
                                    <p className="suggest-empty">Searching…</p>
                                  ) : (
                                    addrSuggest.map((s) => (
                                      <button
                                        key={s.display}
                                        type="button"
                                        className="addr-item"
                                        onPointerDown={(e) => {
                                          e.preventDefault();
                                          pickAddress(s);
                                        }}
                                      >
                                        <b>{s.short}</b>
                                        <small>{s.display}</small>
                                      </button>
                                    ))
                                  )}
                                </div>
                              ) : null}
                            </div>
                          ) : null}
                          {formError ? <p className="form-error">{formError}</p> : null}
                          <SquareCardField ref={cardRef} />
                        </div>
                      ) : null}
                      <div className="totals">
                        <div>
                          <span>Subtotal</span>
                          <span>{money(cartTotal)}</span>
                        </div>
                        {DELIVERY_ENABLED ? (
                        <div>
                          <span>Delivery</span>
                          <span>{fulfil === "Delivery" ? money(DELIVERY_FEE) : "—"}</span>
                        </div>
                        ) : null}
                        <div className="total">
                          <span>Total</span>
                          <span>{money(cartTotal + deliveryFeeShown)}</span>
                        </div>
                      </div>
                      {!orderingOpen ? (
                        <p className="form-error">{ORDERING_CLOSED_MSG} Please call the store on {STORE.phone}.</p>
                      ) : null}
                      <div className="place-wrap">
                        {showDetails ? (
                          <button type="button" className="btn-primary" onClick={placeOrder} disabled={paying || !orderingOpen}>
                            <span>{paying ? "Processing payment…" : `Checkout — Pay & Confirm Order · ${money(cartTotal + deliveryFeeShown)}`}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn-primary" disabled={!orderingOpen} style={orderingOpen ? undefined : { opacity: 0.5, cursor: "not-allowed" }}
                            onClick={() => {
                              setFormError("");
                              setShowDetails(true);
                            }}
                          >
                            <span>Go to Checkout · {money(cartTotal + deliveryFeeShown)}</span>
                          </button>
                        )}
                      </div>
                    </>
                  ) : null}
                  {myOrders.length > 0 && cart.length === 0 && !showDetails ? (
                    <div style={{ marginTop: 22 }}>
                      <h3 style={{ margin: "0 0 10px", fontSize: 16 }}>Your orders</h3>
                      {myOrders.map((o) => (
                        <div key={o.number} style={{ background: "var(--card)", border: "1px solid var(--line)", borderRadius: 16, padding: "12px 16px", marginBottom: 10, fontSize: 14, lineHeight: 1.7 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                            <b>{o.number}</b>
                            <span>{o.placedAt ? new Date(o.placedAt).toLocaleDateString() : ""} · {o.fulfil || ""} · Confirmed</span>
                          </div>
                          {(o.lines || []).map((l) => (
                            <div key={l.key || l.label}>{l.qty} × {l.label} — {money((l.unit || 0) * (l.qty || 1))}</div>
                          ))}
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 6 }}>
                            <b>Total: {money(o.total)}</b>
                            <button type="button" className="btn-order" onClick={() => repeatOrder(o)}>Repeat order</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </>
              )}
            </div>
          </>
        ) : null}

        {/* Reserve a table sheet */}
        {sheet === "reserve" ? (
          <>
            <div className="sheet-backdrop" onClick={closeSheet} />
            <div className="sheet" role="dialog" aria-label="Reserve a table">
              {resConfirm ? (
                <div className="confirm">
                  <div className="tick">✓</div>
                  <h2>Thank you, your table is reserved.</h2>
                  <p>
                    Reservation <b style={{ color: "#fff" }}>{resConfirm.number}</b>
                    <br />
                    {resConfirm.date} · {resConfirm.time} · {resConfirm.guests}{" "}
                    {resConfirm.guests === 1 ? "guest" : "guests"}
                    <br />
                    {resConfirm.name} · {resConfirm.phone}
                    <br />
                    {resConfirm.email}
                    {resConfirm.note ? (
                      <>
                        <br />
                        Note: {resConfirm.note}
                      </>
                    ) : null}
                    <br />
                    Table reservation fee: {money(RESERVATION_FEE)} — payable by card once
                    card payments go live. No charge has been taken yet.
                    <br />
                    A confirmation email will be sent to {resConfirm.email}.
                    <br />
                    Please call the store on {STORE.phone} if you need to change anything.
                  </p>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => {
                      setResConfirm(null);
                      closeSheet();
                    }}
                  >
                    <span>Back to Home</span>
                  </button>
                </div>
              ) : (
                <>
                  <div className="sheet-head">
                    <h2>Reserve a Table</h2>
                    <button className="icon-btn" type="button" aria-label="Close" onClick={closeSheet}>
                      <Icon name="close" size={17} />
                    </button>
                  </div>
                  <p className="empty" style={{ margin: "0 0 12px" }}>
                    136 Avoca Street, Randwick · Open {STORE.hoursLine}
                  </p>
                  <div className="cust-form">
                    <div className="form-row2">
                      <label>
                        <span>Date</span>
                        <input
                          type="date"
                          value={resDate}
                          min={new Date().toISOString().slice(0, 10)}
                          onChange={(e) => setResDate(e.target.value)}
                        />
                      </label>
                      <label>
                        <span>Time</span>
                        <select value={resTime} onChange={(e) => setResTime(e.target.value)}>
                          {RES_TIMES.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <label>
                      <span>Guests</span>
                      <select value={resGuests} onChange={(e) => setResGuests(Number(e.target.value))}>
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((g) => (
                          <option key={g} value={g}>
                            {g} {g === 1 ? "guest" : "guests"}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      <span>Your name</span>
                      <input
                        type="text"
                        value={resName}
                        placeholder="Full name"
                        autoComplete="name"
                        onChange={(e) => setResName(e.target.value)}
                      />
                    </label>
                    <label>
                      <span>Phone number</span>
                      <input
                        type="tel"
                        value={resPhone}
                        placeholder="04xx xxx xxx"
                        autoComplete="tel"
                        onChange={(e) => setResPhone(e.target.value)}
                      />
                    </label>
                    <label>
                      <span>Email</span>
                      <input
                        type="email"
                        value={resEmail}
                        placeholder="you@example.com"
                        autoComplete="email"
                        onChange={(e) => setResEmail(e.target.value)}
                      />
                    </label>
                    <label>
                      <span>Note (optional)</span>
                      <input
                        type="text"
                        value={resNote}
                        placeholder="Birthday, window seat, high chair…"
                        onChange={(e) => setResNote(e.target.value)}
                      />
                    </label>
                    {resError ? <p className="form-error">{resError}</p> : null}
                    <p className="empty" style={{ margin: "0" }}>
                      Table reservation fee: <b style={{ color: "#fff" }}>{money(RESERVATION_FEE)}</b> — payable
                      by card once card payments go live. No charge is taken yet.
                    </p>
                    <button type="button" className="btn-primary" onClick={placeReservation}>
                      <span>Confirm Reservation</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </>
        ) : null}

      </div>
    </>
  );
}
