export interface AnnualEventDefinition {
  id: string;
  location: string;
  day: number;
  month: number; // 1-12 (Jan = 1, Dec = 12)
  monthName: string;
  venue: string;
  badge: string;
  isMain?: boolean;
}

export interface UpcomingEventItem extends AnnualEventDefinition {
  year: number;
  date: string;
}

export const ANNUAL_SHAMBALA_EVENTS: AnnualEventDefinition[] = [
  {
    id: 'erode',
    location: 'Erode',
    day: 26,
    month: 9,
    monthName: 'September',
    venue: 'Erode Regional Initiation Center',
    badge: 'ERODE SATSANG',
  },
  {
    id: 'trichy',
    location: 'Trichy',
    day: 10,
    month: 10,
    monthName: 'October',
    venue: 'Trichy Spiritual Awakening Center',
    badge: 'TRICHY SATSANG',
  },
  {
    id: 'ettimadai',
    location: 'Ettimadai',
    day: 24,
    month: 10,
    monthName: 'October',
    venue: 'Ettimadai Oneness Meditation Hall',
    badge: 'ETTIMADAI SATSANG',
  },
  {
    id: 'chennai',
    location: 'Chennai',
    day: 31,
    month: 10,
    monthName: 'October',
    venue: 'Chennai Shambala Sanctuary',
    badge: 'CHENNAI SATSANG',
  },
  {
    id: 'villupuram1',
    location: 'Villupuram',
    day: 14,
    month: 11,
    monthName: 'November',
    venue: 'Saraswathi School, Villupuram',
    badge: 'SARASWATHI SCHOOL',
  },
  {
    id: 'villupuram2',
    location: 'Villupuram',
    day: 21,
    month: 11,
    monthName: 'November',
    venue: 'Villupuram City Oneness Sanctuary',
    badge: 'VILLUPURAM SATSANG',
  },
  {
    id: 'karaikal',
    location: 'Karaikal',
    day: 28,
    month: 11,
    monthName: 'November',
    venue: 'Karaikal Shambala Meditation Center',
    badge: 'KARAIKAL SATSANG',
  },
  {
    id: 'puducherry',
    location: 'Puducherry',
    day: 12,
    month: 12,
    monthName: 'December',
    venue: 'Grand Oneness Shambala Sanctuary',
    badge: 'MAIN EVENT',
    isMain: true,
  },
];

function formatEventForYear(event: AnnualEventDefinition, year: number): UpcomingEventItem {
  return {
    ...event,
    year,
    date: `${event.day}, ${event.monthName} ${year}`,
  };
}

/**
 * Returns only the upcoming events for the current calendar year.
 * - An event remains visible through the end of its scheduled day (23:59:59).
 * - If e.g. 4 events have already passed this year, returns only the remaining 4 upcoming events.
 * - Once all 8 events in the current year have finished (after the final December event),
 *   automatically rolls over to the next year's cycle and returns all 8 events.
 */
export function getUpcomingShambalaEvents(now: Date = new Date()): UpcomingEventItem[] {
  const currentYear = now.getFullYear();

  const remainingThisYear = ANNUAL_SHAMBALA_EVENTS.filter((event) => {
    const eventEndOfDay = new Date(currentYear, event.month - 1, event.day, 23, 59, 59, 999);
    return eventEndOfDay >= now;
  });

  if (remainingThisYear.length > 0) {
    return remainingThisYear.map((event) => formatEventForYear(event, currentYear));
  }

  // All events for the current year have completed — roll over to the next year's cycle (all 8 events)
  const nextYear = currentYear + 1;
  return ANNUAL_SHAMBALA_EVENTS.map((event) => formatEventForYear(event, nextYear));
}
