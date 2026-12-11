"use client";
// Cottage Randwick — Square card checkout (PATCH-READY, NOT DEPLOYED)
//
// Card-only online ordering: there is deliberately NO cash option here.
// The customer pays by card through Square; the Cottage order is only
// confirmed after the Worker reports the Square payment as paid.
//
// Placeholders only — real values come from env at deploy time:
//   NEXT_PUBLIC_SQUARE_APPLICATION_ID  (frontend-public, safe in browser)
//   NEXT_PUBLIC_SQUARE_LOCATION_ID     (frontend-public, safe in browser)
//   NEXT_PUBLIC_SQUARE_ENVIRONMENT     "sandbox" | "production"
// The Access Token NEVER goes in the frontend, chat, or any file. It lives
// only as the SQUARE_ACCESS_TOKEN Worker secret.
//
// Integration into app/page.js (see README.md for the full wiring):
//   1. In the checkout details step, render <SquareCardField ref={cardRef} />
//      under the name/phone/email/address inputs.
//   2. On Confirm Order: validate details first, then
//        const { sourceId, verificationToken } =
//          await cardRef.current.tokenize({ amount, name, email, phone, address });
//      If tokenize throws, show the error and STOP — do not POST the order
//      as confirmed, do not show the confirmed banner.
//   3. POST /api/orders with the usual fields PLUS:
//        paymentMethod: "card", sourceId, verificationToken,
//        clientAttemptId, paymentAttemptId
//      clientAttemptId: one ID per checkout attempt, kept in state/ref and
//        reused on retry taps so the Worker reuses the same CR- order
//        instead of creating a duplicate Cottage order.
//      paymentAttemptId: a NEW ID for each card tokenisation. A declined
//        card retried with a new card gets a new paymentAttemptId; a network
//        retry of the same token reuses it (no duplicate charge).
//   4. Only show "Your order has been confirmed" when the Worker returns
//      ok:true AND paymentStatus:"paid". On payment_failed, keep the cart
//      and details filled, show "Payment was declined — please check your
//      card and try again", and let the customer retry. Do not clear the
//      cart, do not save it to "Your orders" as confirmed, and do not show
//      a Square receipt for a failed payment.

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";

// Production public IDs as safe fallbacks (Faraz chose production $1 test,
// skipping sandbox). Env vars still win if set in Cloudflare Pages.
const APP_ID = process.env.NEXT_PUBLIC_SQUARE_APPLICATION_ID || "sq0idp-iWx819VCPw1yd5yzLxfogA";
const LOCATION_ID = process.env.NEXT_PUBLIC_SQUARE_LOCATION_ID || "LGHZDG8EDK5SK";
const ENVIRONMENT = process.env.NEXT_PUBLIC_SQUARE_ENVIRONMENT || "production";
const SDK_SRC =
  ENVIRONMENT === "production"
    ? "https://web.squarecdn.com/v1/square.js"
    : "https://sandbox.web.squarecdn.com/v1/square.js";

function loadSquareSdk() {
  if (typeof window === "undefined") return Promise.reject(new Error("No window"));
  if (window.Square) return Promise.resolve(window.Square);
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${SDK_SRC}"]`);
    const script = existing || document.createElement("script");
    script.addEventListener("load", () => resolve(window.Square));
    script.addEventListener("error", () => reject(new Error("Square card form could not load.")));
    if (!existing) {
      script.src = SDK_SRC;
      document.head.appendChild(script);
    }
  });
}

export const SquareCardField = forwardRef(function SquareCardField(props, ref) {
  const containerRef = useRef(null);
  const cardRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (!APP_ID || !LOCATION_ID) {
          throw new Error("Card payment is not configured yet.");
        }
        const Square = await loadSquareSdk();
        const payments = Square.payments(APP_ID, LOCATION_ID);
        const card = await payments.card();
        if (cancelled || !containerRef.current) return;
        await card.attach(containerRef.current);
        cardRef.current = card;
        setReady(true);
      } catch (e) {
        if (!cancelled) setLoadError(e.message || "Card payment could not load.");
      }
    })();
    return () => {
      cancelled = true;
      if (cardRef.current && cardRef.current.destroy) {
        cardRef.current.destroy().catch(() => {});
      }
      cardRef.current = null;
    };
  }, []);

  useImperativeHandle(ref, () => ({
    // amount: AUD dollars string/number shown to the customer, e.g. "27.90"
    async tokenize({ amount, name, email, phone, address }) {
      if (!cardRef.current) throw new Error("Card form is still loading. Please wait a moment.");
      const verificationDetails = {
        amount: Number(amount).toFixed(2),
        currencyCode: "AUD",
        intent: "CHARGE",
        customerInitiated: true,
        sellerKeyedIn: false,
        billingContact: {
          givenName: String(name || "").split(" ")[0] || undefined,
          familyName: String(name || "").split(" ").slice(1).join(" ") || undefined,
          email: email || undefined,
          phone: phone || undefined,
          addressLines: address ? [address] : undefined,
          countryCode: "AU",
        },
      };
      const result = await cardRef.current.tokenize(verificationDetails);
      if (!result || result.status !== "OK" || !result.token) {
        const msg =
          result && Array.isArray(result.errors) && result.errors[0]
            ? result.errors[0].message
            : "Please check your card details and try again.";
        throw new Error(msg);
      }
      return {
        sourceId: result.token,
        verificationToken: result.details && result.details.verificationToken,
      };
    },
  }));

  return (
    <div className="square-card-wrap">
      <h3>Pay by card</h3>
      <p style={{ margin: "0 0 8px", fontSize: 13 }}>
        Online orders are paid by card through Square. Your order is confirmed
        once payment succeeds.
      </p>
      <div ref={containerRef} aria-label="Card payment" />
      {!ready && !loadError ? <p style={{ fontSize: 13 }}>Loading secure card form…</p> : null}
      {loadError ? <p className="form-error">{loadError}</p> : null}
    </div>
  );
});

export function newAttemptId(prefix) {
  const rand =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 16)
      : Math.random().toString(36).slice(2, 18);
  return `${prefix}-${rand}`;
}
