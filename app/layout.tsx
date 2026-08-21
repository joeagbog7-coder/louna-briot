import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Braid by joelle",
  description: "Coiffure et réservation en ligne",
};

export default function Layout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}