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
];

const DEPOSIT = 15;

export default function Booking() {
  const r = useRouter();

  const [days, setDays] = useState<Day[]>([]);
  const [date, setDate] = useState("");
  const [slots, setSlots] = useState<Slot[]>([]);
  const [time, setTime] = useState("");

  const [service, setService] = useState("");
  const [option, setOption] = useState("");
  const [price, setPrice] = useState<number | null>(null);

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
   * CRÉER LES 14 PROCHAINS JOURS À PARTIR DU 7 SEPTEMBRE 2026
   * ============================================================
   */

  useEffect(() => {
    const result: Day[] = [];

    // Première date disponible à afficher
    const firstDate = new Date(2026, 8, 7); // 7 septembre 2026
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

    // Quand on change de prestation,
    // on remet obligatoirement la variante à zéro.
    setOption("");
    setPrice(null);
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

    setPrice(selectedOption?.price ?? null);
    setErr("");
  }

  /*
   * ============================================================
   * CRÉNEAUX DE SECOURS
   * ============================================================
   *
   * Ces horaires correspondent exactement aux règles du site :
   *
   * Lundi       : aucun
   * Mardi       : aucun
   * Mercredi    : 09:30 / 13:30 / 17:30
   * Jeudi       : 09:30 / 13:30 / 17:30
   * Vendredi    : 09:30 / 13:30 / 17:30
   * Samedi      : 09:30 / 13:30
   * Dimanche    : 09:30
   *
   * Les réservations commencent le 7 septembre 2026.
   * ============================================================
   */

  function getFallbackSlots(selectedDate: string): Slot[] {
    const d = new Date(`${selectedDate}T00:00:00`);

    const day = d.getDay();

    if (day === 1 || day === 2) {
      return [];
    }

    let fallback: string[];

    if (day === 6) {
      // Samedi
      fallback = ["09:30", "13:30"];
    } else if (day === 0) {
      // Dimanche
      fallback = ["09:30"];
    } else {
      // Mercredi, jeudi, vendredi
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

        /*
         * Si l'API ne répond pas, on utilise les mêmes règles
         * que le serveur au lieu d'afficher 17:30 partout.
         */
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
   * DATE LOCALE
   * ============================================================
   */

  function getTodayLocal() {
    const d = new Date();

    const year = d.getFullYear();

    const month = String(
      d.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
      d.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }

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

    /*
     * Vérification prestation
     */

    if (!service) {
      setErr("Choisis une prestation.");
      return;
    }

    /*
     * Vérification longueur / variante
     */

    if (!option) {
      setErr(
        "Choisis une longueur ou une variante."
      );
      return;
    }

    /*
     * Vérification prix
     */

    if (price === null) {
      setErr("Le prix n'a pas pu être déterminé.");
      return;
    }

    /*
     * Vérification date
     */

    if (!date) {
      setErr("Choisis une date.");
      return;
    }

    /*
     * Vérification heure
     */

    if (!time) {
      setErr("Choisis une heure.");
      return;
    }

    /*
     * Vérification prénom
     */

    if (!name.trim()) {
      setErr("Indique ton prénom.");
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

      /*
       * Redirection vers la page de réservation
       * et de paiement.
       */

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

            <p
              className="muted"
              style={{
                marginTop: 10,
                fontSize: 13,
              }}
            >
              Pour toute autre coiffure non présentée
              sur le site,{" "}
              <strong>
                DM-moi directement pour en discuter.
              </strong>
            </p>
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