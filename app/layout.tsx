import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Louna Briot — Nail Artist",
  description:
    "Nail artist à Rennes — Gel X, gainage et semi-permanent.",
};

export default function RootLayout({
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