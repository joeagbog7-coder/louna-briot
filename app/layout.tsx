import "./globals.css";

export const metadata = {
  title: "Braid by joelle — Réservation",
};

export default function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <body>
        {children}

        <div className="akj-signature">
          AKJ
        </div>
      </body>
    </html>
  );
}