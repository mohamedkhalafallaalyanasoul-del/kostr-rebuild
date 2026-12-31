/**
 * Shared domain types for KOSTR.
 * These will grow with each development phase.
 * Do not invent runtime behavior here — types only.
 */

import type { Locale } from "@/lib/locales";

export type { Locale };

/** User roles supported by the platform */
export type UserRole = "sender" | "traveler" | "admin" | "agency";

/** High-level status values used across entities */
export type TripStatus =
  | "draft"
  | "published"
  | "fully_booked"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "expired";

export type ShipmentStatus =
  | "draft"
  | "open"
  | "matching"
  | "pending_acceptance"
  | "accepted"
  | "booked"
  | "ready_for_handover"
  | "handed_over"
  | "in_transit"
  | "arrived"
  | "ready_for_delivery"
  | "delivered"
  | "completed"
  | "cancelled"
  | "disputed";

export type BookingStatus =
  | "pending"
  | "awaiting_payment"
  | "confirmed"
  | "ready_for_handover"
  | "in_progress"
  | "delivered"
  | "completed"
  | "cancelled"
  | "disputed"
  | "refunded";

export type VerificationStatus =
  | "not_submitted"
  | "pending"
  | "approved"
  | "rejected"
  | "requires_resubmission";
