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

const restaurantSchema = {
  "@context": "https://schema.org",
  "@type": "Restaurant",
  name: "Cottage Randwick",
  url: "https://cottage-randwick.pages.dev/",
  telephone: "+61 2 9371 9312",
  email: "cottagerandwick@gmail.com",
  servesCuisine: ["Arabic", "Shawarma", "Burgers", "Pizza", "Grill"],
  address: {
    "@type": "PostalAddress",
    streetAddress: "136 Avoca Street",
    addressLocality: "Randwick",
    addressRegion: "NSW",
    postalCode: "2031",
    addressCountry: "AU",
  },
  openingHours: ["Su-Th 11:00-22:00", "Fr-Sa 11:00-00:00"],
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
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(restaurantSchema) }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
