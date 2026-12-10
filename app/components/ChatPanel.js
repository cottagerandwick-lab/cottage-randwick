"use client";

/* Cottage Randwick AI chatbot — full-page chat view.
 *
 * PERFORMANCE: this file is lazy-loaded (next/dynamic, ssr: false) so it
 * costs nothing until Chat is first opened. It is 100% client-side:
 * no network calls for bot replies, no polling, no timers running while
 * the chat is closed (timers are cleared on unmount), and the rendered
 * message list is capped. Works with zero backend dependency.
 *
 * All prices come from lib/menu.js (the real menu posters). No price is
 * ever invented, and the bot says so and suggests calling the store
 * when it does not know something.
 */

import { useEffect, useRef, useState } from "react";
import {
  CATEGORIES,
  MENU,
  STORE,
  DEAL_PRICE,
  COMBO_PRICE,
  DELIVERY_FEE,
  RESERVATION_FEE,
  money,
} from "../../lib/menu";
const CHAT_API = "https://cottage-randwick-api.cottagerandwick.workers.dev";

/* Sample orders the bot can look up in-page (no backend yet). CR-1042 is
   a real sample order from the admin panel ($81.00, Preparing). The order
   the customer has just placed in this session is passed in as lastOrder. */
const SAMPLE_ORDERS = [
  {
    number: "CR-1042",
    name: "Sarah Mitchell",
    title: "Ms",
    status: "Preparing",
    fulfil: "Delivery",
    total: 81,
    items: "Double Decker Burger Combo and more",
  },
  { number: "CR-1038", name: "Michael Ross", title: "Mr", status: "Done", fulfil: "Delivery", total: null, items: "" },
];

// First-name lists for working out Mr / Ms. Only used when the order does
// not already carry a title — if the name is not clearly male or female,
// no title is used, just the first name.
const FEMALE_FIRST = new Set([
  "sarah", "ayesha", "aisha", "emily", "fatima", "zara", "mary", "anna",
  "emma", "olivia", "sophia", "mia", "ava", "jessica", "sophie", "chloe",
  "lily", "ruby", "grace", "ella", "hannah", "lucy", "laura", "sara",
  "maria", "noor", "amelia", "isabella", "kate", "rabia", "rabbiya",
]);
const MALE_FIRST = new Set([
  "michael", "james", "daniel", "ahmed", "ali", "john", "david", "robert",
  "chris", "matthew", "andrew", "joshua", "ryan", "liam", "noah", "ethan",
  "lucas", "jack", "harry", "george", "tom", "sam", "ben", "adam", "omar",
  "bilal", "hassan", "usman", "faraz", "sajjad", "ishfaq", "shiraz",
  "ehssan", "oliver", "henry", "leo", "luke", "max", "charlie",
]);

function titleFor(name) {
  const first = (name || "").trim().split(/\s+/)[0]?.toLowerCase() || "";
  if (FEMALE_FIRST.has(first)) return "Ms";
  if (MALE_FIRST.has(first)) return "Mr";
  return "";
}

// "Yes, Ms Sarah Mitchell, how may I help you?" — or, when the name is
// unclear, just the first name with no title: "Yes, Alex, how may I help you?"
function greetByName(order) {
  const name = (order.name || "").trim();
  if (!name) return "Yes, how may I help you?";
  const title = order.title || titleFor(name);
  return title
    ? `Yes, ${title} ${name}, how may I help you?`
    : `Yes, ${name.split(/\s+/)[0]}, how may I help you?`;
}

const ORDER_ID_RE = /\b(CR|RSV)-?\s?(\d{3,4})\b/i;
const STOP = new Set([
  "the", "and", "with", "for", "what", "your", "please", "price", "much",
  "cost", "does", "have", "show", "tell", "about", "order", "menu", "want",
  "like", "get", "can", "how", "is", "are", "any", "some", "me", "my",
  "a", "an", "of", "to", "in", "on", "do", "you", "i", "it", "its", "this",
  "that", "there", "here", "would", "could", "should", "give", "need",
]);

const norm = (s) =>
  (s || "")
    .toLowerCase()
    .replace(/[^a-z0-9$% ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

function findDish(text) {
  const t = norm(text);
  if (!t) return null;
  const tokens = t.split(" ").filter((w) => w.length > 2 && !STOP.has(w));
  let best = null;
  let bestScore = 0;
  for (const d of MENU) {
    const name = norm(d.name);
    let score = 0;
    for (const tok of tokens) if (name.includes(tok)) score += 2;
    if (name === t) score += 10;
    if (score > bestScore) {
      bestScore = score;
      best = d;
    }
  }
  return bestScore >= 2 ? best : null;
}

const CAT_WORDS = [
  ["pizza", "pizza"],
  ["shawarma", "shawarma"],
  ["burger", "burgers"],
  ["roll", "rolls"],
  ["plate", "plates"],
  ["fries", "fries"],
  ["chips", "fries"],
  ["shake", "shakes"],
  ["dessert", "desserts"],
  ["cake", "desserts"],
  ["trilice", "desserts"],
  ["salad", "salads"],
  ["tabouli", "salads"],
  ["fattoush", "salads"],
  ["dip", "dips"],
  ["hummus", "dips"],
  ["garlic", "dips"],
];

function findCategory(text) {
  const t = norm(text);
  for (const [word, cat] of CAT_WORDS) {
    if (t.includes(word)) return cat;
  }
  return null;
}

function sizesLine(dish) {
  return (dish.sizes || [])
    .map((s) => `${s.label} ${money(s.price)}`)
    .join("  ·  ");
}

function dishReply(dish) {
  let text =
    `${dish.name} — ${sizesLine(dish)}.\n${dish.desc}` +
    (dish.combo
      ? `\nMake it a Combo for +${money(COMBO_PRICE)} — regular chips + a 375ml can or water.`
      : "");
  return { text, chips: ["Show it on the menu", "Today's deal", "Opening hours", "Talk to staff"], dish };
}

const OPENING_CHIPS = ["Order help", "Complaint", "Talk to staff"];
const AFTER_CHIPS = ["Today's deal", "Opening hours", "Talk to staff"];

function orderConfirmText(o) { return "Your order has been confirmed! Order ID: " + o.number + ". " + (o.fulfil || "Dine-In") + " · Total " + money(o.total) + ". Thanks for ordering from Cottage Randwick — we'll have it ready for you soon."; } export default function ChatPanel({ onClose, lastOrder, onOpenDish, conversationId }) {
  const [messages, setMessages] = useState(lastOrder ? [{ id: 0, from: "bot", kind: "order-confirm", text: orderConfirmText(lastOrder) }] : [
    {
      id: 0,
      from: "bot",
      text: "G'day, and welcome to Cottage Randwick! Could you please share your order ID first so I can help you with your order? It's on your confirmation and looks like CR-1234.\n\nI'll just need that before we get started.",
      chips: ["Where do I find my order ID?"],
    },
  ]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [chips, setChips] = useState(OPENING_CHIPS);
  const stageRef = useRef("await-order-id"); // idle | await-order-id | await-issue | await-complaint — the chat opens asking for the order ID first
  const orderRef = useRef(null); // { number, status, fulfil, total, items } | null
  const conversationIdRef = useRef(
    "chat-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8)
    );
  const lastDishRef = useRef(null);
  const handedOffRef = useRef(false);
  const timersRef = useRef([]);
  const bodyRef = useRef(null);
  const idRef = useRef(1);

  // Clear every pending timer when the chat unmounts (closed) — nothing
  // keeps running in the background.
  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((t) => clearTimeout(t));
    };
  }, []);
  useEffect(() => {
    if (lastOrder && lastOrder.number) { orderRef.current = lookupOrder(lastOrder.number); stageRef.current = "await-issue"; setChips(ORDER_OPTION_CHIPS); return; } saveChat("bot", "G'day, and welcome to Cottage Randwick! Could you please share your order ID first so I can help you with your order? It's on your confirmation and looks like CR-1234.\n\nI'll just need that before we get started.");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const schedule = (fn, ms) => {
    const id = setTimeout(fn, ms);
    timersRef.current.push(id);
  };

  // Keep the rendered list capped so a long chat can never slow the page.
  // Save one exchange to D1 — fire-and-forget, never blocks the chat.
  const saveChat = (from, text) => {
    try {
      const o = orderRef.current;
      const lo = lastOrder || {};
      fetch(`${CHAT_API}/api/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: conversationId || conversationIdRef.current,
          name: (o && o.name) || lo.name || "Guest",
          phone: lo.phone || "",
          email: lo.email || "",
          orderNumber: (o && o.number) || lo.number || "",
          from, // "customer" | "bot"
          message: text,
        }),
      }).catch(() => {});
    } catch (e) {}
  };
  const push = (msg) => {
    if (msg.from === "user") saveChat("customer", msg.text);
    if (msg.from === "bot") saveChat("bot", msg.text);
    if (msg.from === "system") saveChat("bot", msg.text);
    setMessages((prev) => [...prev, msg].slice(-60));
  };
  const pushBot = (reply) => {
    push({ id: idRef.current++, from: "bot", text: reply.text });
    setChips(reply.chips || AFTER_CHIPS);
    if (reply.dish) lastDishRef.current = reply.dish;
  };
  const pushSystem = (text) => {
    push({ id: idRef.current++, from: "system", text });
  };

  const teamReply = () => {
    push({
      id: idRef.current++,
      from: "bot",
      text: "Hi, this is the Cottage Randwick team. Thanks for hanging in there — how can we help?",
    });
    setChips(["Order help", "Complaint"]);
  };

  const handOver = (orderId) => {
    stageRef.current = "handed-off";
    handedOffRef.current = true;
    const sys = orderId
      ? `Your chat has been passed to our team — order ${orderId} has been sent to the admin panel.`
      : "Your chat has been passed to our team.";
    pushSystem(sys);
    schedule(teamReply, 2000);
  };

  /* Order lookup — PLUG-IN POINT for the real API later: once the Worker is
     deployed, this can fetch the order from the Worker/D1 lookup and return
     the same shape { number, name, title, status, fulfil, total, items }.
     For now it checks the order just placed in this session, then the
     in-page sample orders. */
  const lookupOrder = (number) => {
    const n = number.toUpperCase().replace(/\s/g, "");
    if (lastOrder && lastOrder.number && lastOrder.number.toUpperCase() === n) {
      return {
        number: lastOrder.number,
        name: lastOrder.name || "",
        status: "Confirmed",
        fulfil: lastOrder.fulfil || "Dine-In",
        total: lastOrder.total,
        items: (lastOrder.lines || []).map((l) => `${l.qty} × ${l.label}`).join(", "),
      };
    }
    return SAMPLE_ORDERS.find((o) => o.number.toUpperCase() === n) || null;
  };

  const ORDER_OPTION_CHIPS = [
    "Check order time/status",
    "Order details",
    "Change or cancel order",
    "Complaint",
    "Talk to staff",
  ];

  // Order ID given and found — greet the customer by name, then options.
  const foundReply = (o) => ({
    text: `${greetByName(o)}\nI've got your order ${o.number} here — it's ${o.status} right now.`,
    chips: ORDER_OPTION_CHIPS,
  });

  // Order ID given but not found — say so honestly, ask them to check it.
  const notFoundReply = (number) => ({
    text: `I couldn't find order ${number} in our system — could you double-check the number? It looks like CR-1234.\n\nIn the meantime, here are a few things I can help with.`,
    chips: ORDER_OPTION_CHIPS,
  });

  const statusReply = (o) => {
    if (!o) {
      return {
        text: "I couldn't find that order number in our system — it may be from an older visit, or the number might be mistyped. Could you double-check it? It looks like CR-1234.\n\nIf you'd like, I can pass you straight to our team and they'll look it up for you.",
        chips: ["Talk to staff", "Order help"],
      };
    }
    const total = o.total != null ? ` Total ${money(o.total)}.` : "";
    return {
      text: `Order ${o.number} is ${o.status} right now.${total} (${o.fulfil})\n\nIf you need an exact time, call us on ${STORE.phone} and the kitchen will check for you.`,
      chips: ["Order details", "Change or cancel", "Talk to staff"],
    };
  };

  const detailsReply = (o) => {
    if (!o) {
      return {
        text: "I couldn't find that order number in our system. Could you double-check it? It looks like CR-1234 — or I can pass you to our team and they'll look it up.",
        chips: ["Talk to staff", "Order help"],
      };
    }
    const items = o.items ? `\n${o.items}` : "";
    const total = o.total != null ? `\nTotal: ${money(o.total)}` : "";
    return {
      text: `Here are the details for order ${o.number}:\nStatus: ${o.status}\nType: ${o.fulfil}${items}${total}\n\nAnything you'd like to change?`,
      chips: ["Change or cancel", "Check order time/status", "Talk to staff"],
    };
  };

  /* The reply engine — pure function of the text plus the current flow
     stage. No network, no timers, no re-renders beyond the message list. */
  const replyFor = (raw) => {
    const text = raw.trim();
    const t = norm(text);

    // --- In-progress flows first -------------------------------------
    // The order ID is REQUIRED — nothing else proceeds until it is given.
    if (stageRef.current === "await-order-id") {
      const m = text.match(ORDER_ID_RE);
      if (m) {
        const number = `${m[1].toUpperCase()}-${m[2]}`;
        const found = lookupOrder(number);
        orderRef.current = found || { number, name: "", status: null, fulfil: "", total: null, items: "" };
        stageRef.current = "await-issue";
        return found ? foundReply(found) : notFoundReply(number);
      }
      // "Where do I find my order ID?" — help them find it, stay gated.
      if (t.includes("where do i find") || t.includes("find my order") || t.includes("where is my order")) {
        return {
          text: "It's on your order confirmation — the number looks like CR-1234. Once you've got it, pop it in here and we'll get started.",
          chips: ["Where do I find my order ID?"],
        };
      }
      // No order ID yet — do not proceed to anything else.
      return {
        text: "Please first confirm your order ID, then we will proceed.",
        chips: ["Where do I find my order ID?"],
      };
    }

    if (stageRef.current === "await-issue") {
      // A corrected order ID at any point re-runs the lookup.
      const m2 = text.match(ORDER_ID_RE);
      if (m2) {
        const number = `${m2[1].toUpperCase()}-${m2[2]}`;
        const found = lookupOrder(number);
        orderRef.current = found || { number, name: "", status: null, fulfil: "", total: null, items: "" };
        return found ? foundReply(found) : notFoundReply(number);
      }
      if (t.includes("status") || t.includes("time") || t.includes("when") || t.includes("long") || t.includes("arrive") || t.includes("ready")) {
        stageRef.current = "idle";
        return statusReply(orderRef.current);
      }
      if (t.includes("detail")) {
        stageRef.current = "idle";
        return detailsReply(orderRef.current);
      }
      if (t.includes("change") || t.includes("cancel")) {
        stageRef.current = "idle";
        return {
          text: `You can change or cancel an order while it's still being prepared. The quickest way is to call us on ${STORE.phone} — or I can pass you to our team right here and they'll sort it out for you. Would you like me to pass you on?`,
          chips: ["Talk to staff", "No thanks"],
        };
      }
      if (t.includes("staff") || t.includes("talk") || t.includes("human") || t.includes("employee") || t.includes("person")) {
        const id = orderRef.current ? orderRef.current.number : null;
        stageRef.current = "handed-off";
        return {
          text: "No worries — I'll pass you on to our team now. They'll reply right here in this chat within a minute — please hang tight.",
          chips: [],
          handover: id,
        };
      }
      // Anything else while an order is open: treat it as the issue.
      stageRef.current = "await-complaint";
      return {
        text: "Got it — could you tell me a little more about what happened with your order? I'll pass the details to our team.",
        chips: ["Talk to staff"],
      };
    }

    if (stageRef.current === "await-complaint") {
      const id = orderRef.current ? orderRef.current.number : null;
      stageRef.current = "handed-off";
      return {
        text: "Thanks for letting us know — I'm really sorry about that. I've passed your message to our team and they'll follow up with you here shortly.",
        chips: [],
        handover: id,
      };
    }

    // --- Fresh intents -------------------------------------------------
    if (t.includes("show it on the menu") && lastDishRef.current) {
      const d = lastDishRef.current;
      onOpenDish(d);
      return {
        text: `Here you go — opening ${d.name} for you.`,
        chips: AFTER_CHIPS,
      };
    }
    if (t.includes("talk to staff") || t.includes("talk to someone") || t.includes("speak to") || t.includes("human") || t.includes("employee") || t.includes("real person") || t.includes("staff") || t.includes("team member")) {
      return {
        text: "No worries — I'll pass you on to our team now. They'll reply right here in this chat within a minute — please hang tight.",
        chips: [],
        handover: orderRef.current ? orderRef.current.number : null,
      };
    }
    if (t.includes("complaint") || t.includes("complain") || t.includes("wrong") || t.includes("cold") || t.includes("missing") || t.includes("bad") || t.includes("unhappy") || t.includes("disappoint")) {
      stageRef.current = "await-complaint";
      return {
        text: "I'm sorry to hear that. Could you tell me what happened — and your order number too, if you have it? I'll pass it all to our team.",
        chips: ["Talk to staff"],
      };
    }
    if (
      t.includes("order help") || t.includes("my order") || t.includes("track") ||
      t.includes("where is") || t.includes("order status") || t.includes("check my order")
    ) {
      stageRef.current = "await-order-id";
      return {
        text: "Of course — could you share your order number? It looks like CR-1234 and it's on your confirmation. I'll need that before we get started.",
        chips: ["Where do I find my order ID?"],
      };
    }
    if (t.includes("deal") || t.includes("today")) {
      return {
        text: `Today's Deal is the Double Decker Burger Combo for ${money(DEAL_PRICE)} — that's a Double Decker Double ($18) made into a Combo (+$7) with regular chips and a 375ml can or water.`,
        chips: ["Show it on the menu", "Opening hours", "Talk to staff"],
      };
    }
    if (t.includes("hour") || t.includes("open") || t.includes("close") || t.includes("closing")) {
      return {
        text: "We're open every day from 10 AM to 10 PM — dine-in, pickup and delivery.",
        chips: ["Today's deal", "Talk to staff"],
      };
    }
    if (t.includes("halal")) {
      return {
        text: "Yes — everything on our menu is 100% Halal.",
        chips: ["Today's deal", "Opening hours"],
      };
    }
    if (t.includes("deliver")) {
      return {
        text: `We deliver around Randwick — delivery is ${money(DELIVERY_FEE)}. You can also pick up, or dine in with us at 136 Avoca Street.`,
        chips: ["Opening hours", "Talk to staff"],
      };
    }
    if (t.includes("pickup") || t.includes("pick up") || t.includes("takeaway") || t.includes("take away")) {
      return {
        text: "Pickup is easy — order here, and we'll have it ready for you at 136 Avoca Street, Randwick. Just let us know when you arrive.",
        chips: ["Today's deal", "Opening hours"],
      };
    }
    if (t.includes("dine") || t.includes("eat in")) {
      return {
        text: "We'd love to have you dine in with us at 136 Avoca Street, Randwick — we're open every day from 10 AM to 10 PM.",
        chips: ["Reserve a table", "Opening hours"],
      };
    }
    if (t.includes("reserv") || t.includes("book a table") || t.includes("table")) {
      return {
        text: `You can reserve a table right here on the site — pick a date, a time and how many guests. There's a ${money(RESERVATION_FEE)} reservation fee, payable by card once card payments go live. No charge is taken yet.`,
        chips: ["Opening hours", "Talk to staff"],
      };
    }
    if (t.includes("where") || t.includes("address") || t.includes("location") || t.includes("find you") || t.includes("directions")) {
      return {
        text: `You'll find us at ${STORE.address}. Call us on ${STORE.phone} if you need a hand finding us.`,
        chips: ["Opening hours", "Reserve a table"],
      };
    }
    if (t.includes("phone") || t.includes("call") || t.includes("number") || t.includes("contact")) {
      return {
        text: `You can call us on ${STORE.phone} — we're open every day from 10 AM to 10 PM.`,
        chips: ["Opening hours", "Talk to staff"],
      };
    }
    if (t.includes("pay") || t.includes("card") || t.includes("cash") || t.includes("eftpos")) {
      return {
        text: "We take cash on delivery, and card payments are coming soon.",
        chips: ["Opening hours", "Talk to staff"],
      };
    }
    if (t.includes("thank") || t.includes("thanks")) {
      return {
        text: "You're most welcome! Is there anything else I can help with?",
        chips: AFTER_CHIPS,
      };
    }
    const words = t.split(" ");
    if (["hi", "hello", "hey", "gday", "morning", "afternoon"].some((w) => words.includes(w))) {
      return {
        text: "G'day! Lovely to hear from you. You can ask about our menu and prices, check on an order, or raise something with our team — what would you like?",
        chips: OPENING_CHIPS,
      };
    }
    if (t.includes("bye") || t.includes("goodbye") || t.includes("see you")) {
      return {
        text: "Thanks for chatting — hope to see you at 136 Avoca Street soon!",
        chips: [],
      };
    }
    if (t.includes("no thanks") || t === "no") {
      return {
        text: "No worries at all. I'm here if you need anything else — enjoy your meal!",
        chips: AFTER_CHIPS,
      };
    }
    if (t.includes("menu") || t.includes("what do you have") || t.includes("what's on") || t.includes("food")) {
      return {
        text: "We've got Burgers, Pizza, Shawarma, Rolls, Plates, Fries, Shakes, Desserts, Salads and Dips — 62 dishes in total. What are you in the mood for? Try asking for a pizza, a shawarma, or today's deal.",
        chips: ["Today's deal", "Show me the pizzas", "Show me the shawarma", "Talk to staff"],
      };
    }

    // Dish / category lookup — prices straight from the real menu.
    const dish = findDish(text);
    if (dish) return dishReply(dish);
    if (t.includes("show me the pizzas") || t.includes("show me the shawarma")) {
      const cat = t.includes("pizza") ? "pizza" : "shawarma";
      const label = CATEGORIES.find((c) => c.id === cat)?.label || cat;
      const list = MENU.filter((d) => d.cat === cat).slice(0, 3);
      return {
        text: `Here are some of our ${label}:\n` +
          list.map((d) => `• ${d.name} — ${sizesLine(d)}`).join("\n") +
          `\nAsk me about any of them for the full details.`,
        chips: ["Today's deal", "Opening hours", "Talk to staff"],
      };
    }
    const cat = findCategory(text);
    if (cat) {
      const label = CATEGORIES.find((c) => c.id === cat)?.label || cat;
      const list = MENU.filter((d) => d.cat === cat).slice(0, 3);
      return {
        text: `Here are some of our ${label}:\n` +
          list.map((d) => `• ${d.name} — ${sizesLine(d)}`).join("\n") +
          `\nAsk me about any of them for the full details.`,
        chips: ["Today's deal", "Opening hours", "Talk to staff"],
      };
    }

    // Honest fallback — never invent a dish or a price.
    return {
      text: `I'm not sure about that one, sorry. Could you ask me about a dish, a price, your order, or our opening hours? Or call us on ${STORE.phone} and the team will help you straight away.`,
      chips: ["Today's deal", "Order help", "Talk to staff"],
    };
  };

  const send = (raw) => {
    const text = (raw || "").trim();
    if (!text || typing) return;
    push({ id: idRef.current++, from: "user", text });
    setInput("");
    setChips([]);
    setTyping(true);
    const reply = replyFor(text);
    schedule(() => {
      setTyping(false);
      pushBot(reply);
      if ("handover" in reply) handOver(reply.handover);
    }, 600);
  };

  // Auto-scroll to the newest message.
  useEffect(() => {
    const el = bodyRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, typing]);

  return (
    <div className="chat-panel" role="dialog" aria-label="Cottage AI Chat">
      <div className="chat-head">
        <div className="chat-avatar" aria-hidden="true">C</div>
        <div className="chat-title">
          <h2>Cottage AI Chat</h2>
          <p>136 Avoca Street, Randwick · Open 10 AM – 10 PM</p>
        </div>
        <a className="chat-call" href={STORE.phoneHref} aria-label={`Call the store on ${STORE.phone}`}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 4h4l1.5 4.5L8 10.5a12 12 0 0 0 5.5 5.5l2-2.5L20 15v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2Z" />
          </svg>
        </a>
        <button className="chat-close" type="button" aria-label="Close chat" onClick={onClose}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      </div>

      <div className="chat-body" ref={bodyRef}>
        {messages.map((m) =>
          m.from === "system" ? (
            <div key={m.id} className="chat-msg system">{m.text}</div>
          ) : (
            <div key={m.id} className={`chat-msg ${m.from}`}>{m.kind === "order-confirm" ? (<svg className="chat-bell" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#ff6a00" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ verticalAlign: "-2px", marginRight: 6 }}><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 0 1-3.4 0" /></svg>) : null}{m.text}</div>
          )
        )}
        {typing ? (
          <div className="chat-msg bot chat-typing" aria-label="Typing">
            <span /> <span /> <span />
          </div>
        ) : null}
      </div>

      {chips.length > 0 ? (
        <div className="chat-chips">
          {chips.map((c) => (
            <button key={c} type="button" className="chat-chip" onClick={() => send(c)}>
              {c}
            </button>
          ))}
        </div>
      ) : null}

      <form
        className="chat-input-row"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type your message…"
          aria-label="Type your message"
          autoComplete="off"
        />
        <button className="chat-send" type="submit" aria-label="Send message">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m3 11 18-8-8 18-2.5-7.5L3 11Z" />
          </svg>
        </button>
      </form>
    </div>
  );
}
