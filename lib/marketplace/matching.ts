export type MatchShipment = {
  id: string;
  origin_country: string;
  origin_city: string;
  destination_country: string;
  destination_city: string;
  requested_handover_at: string | null;
  weight_kg: number;
  item_category: string;
};

export type MatchTrip = {
  id: string;
  origin_country: string;
  origin_city: string;
  destination_country: string;
  destination_city: string;
  departure_at: string;
  capacity_kg: number;
  booked_kg: number;
  price_per_kg: number;
  currency_code: string;
  traveler_id: string;
};

export type RankedMatch = {
  shipment: MatchShipment;
  trip: MatchTrip;
  availableKg: number;
};

function normalize(value: string): string {
  return value.trim().toLocaleLowerCase();
}

function sameRoute(shipment: MatchShipment, trip: MatchTrip): boolean {
  return normalize(shipment.origin_country) === normalize(trip.origin_country) &&
    normalize(shipment.origin_city) === normalize(trip.origin_city) &&
    normalize(shipment.destination_country) === normalize(trip.destination_country) &&
    normalize(shipment.destination_city) === normalize(trip.destination_city);
}

/** Return exact, capacity-safe matches ranked by lowest price, then earliest departure. */
export function findRankedMatches(
  shipments: readonly MatchShipment[],
  trips: readonly MatchTrip[],
  currentUserId: string,
  now = new Date()
): RankedMatch[] {
  const matches: RankedMatch[] = [];
  const nowMs = now.getTime();

  for (const shipment of shipments) {
    const requestedAt = shipment.requested_handover_at
      ? new Date(shipment.requested_handover_at).getTime()
      : null;
    if (!Number.isFinite(Number(shipment.weight_kg)) || Number(shipment.weight_kg) <= 0 ||
        (requestedAt !== null && !Number.isFinite(requestedAt))) continue;

    for (const trip of trips) {
      const departureAt = new Date(trip.departure_at).getTime();
      const availableKg = Number(trip.capacity_kg) - Number(trip.booked_kg);
      if (trip.traveler_id === currentUserId || !sameRoute(shipment, trip) ||
          !Number.isFinite(departureAt) || departureAt <= nowMs ||
          !Number.isFinite(availableKg) || availableKg < Number(shipment.weight_kg) ||
          (requestedAt !== null && departureAt < requestedAt)) continue;
      matches.push({ shipment, trip, availableKg });
    }
  }

  return matches.sort((a, b) => {
    const priceDifference = Number(a.trip.price_per_kg) - Number(b.trip.price_per_kg);
    if (Number.isFinite(priceDifference) && priceDifference !== 0) return priceDifference;
    return new Date(a.trip.departure_at).getTime() - new Date(b.trip.departure_at).getTime();
  });
}
