"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Slot = {
  time: string;
  available: boolean;
};

type Day = {
  key: string;
  label: string;
};

type Service = {
  name: string;
  price: number;
};

type NailOption = {
  name: string;
  price: number;
  label: string;
};

const SERVICES: Service[] = [
  {
    name: "Gel X / Pose américaine",
    price: 40,
  },
  {
    name: "Gainage",
    price: 45,
  },
  {
    name: "Semi-permanent",
    price: 35,
  },
  {
    name: "Dépose seule",
    price: 20,
  },
  {
    name: "Dépose + prestation",
    price: 15,
  },
];

const NAIL_OPTIONS: NailOption[] = [
  {
    name: "Aucune",
    price: 0,
    label: "Aucune option",
  },
  {
    name: "French",
    price: 10,
    label: "French · +10 €",
  },
  {
    name: "Babyboomer",
    price: 10,
    label: "Babyboomer · +10 €",
  },
  {
    name: "Effet chrome",
    price: 5,
    label: "Effet chrome · +5 €",
  },
  {
    name: "Stickers",
    price: 5,
    label: "Stickers · à partir de 5 €",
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
  const [option, setOption] = useState("Aucune");

  const [price, setPrice] = useState<number | null>(null);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [instagram, setInstagram] = useState("");

  const [err, setErr] = useState("");
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [processing, setProcessing] = useState(false);

  const selectedService =
    SERVICES.find(
      (item) => item.name === service
    );

  const selectedOption =
    NAIL_OPTIONS.find(
      (item) => item.name === option
    );

  /* ============================================================
     CALCUL DU PRIX
     ============================================================ */

  useEffect(() => {
    if (!selectedService) {
      setPrice(null);
      return;
    }

    const optionPrice =
      selectedOption?.price ?? 0;

    setPrice(
      selectedService.price + optionPrice
    );
  }, [
    selectedService,
    selectedOption,
  ]);

  /* ============================================================
     DATES
     ============================================================ */

  useEffect(() => {
    const result: Day[] = [];

    const firstDate =
      new Date(2026, 8, 7);

    firstDate.setHours(
      0,
      0,
      0,
      0
    );

    let currentDate =
      new Date(firstDate);

    while (result.length < 14) {
      const day =
        currentDate.getDay();

      // Dimanche fermé
      if (day !== 0) {
        const year =
          currentDate.getFullYear();

        const month =
          String(
            currentDate.getMonth() + 1
          ).padStart(2, "0");

        const dayNumber =
          String(
            currentDate.getDate()
          ).padStart(2, "0");

        const key =
          `${year}-${month}-${dayNumber}`;

        result.push({
          key,
          label:
            currentDate.toLocaleDateString(
              "fr-FR",
              {
                weekday: "short",
                day: "numeric",
                month: "short",
              }
            ),
        });
      }

      currentDate.setDate(
        currentDate.getDate() + 1
      );
    }

    setDays(result);

    if (result.length > 0) {
      setDate(result[0].key);
    }
  }, []);

  /* ============================================================
     CHOIX PRESTATION
     ============================================================ */

  function chooseService(
    serviceName: string
  ) {
    setService(serviceName);
    setOption("Aucune");
    setErr("");
  }

  /* ============================================================
     CHOIX OPTION
     ============================================================ */

  function chooseOption(
    optionName: string
  ) {
    setOption(optionName);
    setErr("");
  }

  /* ============================================================
     FALLBACK CRÉNEAUX
     ============================================================ */

  function getFallbackSlots(
    selectedDate: string
  ): Slot[] {
    const d =
      new Date(
        `${selectedDate}T00:00:00`
      );

    const day =
      d.getDay();

    // Dimanche fermé
    if (day === 0) {
      return [];
    }

    const fallback = [
      "10:00",
      "13:00",
      "16:00",
      "19:00",
    ];

    return fallback.map(
      (slotTime) => ({
        time: slotTime,
        available: true,
      })
    );
  }

  /* ============================================================
     CHARGEMENT DES CRÉNEAUX
     ============================================================ */

  const loadSlots =
    useCallback(
      async (
        selectedDate: string
      ) => {
        if (!selectedDate) {
          return;
        }

        setLoadingSlots(true);

        try {
          const response =
            await fetch(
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

          const data: Slot[] =
            await response.json();

          setSlots(data);

          setTime(
            (currentTime) => {
              if (!currentTime) {
                return "";
              }

              const currentSlot =
                data.find(
                  (slot) =>
                    slot.time ===
                    currentTime
                );

              if (
                !currentSlot ||
                !currentSlot.available
              ) {
                return "";
              }

              return currentTime;
            }
          );

          setErr("");
        } catch (error) {
          console.error(
            "Erreur chargement créneaux :",
            error
          );

          const fallback =
            getFallbackSlots(
              selectedDate
            );

          setSlots(fallback);

          setTime(
            (currentTime) => {
              const currentSlot =
                fallback.find(
                  (slot) =>
                    slot.time ===
                    currentTime
                );

              if (!currentSlot) {
                return "";
              }

              return currentTime;
            }
          );
        } finally {
          setLoadingSlots(false);
        }
      },
      []
    );

  /* ============================================================
     ACTUALISATION AUTOMATIQUE
     ============================================================ */

  useEffect(() => {
    if (!date) {
      return;
    }

    loadSlots(date);

    const interval =
      setInterval(() => {
        loadSlots(date);
      }, 5000);

    const handleVisibilityChange =
      () => {
        if (
          document.visibilityState ===
          "visible"
        ) {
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
  }, [
    date,
    loadSlots,
  ]);

  /* ============================================================
     RÉSERVATION
     ============================================================ */

  async function go(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    setErr("");

    if (!service) {
      setErr(
        "Choisis une prestation."
      );
      return;
    }

    if (!date) {
      setErr(
        "Choisis une date."
      );
      return;
    }

    if (!time) {
      setErr(
        "Choisis une heure."
      );
      return;
    }

    if (!name.trim()) {
      setErr(
        "Indique ton prénom."
      );
      return;
    }

    if (!phone.trim()) {
      setErr(
        "Indique ton numéro de téléphone."
      );
      return;
    }

    if (price === null) {
      setErr(
        "Le prix n'a pas pu être déterminé."
      );
      return;
    }

    setProcessing(true);

    try {
      /* ========================================================
         VÉRIFICATION DU CRÉNEAU
         ======================================================== */

      const checkResponse =
        await fetch(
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

        const selectedSlot =
          freshSlots.find(
            (slot) =>
              slot.time === time
          );

        if (
          !selectedSlot ||
          !selectedSlot.available
        ) {
          setTime("");

          setSlots(
            freshSlots
          );

          setErr(
            "Ce créneau vient d'être pris. Choisis-en un autre."
          );

          setProcessing(false);
          return;
        }
      }

      /* ========================================================
         CRÉATION RÉSERVATION
         ======================================================== */

      const response =
        await fetch(
          "/api/bookings",
          {
            method: "POST",

            headers: {
              "Content-Type":
                "application/json",
            },

            cache: "no-store",

            body:
              JSON.stringify({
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
        await response
          .json()
          .catch(
            () => ({})
          );

      if (!response.ok) {
        setErr(
          data?.error ||
            "Impossible d'enregistrer la réservation. Réessaie dans quelques secondes."
        );

        await loadSlots(
          date
        );

        setProcessing(false);
        return;
      }

      if (!data?.id) {
        setErr(
          "La réservation a été créée mais aucun identifiant n'a été reçu."
        );

        await loadSlots(
          date
        );

        setProcessing(false);
        return;
      }

      r.push(
        `/booking/${data.id}`
      );
    } catch (error) {
      console.error(
        error
      );

      setErr(
        "Une erreur de connexion est survenue. Réessaie."
      );

      await loadSlots(
        date
      );

      setProcessing(false);
    }
  }

  /* ============================================================
     AFFICHAGE
     ============================================================ */

  return (
    <>
      <header className="nav">
        <a
          className="brand"
          href="/"
        >
          Louna{" "}
          <i>Briot</i>
        </a>

        <Link href="/">
          Accueil
        </Link>
      </header>

      <section className="booking">
        <div className="container">

          {/* ====================================================
              TITRE
          ==================================================== */}

          <div className="section-title">

            <p className="eyebrow">
              RÉSERVATION
            </p>

            <h2>
              Réserve ton rendez-vous.
            </h2>

            <p className="muted">
              Choisis ta prestation,
              tes options et ton
              créneau.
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
                DÉJÀ UNE
                RÉSERVATION ?
              </p>

              <p
                className="muted"
                style={{
                  marginBottom: 14,
                }}
              >
                Retrouve ton
                rendez-vous avec
                le numéro de
                téléphone utilisé
                lors de ta
                réservation.
              </p>

              <Link
                href="/booking/retrouver"
                className="btn secondary"
                style={{
                  display:
                    "inline-block",
                  textDecoration:
                    "none",
                }}
              >
                🔎 Retrouver ma
                réservation →
              </Link>

            </div>

          </div>


          <form onSubmit={go}>

            {/* ==================================================
                1 — PRESTATION
            ================================================== */}

            <div className="card">

              <p className="label">
                1. CHOISIS TA
                PRESTATION
              </p>

              <div className="grid grid2">

                {SERVICES.map(
                  (item) => (
                    <button
                      key={
                        item.name
                      }
                      type="button"
                      className={
                        "btn " +
                        (
                          service ===
                          item.name
                            ? "primary"
                            : "secondary"
                        )
                      }
                      onClick={() =>
                        chooseService(
                          item.name
                        )
                      }
                    >

                      <span>
                        {item.name}
                      </span>

                      <span>
                        {item.price} €
                      </span>

                    </button>
                  )
                )}

              </div>

            </div>


            {/* ==================================================
                2 — OPTIONS NAIL ART
            ================================================== */}

            {service && (
              <div
                className="card"
                style={{
                  marginTop: 18,
                }}
              >

                <p className="label">
                  2. CHOISIS TON
                  NAIL ART
                </p>

                <p className="muted">
                  {service}
                </p>

                <div className="grid">

                  {NAIL_OPTIONS.map(
                    (item) => (
                      <button
                        key={
                          item.name
                        }
                        type="button"
                        className={
                          "time " +
                          (
                            option ===
                            item.name
                              ? "chosen"
                              : ""
                          )
                        }
                        onClick={() =>
                          chooseOption(
                            item.name
                          )
                        }
                      >

                        <span>
                          {item.label}
                        </span>

                        <small>
                          {item.price ===
                          0
                            ? "Inclus"
                            : `+${item.price} €`}
                        </small>

                      </button>
                    )
                  )}

                </div>

                {/* ==================================================
                    DESIGN SUR DEVIS
                ================================================== */}

                <div
                  style={{
                    marginTop: 16,
                    padding:
                      "14px 18px",
                    borderRadius: 12,
                    background:
                      "rgba(255, 255, 255, 0.04)",
                    border:
                      "1px solid rgba(255, 255, 255, 0.12)",
                  }}
                >

                  <p
                    className="muted"
                    style={{
                      margin: 0,
                      fontSize: 13,
                      lineHeight: 1.6,
                    }}
                  >
                    <strong>
                      Design personnalisé :
                    </strong>{" "}
                    sur devis.
                    Pour un design
                    particulier,
                    contacte Louna
                    directement avant
                    de réserver.
                  </p>

                </div>

              </div>
            )}


            {/* ==================================================
                3 — RÉCAPITULATIF
            ================================================== */}

            {service &&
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
                      display:
                        "flex",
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
                        {option ===
                        "Aucune"
                          ? "Sans option Nail Art"
                          : option}
                      </p>

                    </div>

                    <div
                      style={{
                        textAlign:
                          "right",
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
                        Acompte :
                        {" "}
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

              {/* ==================================================
                  DATE
              ================================================== */}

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
                          (
                            date ===
                            d.key
                              ? "primary"
                              : "secondary"
                          )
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


              {/* ==================================================
                  HEURE
              ================================================== */}

              <div className="card">

                <p className="label">
                  5. CHOISIS L'HEURE
                </p>

                {loadingSlots &&
                slots.length ===
                  0 ? (
                  <p className="muted">
                    Vérification
                    des
                    disponibilités...
                  </p>
                ) : slots.length ===
                  0 ? (
                  <p className="muted">
                    Aucun
                    rendez-vous
                    disponible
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
                            (
                              !s.available
                                ? "busy "
                                : ""
                            ) +
                            (
                              time ===
                              s.time
                                ? "chosen"
                                : ""
                            )
                          }
                          key={
                            s.time
                          }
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

              </div>

            </div>


            {/* ==================================================
                INSTAGRAM
            ================================================== */}

            <div className="ig">

              <span>
                ◎
              </span>

              <b>
                Voir les
                réalisations
              </b>

              <a
                href="https://www.instagram.com/louna.briot/"
                target="_blank"
                rel="noreferrer"
              >
                Voir sur
                Instagram →
              </a>

            </div>


            {/* ==================================================
                6 — INFORMATIONS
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

                      {option ===
                      "Aucune"
                        ? "Sans option Nail Art"
                        : option}
                    </p>

                    <p>
                      📅{" "}
                      {
                        days.find(
                          (d) =>
                            d.key ===
                            date
                        )?.label
                      }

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
                        Acompte à
                        payer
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
                      Le rendez-vous
                      sera confirmé
                      après
                      vérification
                      de ton acompte
                      par Louna.
                    </p>

                  </div>
                )}


              {/* ==================================================
                  POLITIQUES
              ================================================== */}

              <div
                style={{
                  marginTop: 18,
                  padding:
                    "20px 18px",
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
                  POLITIQUES DE
                  RÉSERVATION
                </p>

                <div
                  style={{
                    display:
                      "flex",
                    flexDirection:
                      "column",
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
                      Retard :
                    </strong>{" "}
                    merci de prévenir
                    Louna en cas de
                    retard afin de
                    préserver
                    l'organisation
                    des rendez-vous.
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
                    merci de prévenir
                    Louna le plus tôt
                    possible en cas
                    d'empêchement.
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
                    l'acompte de{" "}
                    {DEPOSIT} €
                    est demandé pour
                    confirmer le
                    rendez-vous.
                  </p>

                  <p
                    style={{
                      margin: 0,
                      fontSize: 14,
                      lineHeight: 1.6,
                    }}
                  >
                    <strong>
                      Nail Art :
                    </strong>{" "}
                    les designs
                    personnalisés sont
                    réalisés sur devis.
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