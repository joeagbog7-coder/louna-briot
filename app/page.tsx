import Link from "next/link";

export default function Home() {
  return (
    <main className="home">

      {/* ================= HEADER / HERO ================= */}

      <section className="hero">

        <header className="hero-header">

          <Link href="/" className="logo">
            Braid <span>by joelle</span>
          </Link>

          <nav>
            <Link href="/booking">
              Réserver
            </Link>

            <a
              href="https://www.instagram.com/braid_by_joelle/"
              target="_blank"
              rel="noreferrer"
            >
              Instagram
            </a>
          </nav>

        </header>

        <div className="hero-overlay" />

        <div className="hero-content">

          <p className="eyebrow">
            COIFFURE • RENNES
          </p>

          <h1>
            Braid
            <br />
            <span>by joelle</span>
          </h1>

          <p className="hero-description">
            Des tresses qui révèlent
            <br />
            <em>la meilleure version de toi.</em>
          </p>

          <div className="hero-meta">
            <span>⌖ Rennes</span>
            <span>◎ Braid_by_joelle</span>
          </div>

          {/* ================= PRENDRE RENDEZ-VOUS ================= */}

          <Link
            href="/booking"
            className="hero-button"
          >
            Prendre rendez-vous ↗
          </Link>

          {/* ================= RETROUVER UNE RÉSERVATION ================= */}

          <div
            style={{
              marginTop: "14px",
              textAlign: "center",
            }}
          >
            <Link
              href="/booking/retrouver"
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "7px",
                minWidth: "230px",
                padding: "11px 18px",
                borderRadius: "999px",
                background:
                  "rgba(247, 235, 239, 0.96)",
                border:
                  "1px solid rgba(190, 145, 160, 0.35)",
                color: "#2b2427",
                textDecoration: "none",
                fontSize: "13px",
                fontWeight: 600,
                letterSpacing: "0.01em",
                boxShadow:
                  "0 5px 18px rgba(70, 45, 55, 0.08)",
              }}
            >
              <span
                style={{
                  fontSize: "15px",
                }}
              >
                🔎
              </span>

              Retrouver ma réservation
            </Link>
          </div>

        </div>

      </section>


      {/* ================= AVANTAGES ================= */}

      <section className="benefits">

        <div className="benefit">

          <div className="benefit-icon">
            ▦
          </div>

          <h3>
            Réservation facile
          </h3>

          <p>
            Tout se fait directement
            <br />
            en ligne
          </p>

        </div>


        <div className="benefit">

          <div className="benefit-icon">
            ◎
          </div>

          <h3>
            Choix de la prestation
          </h3>

          <p>
            Coiffure et longueur
            <br />
            au choix
          </p>

        </div>


        <div className="benefit">

          <div className="benefit-icon">
            ♡
          </div>

          <h3>
            Acompte de 15 €
          </h3>

          <p>
            Pour confirmer ton
            <br />
            rendez-vous
          </p>

        </div>


        <div className="benefit">

          <div className="benefit-icon">
            ◷
          </div>

          <h3>
            Confirmation rapide
          </h3>

          <p>
            Joelle valide ton
            <br />
            acompte
          </p>

        </div>

      </section>


      {/* ================= AUTRES COIFFURES ================= */}

      <section className="other-style">

        <p>
          Pour toute autre coiffure non présentée sur le site,
        </p>

        <strong>
          DM-moi directement pour en discuter.
        </strong>

      </section>


      {/* ================= COMMENT ÇA MARCHE ================= */}

      <section className="how">

        <div className="section-label">
          COMMENT ÇA MARCHE
        </div>

        <div className="steps">

          <div className="step">

            <span>
              01
            </span>

            <h2>
              Choisis ta prestation
            </h2>

            <p>
              Sélectionne ta coiffure
              <br />
              et ta longueur.
            </p>

          </div>


          <div className="step">

            <span>
              02
            </span>

            <h2>
              Choisis ton créneau
            </h2>

            <p>
              Choisis le jour et l’heure
              <br />
              qui te conviennent.
            </p>

          </div>


          <div className="step">

            <span>
              03
            </span>

            <h2>
              Réserve et paie l’acompte
            </h2>

            <p>
              Renseigne tes informations
              <br />
              et verse l’acompte de 15 €.
            </p>

          </div>


          <div className="step">

            <span>
              04
            </span>

            <h2>
              Confirmation
            </h2>

            <p>
              Joelle vérifie ton acompte
              <br />
              et confirme ton rendez-vous.
            </p>

          </div>

        </div>

      </section>


      {/* ================= CTA FINAL ================= */}

      <section className="final-cta">

        <p className="section-label">
          PRÊTE ?
        </p>

        <h2>
          Réserve ton
          <br />
          créneau.
        </h2>

        <Link
          href="/booking"
          className="final-button"
        >
          Prendre rendez-vous ↗
        </Link>

      </section>


      {/* ================= FOOTER ================= */}

      <footer>

        <div>
          Braid <span>by joelle</span>
        </div>

        <p>
          © {new Date().getFullYear()} Braid by Joelle
        </p>

      </footer>


      {/* ================= SIGNATURE AKJ ================= */}

      <div
        className="akj-signature"
        aria-label="Signature AKJ"
      >
        AKJ
      </div>

    </main>
  );
}