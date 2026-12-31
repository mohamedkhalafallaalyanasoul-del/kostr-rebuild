import { describe, expect, it } from "vitest";
import { findRankedMatches, type MatchShipment, type MatchTrip } from "./matching";

const shipment: MatchShipment = {
  id: "shipment-1",
  origin_country: "Uganda",
  origin_city: "Kampala",
  destination_country: "Kenya",
  destination_city: "Nairobi",
  requested_handover_at: "2027-01-02T00:00:00.000Z",
  weight_kg: 8,
  item_category: "Documents"
};

const trip = (overrides: Partial<MatchTrip> = {}): MatchTrip => ({
  id: "trip-1",
  origin_country: "uganda",
  origin_city: "KAMPALA",
  destination_country: "Kenya",
  destination_city: "Nairobi",
  departure_at: "2027-01-03T10:00:00.000Z",
  capacity_kg: 20,
  booked_kg: 4,
  price_per_kg: 5,
  currency_code: "USD",
  traveler_id: "traveler-1",
  ...overrides
});

describe("findRankedMatches", () => {
  const now = new Date("2027-01-01T00:00:00.000Z");

  it("matches route case-insensitively when capacity and timing fit", () => {
    const matches = findRankedMatches([shipment], [trip()], "sender-1", now);
    expect(matches).toHaveLength(1);
    expect(matches[0].availableKg).toBe(16);
  });

  it("excludes insufficient capacity, wrong route, and early departures", () => {
    const matches = findRankedMatches([shipment], [
      trip({ id: "too-small", capacity_kg: 10, booked_kg: 3 }),
      trip({ id: "wrong-route", destination_city: "Mombasa" }),
      trip({ id: "too-early", departure_at: "2027-01-01T12:00:00.000Z" })
    ], "sender-1", now);
    expect(matches).toHaveLength(0);
  });

  it("never recommends the sender's own trip or a departed trip", () => {
    const matches = findRankedMatches([shipment], [
      trip({ id: "self", traveler_id: "sender-1" }),
      trip({ id: "departed", departure_at: "2026-12-31T23:59:00.000Z" })
    ], "sender-1", now);
    expect(matches).toHaveLength(0);
  });

  it("ranks lower price first and then earlier departure", () => {
    const matches = findRankedMatches([shipment], [
      trip({ id: "later", price_per_kg: 4, departure_at: "2027-01-04T10:00:00.000Z" }),
      trip({ id: "earlier", price_per_kg: 4, departure_at: "2027-01-03T10:00:00.000Z" }),
      trip({ id: "expensive", price_per_kg: 7 })
    ], "sender-1", now);
    expect(matches.map((match) => match.trip.id)).toEqual(["earlier", "later", "expensive"]);
  });

  it("excludes invalid handover dates instead of returning unreliable matches", () => {
    const matches = findRankedMatches([
      { ...shipment, requested_handover_at: "not-a-date" }
    ], [trip()], "sender-1", now);
    expect(matches).toHaveLength(0);
  });
});
