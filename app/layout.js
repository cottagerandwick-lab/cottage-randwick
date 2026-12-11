import "./globals.css";

export const metadata = {
  title: "Cottage Randwick — Shawarma, Burgers & Grill · 136 Avoca Street, Randwick",
  description:
    "Cottage Randwick — Arabic shawarma, smashed burgers & grilled favourites from our kitchen at 136 Avoca Street, Randwick NSW 2031. Dine-in & pickup, order online. Call +61 2 9371 9312.",
  icons: {
    icon: "/icon.svg",
    shortcut: "/icon.svg",
    apple: "/icon.svg",
  },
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
