import Link from "next/link";

export default function Home() {
  return (
    <>
      <header className="nav">
        <a className="brand" href="/">
          Braid <i>by joelle</i>
        </a>

        <nav>
          <Link href="/booking">Réserver</Link>

          <a
            href="https://www.instagram.com/Braid_by_joelle/"
            target="_blank"
            rel="noreferrer"
          >
            Instagram
          </a>
        </nav>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">
            COIFFURE • RENNES
          </p>

          <h1>
            Braid
            <br />
            <em>by joelle</em>
          </h1>

          <p className="tag">
            Des tresses qui révèlent
            <br />
            <em>la meilleure version de toi.</em>
          </p>

          <p
            style={{
              color: "#aaa",
              fontSize: 12,
            }}
          >
            ⌖ Rennes · ◎ Braid_by_joelle
          </p>

          <Link
            className="btn primary"
            href="/booking"
          >
            Prendre rendez-vous ↗
          </Link>
        </div>

        {/* PHOTO PRINCIPALE */}
        <div
          className="hero-photo"
          style={{
            backgroundImage: "url('/braid-by-joelle.jpg')",
            backgroundSize: "cover",
            backgroundPosition: "center",
            backgroundRepeat: "no-repeat",
          }}
        />
      </section>

      {/* ======================================================
          AVANTAGES
      ====================================================== */}

      <section className="features">
        <div>
          ▦
          <b>Réservation facile</b>
          <small>
            Tout se fait directement en ligne
          </small>
        </div>

        <div>
          ◎
          <b>Choix de la prestation</b>
          <small>
            Coiffure et longueur au choix
          </small>
        </div>

        <div>
          ♡
          <b>Acompte de 15 €</b>
          <small>
            Pour confirmer ton rendez-vous
          </small>
        </div>

        <div>
          ◷
          <b>Confirmation rapide</b>
          <small>
            Joelle valide ton acompte
          </small>
        </div>
      </section>

      {/* ======================================================
          AUTRES COIFFURES
      ====================================================== */}

      <section
        style={{
          textAlign: "center",
          padding: "35px 20px",
        }}
      >
        <p
          style={{
            margin: 0,
            fontSize: 14,
            color: "#aaa",
            lineHeight: 1.7,
          }}
        >
          Pour toute autre coiffure non présentée sur le site,
          <br />
          <strong style={{ color: "#fff" }}>
            DM-moi directement pour en discuter.
          </strong>
        </p>
      </section>

      {/* ======================================================
          COMMENT ÇA MARCHE
      ====================================================== */}

      <section className="how">
        <div className="container">
          <p className="eyebrow">
            COMMENT ÇA MARCHE
          </p>

          <div className="steps">
            {[
              [
                "01",
                "Choisis ta prestation",
                "Sélectionne ta coiffure et ta longueur.",
              ],
              [
                "02",
                "Choisis ton créneau",
                "Choisis le jour et l’heure qui te conviennent.",
              ],
              [
                "03",
                "Réserve et paie l’acompte",
                "Renseigne tes informations et verse l’acompte de 15 €.",
              ],
              [
                "04",
                "Confirmation",
                "Joelle vérifie ton acompte et confirme ton rendez-vous.",
              ],
            ].map((x) => (
              <article key={x[0]}>
                <b>{x[0]}</b>

                <h3>{x[1]}</h3>

                <p>{x[2]}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ======================================================
          CTA
      ====================================================== */}

      <section className="cta">
        <p className="eyebrow">
          PRÊTE ?
        </p>

        <h2>
          Réserve ton créneau.
        </h2>

        <Link
          className="btn light"
          href="/booking"
        >
          Prendre rendez-vous ↗
        </Link>
      </section>
    </>
  );
}