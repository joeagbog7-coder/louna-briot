// lib/datetime.ts

const PARIS_TIMEZONE = "Europe/Paris";

/**
 * Transforme une date + heure locale de Rennes/Paris
 * en véritable objet Date.
 *
 * Exemple :
 * 2026-09-09 + 09:30
 * devient l'instant correspondant à 09:30 à Paris.
 */
export function parisLocalToDate(
  date: string,
  time: string
): Date {
  const [year, month, day] = date
    .split("-")
    .map(Number);

  const [hours, minutes] = time
    .split(":")
    .map(Number);

  if (
    !year ||
    !month ||
    !day ||
    Number.isNaN(hours) ||
    Number.isNaN(minutes)
  ) {
    throw new Error(
      "Date ou heure invalide."
    );
  }

  // Première estimation.
  const guess = new Date(
    Date.UTC(
      year,
      month - 1,
      day,
      hours,
      minutes,
      0,
      0
    )
  );

  // On récupère l'heure que cette estimation
  // représente à Paris.
  const parts = new Intl.DateTimeFormat(
    "en-US",
    {
      timeZone: PARIS_TIMEZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }
  ).formatToParts(guess);

  const values: Record<string, string> = {};

  for (const part of parts) {
    values[part.type] = part.value;
  }

  const parisAsUtc = Date.UTC(
    Number(values.year),
    Number(values.month) - 1,
    Number(values.day),
    Number(values.hour),
    Number(values.minute),
    Number(values.second)
  );

  const wantedAsUtc = Date.UTC(
    year,
    month - 1,
    day,
    hours,
    minutes,
    0,
    0
  );

  const offset =
    parisAsUtc - wantedAsUtc;

  return new Date(
    wantedAsUtc - offset
  );
}

/**
 * Transforme un Date en heure locale Paris.
 */
export function formatParisTime(
  date: Date
): string {
  return new Intl.DateTimeFormat(
    "fr-FR",
    {
      timeZone: PARIS_TIMEZONE,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }
  ).format(date);
}

/**
 * Transforme un Date en date locale Paris.
 */
export function formatParisDate(
  date: Date
): string {
  const parts = new Intl.DateTimeFormat(
    "en-CA",
    {
      timeZone: PARIS_TIMEZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }
  ).formatToParts(date);

  const values: Record<string, string> = {};

  for (const part of parts) {
    values[part.type] = part.value;
  }

  return `${values.year}-${values.month}-${values.day}`;
}