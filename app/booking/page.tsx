"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Slot = {
  time: string;
  available: boolean;
};

type Day = {
  key: string;
  label: string;
};

type ServiceOption = {
  name: string;
  price: number;
};

type Service = {
  name: string;
  options: ServiceOption[];
};

const SERVICES: Service[] = [
  {
    name: "Boho French Curl",
    options: [
      { name: "Court", price: 55 },
      { name: "Mi-dos", price: 65 },
      { name: "Bas du dos", price: 75 },
      { name: "Fesses", price: 85 },
    ],
  },

  {
    name: "Jada Braid",
    options: [
      { name: "Crochet", price: 50 },
      { name: "Tissage", price: 55 },
    ],
  },

  {
    name: "Fulani Braid",
    options: [
      { name: "Épaules", price: 50 },
      { name: "Mi-dos", price: 60 },
      { name: "Bas du dos", price: 70 },
      { name: "Fesses", price: 80 },
    ],
  },

  {
    name: "Island Twist",
    options: [
      { name: "Épaules", price: 50 },
      { name: "Mi-dos", price: 60 },
      { name: "Bas du dos", price: 70 },
      { name: "Fesses", price: 80 },
    ],
  },

  {
    name: "Faux Locs Crochet",
    options: [
      { name: "Standard", price: 55 },
    ],
  },

  {
    name: "Invisible Locs",
    options: [
      { name: "Mi-dos", price: 60 },
      { name: "Bas du dos", price: 65 },
    ],
  },

  {
    name: "Knotless Bouclés",
    options: [
      { name: "Épaules", price: 50 },
      { name: "Mi-dos", price: 60 },
      { name: "Bas du dos", price: 70 },
      { name: "Fesses", price: 85 },
    ],
  },

  {
    name: "Boho Braid",
    options: [
      { name: "Court", price: 50 },
      { name: "Mi-dos", price: 60 },
      { name: "Bas du dos", price: 70 },
      { name: "Fesses", price: 85 },
    ],
  },

  // ============================================================
  // NOUVELLES COIFFURES
  // ============================================================

  {
    name: "Knotless Braid",
    options: [
      { name: "Mi-dos", price: 60 },
      { name: "Bas du dos", price: 70 },
    ],
  },

  {
    name: "Marley Twist",
    options: [
      { name: "Mi-dos", price: 55 },
      { name: "Bas du dos", price: 65 },
      { name: "Fesses", price: 75 },
    ],
  },

  {
    name: "Vanille Afro Kinky",
    options: [
      { name: "Court", price: 50 },
      { name: "Mi-dos", price: 60 },
    ],
  },

  {
    name: "Nattes collées",
    options: [
      { name: "À partir de", price: 30 },
    ],
  },
];

const DEPOSIT = 15;
const SMALL_SIZE_EXTRA = 10;
const MOTIF_EXTRA = 10;

export default function Booking() {
  const r = useRouter();

  const [days, setDays] = useState<Day[]>([]);
  const [date, setDate] = useState("");
  const [slots, setSlots] = useState<Slot[]>([]);
  const [time, setTime] = useState("");

  const [service, setService] = useState("");
  const [option, setOption] = useState("");

  const [basePrice, setBasePrice] = useState<number | null>(null);
  const [price, setPrice] = useState<number | null>(null);

  const [smallSize, setSmallSize] = useState(false);
  const [motif, setMotif] = useState(false);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [instagram, setInstagram] = useState("");

  const [err, setErr] = useState("");
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [processing, setProcessing] = useState(false);

  /*
   * ============================================================
   * SERVICE SÉLECTIONNÉ
   * ============================================================
   */

  const selectedService = SERVICES.find(
    (item) => item.name === service
  );

  /*
   * ============================================================
   * RECALCUL DU PRIX
   * ============================================================
   */

  useEffect(() => {
    if (basePrice === null) {
      setPrice(null);
      return;
    }

    let finalPrice = basePrice;

    if (smallSize) {
      finalPrice += SMALL_SIZE_EXTRA;
    }

    if (motif && service === "Nattes collées") {
      finalPrice += MOTIF_EXTRA;
    }

    setPrice(finalPrice);
  }, [basePrice, smallSize, motif, service]);

  /*
   * ============================================================
   * DATES À PARTIR DU 7 SEPTEMBRE 2026
   * ============================================================
   */

  useEffect(() => {
    const result: Day[] = [];

    const firstDate = new Date(2026, 8, 7);
    firstDate.setHours(0, 0, 0, 0);

    for (let i = 0; i < 14; i++) {
      const d = new Date(firstDate);

      d.setDate(firstDate.getDate() + i);

      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");

      const key = `${year}-${month}-${day}`;

      result.push({
        key,
        label: d.toLocaleDateString("fr-FR", {
          weekday: "short",
          day: "numeric",
          month: "short",
        }),
      });
    }

    setDays(result);

    if (result.length > 0) {
      setDate(result[0].key);
    }
  }, []);

  /*
   * ============================================================
   * CHOIX DE LA PRESTATION
   * ============================================================
   */

  function chooseService(serviceName: string) {
    setService(serviceName);
    setOption("");

    setBasePrice(null);
    setPrice(null);

    setSmallSize(false);
    setMotif(false);

    setErr("");
  }

  /*
   * ============================================================
   * CHOIX DE LA LONGUEUR / VARIANTE
   * ============================================================
   */

  function chooseOption(optionName: string) {
    setOption(optionName);

    const currentService = SERVICES.find(
      (item) => item.name === service
    );

    const selectedOption = currentService?.options.find(
      (item) => item.name === optionName
    );

    setBasePrice(selectedOption?.price ?? null);
    setErr("");
  }

  /*
   * ============================================================
   * CRÉNEAUX DE SECOURS
   * ============================================================
   */

  function getFallbackSlots(selectedDate: string): Slot[] {
    const d = new Date(`${selectedDate}T00:00:00`);

    const day = d.getDay();

    // Lundi et mardi : aucun rendez-vous
    if (day === 1 || day === 2) {
      return [];
    }

    let fallback: string[];

    // Samedi
    if (day === 6) {
      fallback = ["09:30", "13:30"];
    }

    // Dimanche
    else if (day === 0) {
      fallback = ["09:30"];
    }

    // Mercredi, jeudi et vendredi
    else {
      fallback = ["09:30", "13:30", "17:30"];
    }

    return fallback.map((slotTime) => ({
      time: slotTime,
      available: true,
    }));
  }

  /*
   * ============================================================
   * CHARGER LES CRÉNEAUX
   * ============================================================
   */

  const loadSlots = useCallback(
    async (selectedDate: string) => {
      if (!selectedDate) return;

      setLoadingSlots(true);

      try {
        const response = await fetch(
          `/api/slots?date=${encodeURIComponent(
            selectedDate
          )}&t=${Date.now()}`,
          {
            cache: "no-store",
          }
        );

        if (!response.ok) {
          throw new Error(
            "Impossible de récupérer les créneaux."
          );
        }

        const data: Slot[] = await response.json();

        setSlots(data);

        setTime((currentTime) => {
          if (!currentTime) return "";

          const currentSlot = data.find(
            (slot) => slot.time === currentTime
          );

          if (!currentSlot || !currentSlot.available) {
            return "";
          }

          return currentTime;
        });

        setErr("");
      } catch (error) {
        console.error(
          "Erreur chargement créneaux :",
          error
        );

        const fallback = getFallbackSlots(selectedDate);

        setSlots(fallback);

        setTime((currentTime) => {
          const currentSlot = fallback.find(
            (slot) => slot.time === currentTime
          );

          if (!currentSlot) {
            return "";
          }

          return currentTime;
        });
      } finally {
        setLoadingSlots(false);
      }
    },
    []
  );

  /*
   * ============================================================
   * ACTUALISATION AUTOMATIQUE DES CRÉNEAUX
   * ============================================================
   */

  useEffect(() => {
    if (!date) return;

    loadSlots(date);

    const interval = setInterval(() => {
      loadSlots(date);
    }, 5000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        loadSlots(date);
      }
    };

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    return () => {
      clearInterval(interval);

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, [date, loadSlots]);

  /*
   * ============================================================
   * CRÉATION DE LA RÉSERVATION
   * ============================================================
   */

  async function go(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    setErr("");

    if (!service) {
      setErr("Choisis une prestation.");
      return;
    }

    if (!option) {
      setErr(
        "Choisis une longueur ou une variante."
      );
      return;
    }

    if (price === null) {
      setErr(
        "Le prix n'a pas pu être déterminé."
      );
      return;
    }

    if (!date) {
      setErr("Choisis une date.");
      return;
    }

    if (!time) {
      setErr("Choisis une heure.");
      return;
    }

    if (!name.trim()) {
      setErr("Indique ton prénom.");
      return;
    }

    if (!phone.trim()) {
      setErr("Indique ton numéro de téléphone.");
      return;
    }

    setProcessing(true);

    try {
      /*
       * ========================================================
       * DERNIÈRE VÉRIFICATION DU CRÉNEAU
       * ========================================================
       */

      const checkResponse = await fetch(
        `/api/slots?date=${encodeURIComponent(
          date
        )}&t=${Date.now()}`,
        {
          cache: "no-store",
        }
      );

      if (checkResponse.ok) {
        const freshSlots: Slot[] =
          await checkResponse.json();

        const selectedSlot = freshSlots.find(
          (slot) => slot.time === time
        );

        if (
          !selectedSlot ||
          !selectedSlot.available
        ) {
          setTime("");
          setSlots(freshSlots);

          setErr(
            "Ce créneau vient d'être pris. Choisis-en un autre."
          );

          setProcessing(false);
          return;
        }
      }

      /*
       * ========================================================
       * CRÉATION
       * ========================================================
       */

      const response = await fetch(
        "/api/bookings",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          cache: "no-store",

          body: JSON.stringify({
            date,
            time,
            name,
            phone,
            instagram,
            service,
            option,

            // Informations supplémentaires
            // pour le calcul du tarif.
            price,
            basePrice,
            smallSize,
            motif,
          }),
        }
      );

      const data =
        await response.json().catch(
          () => ({})
        );

      if (!response.ok) {
        setErr(
          data?.error ||
            "Impossible d'enregistrer la réservation. Réessaie dans quelques secondes."
        );

        await loadSlots(date);

        setProcessing(false);
        return;
      }

      if (!data?.id) {
        setErr(
          "La réservation a été créée mais aucun identifiant n'a été reçu."
        );

        await loadSlots(date);

        setProcessing(false);
        return;
      }

      r.push(
        "/booking/" + data.id
      );
    } catch (error) {
      console.error(error);

      setErr(
        "Une erreur de connexion est survenue. Réessaie."
      );

      await loadSlots(date);

      setProcessing(false);
    }
  }

  /*
   * ============================================================
   * AFFICHAGE
   * ============================================================
   */

  return (
    <>
      <header className="nav">
        <a
          className="brand"
          href="/"
        >
          Braid <i>by joelle</i>
        </a>

        <Link href="/">
          Accueil
        </Link>
      </header>

      <section className="booking">
        <div className="container">

          {/* ==================================================
              TITRE
          ================================================== */}

          <div className="section-title">
            <p className="eyebrow">
              RÉSERVATION
            </p>

            <h2>
              Réserve ton rendez-vous.
            </h2>

            <p className="muted">
              Choisis ta coiffure, ta longueur
              et ton créneau.
            </p>

            {/* ==================================================
                RETROUVER UNE RÉSERVATION
            ================================================== */}

            <div
              className="card"
              style={{
                marginTop: 18,
                textAlign: "center",
              }}
            >
              <p
                className="label"
                style={{
                  marginBottom: 8,
                }}
              >
                DÉJÀ UNE RÉSERVATION ?
              </p>

              <p
                className="muted"
                style={{
                  marginBottom: 14,
                }}
              >
                Retrouve ton rendez-vous avec
                le numéro de téléphone utilisé
                lors de ta réservation.
              </p>

              <Link
                href="/booking/retrouver"
                className="btn secondary"
                style={{
                  display: "inline-block",
                  textDecoration: "none",
                }}
              >
                🔎 Retrouver ma réservation →
              </Link>
            </div>
          </div>

          <form onSubmit={go}>

            {/* ==================================================
                1 — PRESTATION
            ================================================== */}

            <div className="card">
              <p className="label">
                1. CHOISIS TA PRESTATION
              </p>

              <div className="grid grid2">
                {SERVICES.map(
                  (item) => (
                    <button
                      key={item.name}
                      type="button"
                      className={
                        "btn " +
                        (service ===
                        item.name
                          ? "primary"
                          : "secondary")
                      }
                      onClick={() =>
                        chooseService(
                          item.name
                        )
                      }
                    >
                      {item.name}
                    </button>
                  )
                )}
              </div>

              {/* ==================================================
                  AUTRES COIFFURES
              ================================================== */}

              <div
                style={{
                  marginTop: 18,
                  padding: "16px 18px",
                  borderRadius: 12,
                  textAlign: "center",
                  background:
                    "rgba(255, 255, 255, 0.04)",
                  border:
                    "1px solid rgba(255, 255, 255, 0.12)",
                }}
              >
                <p
                  style={{
                    margin: 0,
                    fontSize: 14,
                    lineHeight: 1.6,
                  }}
                >
                  Pour toute autre coiffure
                  non présentée sur le site,
                  <br />
                  <strong>
                    DM-moi directement pour en discuter.
                  </strong>
                </p>
              </div>
            </div>

            {/* ==================================================
                2 — LONGUEUR / VARIANTE
            ================================================== */}

            {selectedService && (
              <div
                className="card"
                style={{
                  marginTop: 18,
                }}
              >
                <p className="label">
                  2. CHOISIS TA{" "}
                  {service ===
                  "Jada Braid"
                    ? "VARIANTE"
                    : "LONGUEUR"}
                </p>

                <p className="muted">
                  {service}
                </p>

                <div className="grid">
                  {selectedService.options.map(
                    (item) => (
                      <button
                        key={item.name}
                        type="button"
                        className={
                          "time " +
                          (option ===
                          item.name
                            ? "chosen"
                            : "")
                        }
                        onClick={() =>
                          chooseOption(
                            item.name
                          )
                        }
                      >
                        <span>
                          {item.name}
                        </span>

                        <small>
                          {item.price} €
                        </small>
                      </button>
                    )
                  )}
                </div>

                {/* ==================================================
                    TAILLE PLUS PETITE
                ================================================== */}

                <div
                  style={{
                    marginTop: 18,
                    padding: "16px 18px",
                    borderRadius: 12,
                    border:
                      "1px solid rgba(255, 255, 255, 0.12)",
                  }}
                >
                  <label
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      cursor: "pointer",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={smallSize}
                      onChange={(e) =>
                        setSmallSize(
                          e.target.checked
                        )
                      }
                    />

                    <span>
                      Taille plus petite
                      <strong
                        style={{
                          marginLeft: 6,
                        }}
                      >
                        +10 €
                      </strong>
                    </span>
                  </label>

                  <p
                    className="muted"
                    style={{
                      margin:
                        "8px 0 0 28px",
                      fontSize: 13,
                    }}
                  >
                    NB : si tu souhaites
                    une taille plus petite,
                    un supplément de 10 €
                    est ajouté au tarif.
                  </p>
                </div>

                {/* ==================================================
                    MOTIF — NATTES COLLÉES UNIQUEMENT
                ================================================== */}

                {service ===
                  "Nattes collées" && (
                  <div
                    style={{
                      marginTop: 12,
                      padding: "16px 18px",
                      borderRadius: 12,
                      border:
                        "1px solid rgba(255, 255, 255, 0.12)",
                    }}
                  >
                    <label
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={motif}
                        onChange={(e) =>
                          setMotif(
                            e.target.checked
                          )
                        }
                      />

                      <span>
                        Ajouter un motif
                        <strong
                          style={{
                            marginLeft: 6,
                          }}
                        >
                          +10 €
                        </strong>
                      </span>
                    </label>

                    <p
                      className="muted"
                      style={{
                        margin:
                          "8px 0 0 28px",
                        fontSize: 13,
                      }}
                    >
                      Nattes collées à partir
                      de 30 € + 10 € avec motif.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* ==================================================
                3 — RÉCAPITULATIF
            ================================================== */}

            {service &&
              option &&
              price !== null && (
                <div
                  className="card"
                  style={{
                    marginTop: 18,
                  }}
                >
                  <p className="label">
                    3. RÉCAPITULATIF
                  </p>

                  <div
                    style={{
                      display: "flex",
                      justifyContent:
                        "space-between",
                      gap: 20,
                      alignItems:
                        "center",
                    }}
                  >
                    <div>
                      <h3
                        style={{
                          marginBottom: 5,
                        }}
                      >
                        {service}
                      </h3>

                      <p className="muted">
                        {option}

                        {smallSize && (
                          <>
                            <br />
                            Taille plus petite
                            <strong>
                              {" "}
                              (+10 €)
                            </strong>
                          </>
                        )}

                        {motif &&
                          service ===
                            "Nattes collées" && (
                            <>
                              <br />
                              Motif
                              <strong>
                                {" "}
                                (+10 €)
                              </strong>
                            </>
                          )}
                      </p>
                    </div>

                    <div
                      style={{
                        textAlign: "right",
                      }}
                    >
                      <p
                        style={{
                          fontSize: 24,
                          fontWeight: 700,
                          margin: 0,
                        }}
                      >
                        {price} €
                      </p>

                      <p
                        className="muted"
                        style={{
                          margin: 0,
                          fontSize: 13,
                        }}
                      >
                        Acompte :{" "}
                        {DEPOSIT} €
                      </p>
                    </div>
                  </div>
                </div>
              )}

            {/* ==================================================
                4 — DATE + HEURE
            ================================================== */}

            <div
              className="booking-grid"
              style={{
                marginTop: 18,
              }}
            >

              {/* DATES */}

              <div className="card">
                <p className="label">
                  4. CHOISIS LA DATE
                </p>

                <div className="grid grid2">
                  {days.map(
                    (d) => (
                      <button
                        type="button"
                        key={d.key}
                        className={
                          "btn " +
                          (date ===
                          d.key
                            ? "primary"
                            : "secondary")
                        }
                        onClick={() => {
                          setDate(
                            d.key
                          );

                          setTime("");

                          setErr("");
                        }}
                      >
                        {d.label}
                      </button>
                    )
                  )}
                </div>
              </div>

              {/* HEURES */}

              <div className="card">
                <p className="label">
                  5. CHOISIS L'HEURE
                </p>

                {loadingSlots &&
                slots.length === 0 ? (
                  <p className="muted">
                    Vérification des
                    disponibilités...
                  </p>
                ) : slots.length === 0 ? (
                  <p className="muted">
                    Aucun rendez-vous disponible
                    ce jour-là.
                  </p>
                ) : (
                  <div className="grid">
                    {slots.map(
                      (s) => (
                        <button
                          type="button"
                          disabled={
                            !s.available
                          }
                          className={
                            "time " +
                            (!s.available
                              ? "busy "
                              : "") +
                            (time ===
                            s.time
                              ? "chosen"
                              : "")
                          }
                          key={s.time}
                          onClick={() => {
                            setTime(
                              s.time
                            );

                            setErr("");
                          }}
                        >
                          <span>
                            {s.time}
                          </span>

                          <small>
                            {s.available
                              ? "Disponible"
                              : "Complet"}
                          </small>
                        </button>
                      )
                    )}
                  </div>
                )}

                {loadingSlots &&
                  slots.length > 0 && (
                    <p
                      className="muted"
                      style={{
                        marginTop: 10,
                        fontSize: 12,
                      }}
                    >
                      Mise à jour des
                      disponibilités...
                    </p>
                  )}
              </div>
            </div>

            {/* ==================================================
                INSTAGRAM
            ================================================== */}

            <div className="ig">
              <span>◎</span>

              <b>
                Réalisations en vidéo
              </b>

              <a
                href="https://www.instagram.com/Braid_by_joelle/"
                target="_blank"
                rel="noreferrer"
              >
                Voir sur Instagram →
              </a>
            </div>

            {/* ==================================================
                6 — INFORMATIONS CLIENTE
            ================================================== */}

            <div
              className="card"
              style={{
                marginTop: 18,
              }}
            >
              <p className="label">
                6. TES INFORMATIONS
              </p>

              <div className="grid grid2">

                <label>
                  Prénom *

                  <input
                    required
                    className="input"
                    value={name}
                    onChange={(e) =>
                      setName(
                        e.target.value
                      )
                    }
                    placeholder="Ton prénom"
                  />
                </label>

                <label>
                  Téléphone *

                  <input
                    required
                    className="input"
                    value={phone}
                    onChange={(e) =>
                      setPhone(
                        e.target.value
                      )
                    }
                    placeholder="06..."
                  />
                </label>

                <label>
                  Instagram

                  <input
                    className="input"
                    value={instagram}
                    onChange={(e) =>
                      setInstagram(
                        e.target.value
                      )
                    }
                    placeholder="@toncompte"
                  />
                </label>

              </div>

              {/* ==================================================
                  ERREUR
              ================================================== */}

              {err && (
                <p className="danger">
                  {err}
                </p>
              )}

              {/* ==================================================
                  RÉSUMÉ FINAL
              ================================================== */}

              {service &&
                option &&
                price !== null &&
                date &&
                time && (
                  <div
                    className="card"
                    style={{
                      marginTop: 18,
                    }}
                  >
                    <p className="label">
                      RÉSUMÉ
                    </p>

                    <p>
                      <b>
                        {service}
                      </b>
                      <br />
                      {option}

                      {smallSize && (
                        <>
                          <br />
                          Taille plus petite
                          {" "}
                          (+10 €)
                        </>
                      )}

                      {motif &&
                        service ===
                          "Nattes collées" && (
                          <>
                            <br />
                            Motif (+10 €)
                          </>
                        )}
                    </p>

                    <p>
                      📅{" "}
                      {days.find(
                        (d) =>
                          d.key ===
                          date
                      )?.label}
                      <br />
                      🕐 {time}
                    </p>

                    <hr />

                    <div
                      style={{
                        display:
                          "flex",
                        justifyContent:
                          "space-between",
                      }}
                    >
                      <span>
                        Prestation
                      </span>

                      <b>
                        {price} €
                      </b>
                    </div>

                    <div
                      style={{
                        display:
                          "flex",
                        justifyContent:
                          "space-between",
                        marginTop: 8,
                      }}
                    >
                      <span>
                        Acompte à payer
                      </span>

                      <b>
                        {DEPOSIT} €
                      </b>
                    </div>

                    <p
                      className="muted"
                      style={{
                        fontSize: 13,
                        marginTop: 12,
                      }}
                    >
                      Le rendez-vous sera
                      confirmé après
                      vérification de ton
                      acompte par Joelle.
                    </p>
                  </div>
                )}

              {/* ==================================================
                  POLITIQUES DE RÉSERVATION
              ================================================== */}

              <div
                style={{
                  marginTop: 18,
                  padding: "20px 18px",
                  borderRadius: 14,
                  background:
                    "rgba(255, 255, 255, 0.04)",
                  border:
                    "1px solid rgba(255, 255, 255, 0.12)",
                }}
              >
                <p
                  className="label"
                  style={{
                    marginBottom: 16,
                  }}
                >
                  POLITIQUES DE RÉSERVATION
                </p>

                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 14,
                  }}
                >

                  <p
                    style={{
                      margin: 0,
                      fontSize: 14,
                      lineHeight: 1.6,
                    }}
                  >
                    <strong>
                      Mèches :
                    </strong>{" "}
                    les mèches sont fournies
                    à la demande.
                  </p>

                  <p
                    style={{
                      margin: 0,
                      fontSize: 14,
                      lineHeight: 1.6,
                    }}
                  >
                    <strong>
                      Mèches apportées par la cliente :
                    </strong>{" "}
                    seules les mèches étirées
                    sont acceptées.
                  </p>

                  <p
                    style={{
                      margin: 0,
                      fontSize: 14,
                      lineHeight: 1.6,
                    }}
                  >
                    <strong>
                      Retard :
                    </strong>{" "}
                    en cas de retard, le
                    rendez-vous est automatiquement
                    annulé.
                  </p>

                  <p
                    style={{
                      margin: 0,
                      fontSize: 14,
                      lineHeight: 1.6,
                    }}
                  >
                    <strong>
                      Annulation :
                    </strong>{" "}
                    le rendez-vous peut être
                    annulé jusqu'à 48 heures
                    à l'avance.
                  </p>

                  <p
                    style={{
                      margin: 0,
                      fontSize: 14,
                      lineHeight: 1.6,
                    }}
                  >
                    <strong>
                      Acompte :
                    </strong>{" "}
                    l'acompte de {DEPOSIT} €
                    est non remboursable,
                    y compris en cas d'annulation
                    dans le délai autorisé.
                  </p>

                </div>
              </div>

              {/* ==================================================
                  BOUTON
              ================================================== */}

              <button
                type="submit"
                className="btn primary"
                style={{
                  width: "100%",
                  marginTop: 18,
                }}
                disabled={
                  processing ||
                  !service ||
                  !option ||
                  price === null ||
                  !date ||
                  !time ||
                  !name.trim() ||
                  !phone.trim()
                }
              >
                {processing
                  ? "Réservation..."
                  : "Réserver mon rendez-vous →"}
              </button>

            </div>
          </form>
        </div>
      </section>
    </>
  );
}