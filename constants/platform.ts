/**
 * Platform-level constants.
 * Commission and payment providers stay configurable — never hard-code live business rules only in UI.
 */

/** Suggested default commission rate (5%). Admin must be able to change this later. */
export const DEFAULT_PLATFORM_COMMISSION_RATE = 0.05;

/** Locales allowed in this rebuild */
export const SUPPORTED_LOCALES = ["ar", "en"] as const;

/** Max file size hints for future uploads (bytes). Not enforced yet. */
export const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
export const MAX_SHIPMENT_IMAGE_BYTES = 5 * 1024 * 1024;
