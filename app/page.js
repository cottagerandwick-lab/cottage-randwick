"use client";

import { useCallback, useRef, useState } from "react";
import { DEAL_PRICE, drinkAsDish, money } from "../lib/menu";
import { TopBar, Drawer, BottomNav, Toast } from "../components/Chrome";
import {
  Hero,
  ServicePills,
  SearchBar,
  CategoryChips,
  DealCard,
  PopularPicks,
  MenuSection,
  Story,
  Reviews,
  Visit,
  Footer,
} from "../components/Sections";
import { DetailSheet, OrdersSheet, FavoritesSheet } from "../components/Sheets";

const DEAL_DISH = {
  id: "deal-double-decker",
  name: "Double Decker Combo · Today’s Deal (−25%)",
  price: DEAL_PRICE,
  rating: 4.8,
  reviews: 265,
  badge: null,
  cat: "burgers",
  img: "double-decker.jpg",
  desc: "Double Decker Burger Combo — today’s deal.",
};

export default function Home() {
  const [category, setCategory] = useState("burgers");
  const [query, setQuery] = useState("");
  const [detail, setDetail] = useState(null);
  const [sheet, setSheet] = useState(null); // "orders" | "favorites" | null
  const [drawer, setDrawer] = useState(false);
  const [cart, setCart] = useState([]);
  const [favs, setFavs] = useState([]);
  const [fulfil, setFulfil] = useState("Pickup");
  const [confirm, setConfirm] = useState(null);
  const [toast, setToast] = useState("");
  const [activeNav, setActiveNav] = useState("home");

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

  const scrollTo = (ref) => {
    ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const addLine = useCallback((dish, size, extras, qty, unit) => {
    const key = `${dish.id}|${size}|${extras.join("+")}`;
    const label = `${dish.name} · ${size}${extras.length ? ` · ${extras.join(", ")}` : ""}`;
    setCart((prev) => {
      const i = prev.findIndex((l) => l.key === key);
      if (i >= 0) {
        const next = [...prev];
        next[i] = { ...next[i], qty: next[i].qty + qty };
        return next;
      }
      return [...prev, { key, dish, label, size, extras, qty, unit }];
    });
  }, []);

  const quickAdd = useCallback(
    (dish) => {
      const d = dish.isDrink ? drinkAsDish(dish) : dish;
      addLine(d, "Regular", [], 1, d.price);
      showToast(`Added to order · ${d.name}`);
    },
    [addLine, showToast]
  );

  const handleDetailAdd = useCallback(
    ({ dish, size, extras, qty, unit }) => {
      addLine(dish, size, extras, qty, unit);
      setDetail(null);
      setConfirm(null);
      setSheet("orders");
      setActiveNav("orders");
    },
    [addLine]
  );

  const toggleFav = useCallback(
    (dish) => {
      setFavs((prev) => {
        const has = prev.some((f) => f.id === dish.id);
        showToast(has ? "Removed from favorites" : "Saved to favorites");
        return has ? prev.filter((f) => f.id !== dish.id) : [...prev, dish];
      });
    },
    [showToast]
  );

  const changeQty = useCallback((key, delta) => {
    setCart((prev) =>
      prev
        .map((l) => (l.key === key ? { ...l, qty: l.qty + delta } : l))
        .filter((l) => l.qty > 0)
    );
  }, []);

  const placeOrder = useCallback(
    (total) => {
      const number = `CR-${1000 + Math.floor(Math.random() * 9000)}`;
      setConfirm({ number, lines: cart, fulfil, total });
      setCart([]);
    },
    [cart, fulfil]
  );

  const openSheet = (id) => {
    setConfirm(null);
    setSheet(id);
    setActiveNav(id);
  };

  const closeSheet = () => {
    setSheet(null);
    setActiveNav("home");
  };

  const nav = (id) => {
    setDrawer(false);
    if (id === "home") {
      closeSheet();
      scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    } else if (id === "menu") {
      closeSheet();
      setActiveNav("menu");
      scrollTo(menuRef);
    } else if (id === "visit") {
      closeSheet();
      setActiveNav("home");
      scrollTo(visitRef);
    } else {
      openSheet(id);
    }
  };

  const selectCategory = (id) => {
    setCategory(id);
    setQuery("");
    scrollTo(menuRef);
  };

  return (
    <>
      <div className="backdrop" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/hero-shawarma.jpg" alt="" onError={(e) => (e.currentTarget.style.display = "none")} />
      </div>

      <div className="shell">
        <TopBar onMenu={() => setDrawer(true)} />

        <main className="scroll" ref={scrollRef}>
          <Hero />
          <ServicePills />
          <SearchBar q={query} onChange={setQuery} onJump={() => scrollTo(menuRef)} />
          <CategoryChips active={category} onSelect={selectCategory} />
          <DealCard
            onOrder={() => {
              addLine(DEAL_DISH, "Regular", [], 1, DEAL_PRICE);
              setConfirm(null);
              setSheet("orders");
              setActiveNav("orders");
            }}
          />
          <PopularPicks
            onOpen={setDetail}
            onQuickAdd={quickAdd}
            onSeeAll={() => scrollTo(menuRef)}
          />
          <MenuSection
            category={category}
            query={query}
            onOpen={setDetail}
            onQuickAdd={quickAdd}
            menuRef={menuRef}
          />
          <Story />
          <Reviews />
          <Visit visitRef={visitRef} />
          <Footer />
        </main>

        <BottomNav active={activeNav} cartCount={cartCount} onNav={nav} />
        <Drawer open={drawer} onClose={() => setDrawer(false)} onNav={nav} />
        <Toast text={toast} />

        {detail && (
          <DetailSheet
            dish={detail}
            isFav={favs.some((f) => f.id === detail.id)}
            onToggleFav={toggleFav}
            onClose={() => setDetail(null)}
            onAdd={handleDetailAdd}
          />
        )}

        {sheet === "orders" && (
          <OrdersSheet
            lines={cart}
            fulfil={fulfil}
            onFulfil={setFulfil}
            onChangeQty={changeQty}
            onClose={closeSheet}
            onPlace={placeOrder}
            confirm={confirm}
          />
        )}

        {sheet === "favorites" && (
          <FavoritesSheet
            favs={favs}
            onOpen={(d) => {
              setSheet(null);
              setDetail(d);
            }}
            onQuickAdd={quickAdd}
            onClose={closeSheet}
          />
        )}
      </div>
    </>
  );
}
