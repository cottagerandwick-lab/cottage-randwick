import "./globals.css";

export const metadata = {
  title: "Cottage Randwick — Kebab, Grill & Burgers · 136 Avoca Street, Randwick",
  description:
    "Cottage Randwick — Arabic shawarma, burgers, kebab & grill at 136 Avoca Street, Randwick NSW 2031. Dine-in, pickup & delivery. Call +61 401 402 736.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
