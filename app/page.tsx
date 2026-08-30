import Link from "next/link";

export default function Home() {
  return (
    <main className="home">

      {/* =====================================================
          HERO
          ===================================================== */}

      <section className="hero">

        <div className="hero-overlay" />

        <header className="hero-header">

          <Link href="/" className="logo">
            Louna <span>Briot</span>
          </Link>

          <nav>

            <Link href="/booking">
              Réserver
            </Link>

            <a
              href="https://www.instagram.com/louna.briot/"
              target="_blank"
              rel="noreferrer"
            >
              Instagram
            </a>

          </nav>

        </header>


        <div className="hero-content">

          <p className="eyebrow">
            NAIL ART • LA MÉZIÈRE
          </p>

          <h1>
            Louna
            <br />
            <span>Briot</span>
          </h1>

          <p className="hero-description">
            Good Nails.
            <br />
            <em>Good Mood. Good Day. ✨</em>
          </p>

          <div className="hero-meta">

            <span>
              ⌖ La Mézière
            </span>

            <span>
              ◎ @louna.briot
            </span>

          </div>


          {/* ================= RENDEZ-VOUS ================= */}

          <Link
            href="/booking"
            className="hero-button"
          >
            Prendre rendez-vous ↗
          </Link>


          {/* ================= INSTAGRAM ================= */}

          <a
            href="https://www.instagram.com/louna.briot/"
            target="_blank"
            rel="noreferrer"
            className="instagram-button"
          >
            📸 Voir mes réalisations sur Instagram ↗
          </a>


          {/* ================= RETROUVER ================= */}

          <Link
            href="/booking/retrouver"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "7px",
              minWidth: "230px",
              marginTop: "12px",
              padding: "11px 18px",
              borderRadius: "999px",
              background: "rgba(247, 235, 239, 0.96)",
              border: "1px solid rgba(190, 145, 160, 0.35)",
              color: "#2b2427",
              textDecoration: "none",
              fontSize: "13px",
              fontWeight: 600,
              letterSpacing: "0.01em",
              boxShadow: "0 5px 18px rgba(70, 45, 55, 0.08)",
            }}
          >
            <span style={{ fontSize: "15px" }}>
              🔎
            </span>

            Retrouver ma réservation
          </Link>

        </div>

      </section>


      {/* =====================================================
          AVANTAGES
          ===================================================== */}

      <section className="benefits">

        <div className="benefit">

          <div className="benefit-icon">
            ✦
          </div>

          <h3>
            Des ongles soignés
          </h3>

          <p>
            Une attention particulière
            <br />
            portée à chaque détail.
          </p>

        </div>


        <div className="benefit">

          <div className="benefit-icon">
            ♡
          </div>

          <h3>
            Une prestation personnalisée
          </h3>

          <p>
            Choisis la prestation
            <br />
            qui te correspond.
          </p>

        </div>


        <div className="benefit">

          <div className="benefit-icon">
            €
          </div>

          <h3>
            Réservation simple
          </h3>

          <p>
            Réserve directement
            <br />
            ton créneau en ligne.
          </p>

        </div>


        <div className="benefit">

          <div className="benefit-icon">
            ◷
          </div>

          <h3>
            Un moment pour toi
          </h3>

          <p>
            Prends du temps pour toi
            <br />
            et tes ongles.
          </p>

        </div>

      </section>


      {/* =====================================================
          PRESTATIONS / TARIFS
          ===================================================== */}

      <section className="booking">

        <div className="section-title">

          <p className="eyebrow">
            MES PRESTATIONS
          </p>

          <h2>
            Des ongles qui
            <br />
            te ressemblent.
          </h2>

          <p className="muted">
            Découvre les prestations proposées par Louna.
          </p>

        </div>


        <div
          className="container"
          style={{
            marginTop: "40px",
          }}
        >

          <div className="grid grid2">


            {/* ================= POSES ================= */}

            <div className="card">

              <p className="label">
                POSES
              </p>

              <div
                style={{
                  marginTop: "20px",
                  display: "grid",
                  gap: "15px",
                }}
              >

                <div className="row">
                  <span>
                    Gel X / Pose américaine
                  </span>

                  <strong>
                    40 €
                  </strong>
                </div>


                <div className="row">
                  <span>
                    Gainage
                  </span>

                  <strong>
                    45 €
                  </strong>
                </div>


                <div className="row">
                  <span>
                    Semi-permanent
                  </span>

                  <strong>
                    35 €
                  </strong>
                </div>

              </div>

            </div>


            {/* ================= DÉPOSE ================= */}

            <div className="card">

              <p className="label">
                DÉPOSE
              </p>

              <div
                style={{
                  marginTop: "20px",
                  display: "grid",
                  gap: "15px",
                }}
              >

                <div className="row">
                  <span>
                    Dépose seule
                  </span>

                  <strong>
                    20 €
                  </strong>
                </div>


                <div className="row">
                  <span>
                    Dépose + prestation
                  </span>

                  <strong>
                    15 €
                  </strong>
                </div>

              </div>

            </div>


            {/* ================= NAIL ART ================= */}

            <div className="card">

              <p className="label">
                OPTIONS · NAIL ART
              </p>

              <div
                style={{
                  marginTop: "20px",
                  display: "grid",
                  gap: "15px",
                }}
              >

                <div className="row">
                  <span>
                    French
                  </span>

                  <strong>
                    10 €
                  </strong>
                </div>


                <div className="row">
                  <span>
                    Babyboomer
                  </span>

                  <strong>
                    10 €
                  </strong>
                </div>


                <div className="row">
                  <span>
                    Effet chrome
                  </span>

                  <strong>
                    5 €
                  </strong>
                </div>


                <div className="row">
                  <span>
                    Stickers
                  </span>

                  <strong>
                    À partir de 5 €
                  </strong>
                </div>


                <div className="row">
                  <span>
                    Design
                  </span>

                  <strong>
                    Sur devis
                  </strong>
                </div>

              </div>

            </div>


            {/* ================= CTA TARIFS ================= */}

            <div
              className="card"
              style={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                background: "#2b2420",
                color: "#fff",
              }}
            >

              <div>

                <p
                  className="label"
                  style={{
                    color: "#d9916c",
                  }}
                >
                  PRENDRE RENDEZ-VOUS
                </p>

                <h3
                  style={{
                    fontFamily:
                      'Georgia, "Times New Roman", serif',
                    fontSize: "34px",
                    fontWeight: 400,
                    lineHeight: 1.05,
                    margin: "15px 0",
                  }}
                >
                  Prête pour
                  <br />
                  ta prochaine pose ?
                </h3>

                <p
                  style={{
                    color: "rgba(255,255,255,0.65)",
                    fontSize: "14px",
                    lineHeight: 1.6,
                  }}
                >
                  Choisis ta prestation et
                  <br />
                  réserve ton créneau en ligne.
                </p>

              </div>


              <Link
                href="/booking"
                className="hero-button"
                style={{
                  marginTop: "30px",
                  textAlign: "center",
                }}
              >
                Réserver mon créneau ↗
              </Link>

            </div>

          </div>

        </div>

      </section>


      {/* =====================================================
          INSTAGRAM
          ===================================================== */}

      <section className="instagram-section">

        <p className="section-label">
          INSTAGRAM
        </p>

        <h2>
          Découvre mes réalisations.
        </h2>

        <p>
          Retrouve mes dernières créations,
          mes inspirations et mes poses directement
          sur Instagram.
        </p>

        <a
          href="https://www.instagram.com/louna.briot/"
          target="_blank"
          rel="noreferrer"
          className="instagram-link"
        >
          📸 Voir @louna.briot sur Instagram ↗
        </a>

      </section>


      {/* =====================================================
          COMMENT ÇA MARCHE
          ===================================================== */}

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
              Gel X, gainage,
              semi-permanent ou nail art.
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
              Sélectionne le jour et
              l'heure qui te conviennent.
            </p>

          </div>


          <div className="step">

            <span>
              03
            </span>

            <h2>
              Renseigne tes informations
            </h2>

            <p>
              Indique tes coordonnées
              pour finaliser ta réservation.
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
              Ta réservation est enregistrée
              et ton rendez-vous est confirmé.
            </p>

          </div>


        </div>

      </section>


      {/* =====================================================
          CTA FINAL
          ===================================================== */}

      <section className="final-cta">

        <p className="section-label">
          PRÊTE ?
        </p>

        <h2>
          Réserve ton
          <br />
          moment.
        </h2>

        <Link
          href="/booking"
          className="final-button"
        >
          Prendre rendez-vous ↗
        </Link>

      </section>


      {/* =====================================================
          FOOTER
          ===================================================== */}

      <footer>

        <div>
          Louna <span>Briot</span>
        </div>

        <p>
          © {new Date().getFullYear()} Louna Briot
        </p>

      </footer>


      {/* =====================================================
          SIGNATURE AKJ
          ===================================================== */}

      <div
        className="akj-signature"
        aria-label="Signature AKJ"
      >
        AKJ
      </div>

    </main>
  );
}