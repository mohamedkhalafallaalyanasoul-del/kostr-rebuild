"use server";

import { redirect } from "next/navigation";
import { randomUUID } from "node:crypto";
import { createServerSupabase } from "@/lib/supabase/server";

function value(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function validText(input: string, max = 120): boolean {
  return input.length > 0 && input.length <= max;
}

function parseUtcDateTime(input: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(input)) return new Date(Number.NaN);
  const date = new Date(`${input}:00Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 16) !== input) {
    return new Date(Number.NaN);
  }
  return date;
}

function validHttpsUrl(input: string): boolean {
  try {
    const url = new URL(input);
    return url.protocol === "https:" && Boolean(url.hostname) &&
      !url.username && !url.password;
  } catch {
    return false;
  }
}

function validDate(input: string): boolean {
  const date = parseUtcDateTime(input);
  return Number.isFinite(date.getTime()) && date.getTime() > Date.now();
}

function validOptionalDate(input: string): boolean {
  return !input || Number.isFinite(parseUtcDateTime(input).getTime());
}

function validOptionalFutureDate(input: string): boolean {
  if (!input) return true;
  const date = parseUtcDateTime(input);
  return Number.isFinite(date.getTime()) && date.getTime() > Date.now();
}

export async function createTripAction(formData: FormData): Promise<void> {
  const originCountry = value(formData, "originCountry");
  const originCity = value(formData, "originCity");
  const destinationCountry = value(formData, "destinationCountry");
  const destinationCity = value(formData, "destinationCity");
  const departureAt = value(formData, "departureAt");
  const arrivalAt = value(formData, "arrivalAt");
  const capacityKg = Number(value(formData, "capacityKg"));
  const pricePerKg = Number(value(formData, "pricePerKg"));
  const currencyCode = value(formData, "currencyCode").toUpperCase();
  const notes = value(formData, "notes");

  if (
    ![originCountry, originCity, destinationCountry, destinationCity].every((v) => validText(v)) ||
    (originCountry === destinationCountry && originCity === destinationCity) ||
    !validDate(departureAt) ||
    !validOptionalDate(arrivalAt) ||
    (arrivalAt && parseUtcDateTime(arrivalAt).getTime() < parseUtcDateTime(departureAt).getTime()) ||
    !Number.isFinite(capacityKg) || capacityKg <= 0 || capacityKg > 1000 ||
    !Number.isFinite(pricePerKg) || pricePerKg < 0 ||
    !/^[A-Z]{3}$/.test(currencyCode) ||
    notes.length > 1000
  ) redirect("/trips/new?error=invalid");

  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { error: roleError } = await supabase.rpc("set_my_marketplace_role", { p_role: "traveler" });
  if (roleError) redirect("/trips/new?error=role");

  const { data, error } = await supabase.from("trips").insert({
    traveler_id: user.id,
    origin_country: originCountry,
    origin_city: originCity,
    destination_country: destinationCountry,
    destination_city: destinationCity,
    departure_at: parseUtcDateTime(departureAt).toISOString(),
    arrival_at: arrivalAt ? parseUtcDateTime(arrivalAt).toISOString() : null,
    capacity_kg: capacityKg,
    price_per_kg: pricePerKg,
    currency_code: currencyCode,
    notes: notes || null
  }).select("id").single();

  if (error || !data) redirect("/trips/new?error=create");
  const { error: publishError } = await supabase.rpc("publish_trip", { p_trip_id: data.id });
  if (publishError) redirect("/trips/new?error=publish");
  redirect("/dashboard?created=trip");
}

export async function createShipmentAction(formData: FormData): Promise<void> {
  const originCountry = value(formData, "originCountry");
  const originCity = value(formData, "originCity");
  const destinationCountry = value(formData, "destinationCountry");
  const destinationCity = value(formData, "destinationCity");
  const requestedHandoverAt = value(formData, "requestedHandoverAt");
  const weightKg = Number(value(formData, "weightKg"));
  const itemCategory = value(formData, "itemCategory");
  const itemDescription = value(formData, "itemDescription");
  const declaredValueInput = value(formData, "declaredValue");
  const declaredValue = declaredValueInput ? Number(declaredValueInput) : null;
  const currencyCode = value(formData, "currencyCode").toUpperCase();
  const confirmContentsKnown = formData.get("confirmContentsKnown") === "on";

  if (
    !confirmContentsKnown ||
    ![originCountry, originCity, destinationCountry, destinationCity, itemCategory, itemDescription].every((v) => validText(v, 500)) ||
    (originCountry === destinationCountry && originCity === destinationCity) ||
    !validOptionalFutureDate(requestedHandoverAt) ||
    !Number.isFinite(weightKg) || weightKg <= 0 || weightKg > 500 ||
    (declaredValue !== null && (!Number.isFinite(declaredValue) || declaredValue < 0)) ||
    !/^[A-Z]{3}$/.test(currencyCode)
  ) redirect("/shipments/new?error=invalid");

  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { error: roleError } = await supabase.rpc("set_my_marketplace_role", { p_role: "sender" });
  if (roleError) redirect("/shipments/new?error=role");

  const { data, error } = await supabase.from("shipments").insert({
    sender_id: user.id,
    origin_country: originCountry,
    origin_city: originCity,
    destination_country: destinationCountry,
    destination_city: destinationCity,
    requested_handover_at: requestedHandoverAt ? parseUtcDateTime(requestedHandoverAt).toISOString() : null,
    weight_kg: weightKg,
    item_category: itemCategory,
    item_description: itemDescription,
    declared_value: declaredValue,
    currency_code: currencyCode
  }).select("id").single();

  if (error || !data) redirect("/shipments/new?error=create");
  const { error: publishError } = await supabase.rpc("publish_shipment", { p_shipment_id: data.id });
  if (publishError) redirect("/shipments/new?error=publish");
  redirect("/dashboard?created=shipment_pending");
}


export async function createShipmentRequestAction(formData: FormData): Promise<void> {
  const shipmentId = value(formData, "shipmentId");
  const tripId = value(formData, "tripId");
  const message = value(formData, "message");
  if (!/^[0-9a-f-]{36}$/i.test(shipmentId) || !/^[0-9a-f-]{36}$/i.test(tripId) || message.length > 1000) {
    redirect("/trips?error=invalid");
  }
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { error: roleError } = await supabase.rpc("set_my_marketplace_role", { p_role: "sender" });
  if (roleError) redirect("/trips?error=role");
  const { error } = await supabase.from("shipment_requests").insert({
    shipment_id: shipmentId,
    trip_id: tripId,
    sender_id: user.id,
    message: message || null
  });
  if (error) redirect("/trips?error=request");
  redirect("/requests?created=request");
}

export async function createOfferAction(formData: FormData): Promise<void> {
  const requestId = value(formData, "requestId");
  const amount = Number(value(formData, "amount"));
  const message = value(formData, "message");
  if (!/^[0-9a-f-]{36}$/i.test(requestId) || !Number.isFinite(amount) || amount < 0 || amount > 100000000 || message.length > 1000) {
    redirect("/requests?error=invalid");
  }
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { error: roleError } = await supabase.rpc("set_my_marketplace_role", { p_role: "traveler" });
  if (roleError) redirect("/requests?error=role");

  const { data: request } = await supabase
    .from("shipment_requests")
    .select("id, shipment_id, trip_id, shipments(weight_kg), trips(currency_code)")
    .eq("id", requestId)
    .single();
  if (!request) redirect("/requests?error=notfound");

  const shipment = request.shipments as unknown as { weight_kg: number } | null;
  const trip = request.trips as unknown as { currency_code: string } | null;
  if (!shipment || !trip) redirect("/requests?error=notfound");

  const { error } = await supabase.from("offers").insert({
    request_id: requestId,
    traveler_id: user.id,
    amount,
    currency_code: trip.currency_code,
    weight_kg: shipment.weight_kg,
    message: message || null
  });
  if (error) redirect("/requests?error=offer");
  redirect("/requests?created=offer");
}

export async function withdrawOfferAction(formData: FormData): Promise<void> {
  const offerId = value(formData, "offerId");
  if (!/^[0-9a-f-]{36}$/i.test(offerId)) redirect("/requests?error=invalid");
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { error } = await supabase.rpc("withdraw_pending_offer", { p_offer_id: offerId });
  if (error) redirect("/requests?error=withdraw");
  redirect("/requests?created=withdrawn");
}

export async function acceptOfferAction(formData: FormData): Promise<void> {
  const offerId = value(formData, "offerId");
  if (!/^[0-9a-f-]{36}$/i.test(offerId)) redirect("/requests?error=invalid");
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data, error } = await supabase.rpc("accept_offer_and_book", { p_offer_id: offerId });
  if (error || !data) redirect("/requests?error=accept");
  redirect("/requests?created=booking");
}


export async function sendMessageAction(formData: FormData): Promise<void> {
  const conversationId = value(formData, "conversationId");
  const body = value(formData, "body");
  if (!/^[0-9a-f-]{36}$/i.test(conversationId) || body.length < 1 || body.length > 5000) {
    redirect("/messages?error=invalid");
  }
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { error } = await supabase.from("messages").insert({
    conversation_id: conversationId,
    sender_id: user.id,
    body
  });
  if (error) redirect("/messages?error=send");
  redirect(`/messages/${conversationId}`);
}

export async function markNotificationReadAction(formData: FormData): Promise<void> {
  const notificationId = value(formData, "notificationId");
  if (!/^[0-9a-f-]{36}$/i.test(notificationId)) redirect("/notifications?error=invalid");
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { error } = await supabase.from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", notificationId);
  if (error) redirect("/notifications?error=update");
  redirect("/notifications");
}


export async function updateProfileAction(formData: FormData): Promise<void> {
  const fullName = value(formData, "fullName");
  const phone = value(formData, "phone");
  const countryCode = value(formData, "countryCode").toUpperCase();
  const city = value(formData, "city");
  const preferredLocale = value(formData, "preferredLocale");
  const bio = value(formData, "bio");
  if (
    fullName.length < 2 || fullName.length > 120 ||
    phone.length > 32 || (phone && !/^[0-9+ ()-]{6,32}$/.test(phone)) ||
    countryCode.length > 2 || (countryCode && !/^[A-Z]{2}$/.test(countryCode)) ||
    city.length > 120 || (preferredLocale !== "ar" && preferredLocale !== "en") || bio.length > 1000
  ) redirect("/profile?error=invalid");
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { error } = await supabase.from("profiles").update({
    full_name: fullName,
    phone: phone || null,
    country_code: countryCode || null,
    city: city || null,
    preferred_locale: preferredLocale,
    bio: bio || null
  }).eq("id", user.id);
  if (error) redirect("/profile?error=save");
  redirect("/profile?saved=1");
}


const allowedDocumentTypes = new Set(["passport", "national_id", "residence_permit", "other"]);
const allowedEvidenceTypes = new Set(["image/jpeg", "image/png", "application/pdf"]);
const maxPrivateUploadBytes = 10 * 1024 * 1024;

async function hasAllowedFileSignature(file: File): Promise<boolean> {
  const bytes = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  if (file.type === "application/pdf") {
    return bytes.length >= 5 && bytes[0] === 0x25 && bytes[1] === 0x50 &&
      bytes[2] === 0x44 && bytes[3] === 0x46 && bytes[4] === 0x2d;
  }
  if (file.type === "image/png") {
    return bytes.length >= 8 &&
      bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
      bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a;
  }
  if (file.type === "image/jpeg") {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  return false;
}

export async function submitVerificationAction(formData: FormData): Promise<void> {
  const documentType = value(formData, "documentType");
  const file = formData.get("document");
  if (!allowedDocumentTypes.has(documentType) || !(file instanceof File) ||
      file.size <= 0 || file.size > maxPrivateUploadBytes ||
      !allowedEvidenceTypes.has(file.type) || !await hasAllowedFileSignature(file)) {
    redirect("/verification?error=invalid");
  }

  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const extension = file.type === "application/pdf" ? "pdf" : file.type === "image/png" ? "png" : "jpg";
  const path = `${user.id}/${randomUUID()}.${extension}`;
  const { error: uploadError } = await supabase.storage
    .from("identity-documents")
    .upload(path, file, { contentType: file.type, upsert: false });
  if (uploadError) redirect("/verification?error=upload");

  const { error } = await supabase.from("user_verifications").insert({
    user_id: user.id,
    document_type: documentType,
    document_path: path
  });
  if (error) {
    await supabase.storage.from("identity-documents").remove([path]);
    redirect("/verification?error=submit");
  }
  redirect("/verification?submitted=1");
}

export async function openDisputeAction(formData: FormData): Promise<void> {
  const bookingId = value(formData, "bookingId");
  const category = value(formData, "category");
  const description = value(formData, "description");
  if (!/^[0-9a-f-]{36}$/i.test(bookingId) || category.length < 2 ||
      category.length > 80 || description.length < 10 || description.length > 5000) {
    redirect("/disputes?error=invalid");
  }
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data, error } = await supabase.rpc("open_booking_dispute", {
    p_booking_id: bookingId,
    p_category: category,
    p_description: description
  });
  if (error || !data) redirect("/disputes?error=open");
  redirect("/disputes?opened=1");
}

export async function uploadDisputeEvidenceAction(formData: FormData): Promise<void> {
  const disputeId = value(formData, "disputeId");
  const note = value(formData, "note");
  const file = formData.get("evidence");
  if (!/^[0-9a-f-]{36}$/i.test(disputeId) || note.length > 1000 ||
      !(file instanceof File) || file.size <= 0 || file.size > maxPrivateUploadBytes ||
      !allowedEvidenceTypes.has(file.type) || !await hasAllowedFileSignature(file)) {
    redirect("/disputes?error=invalid");
  }

  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const extension = file.type === "application/pdf" ? "pdf" : file.type === "image/png" ? "png" : "jpg";
  const path = `${user.id}/${disputeId}/${randomUUID()}.${extension}`;
  const { error: uploadError } = await supabase.storage
    .from("dispute-evidence")
    .upload(path, file, { contentType: file.type, upsert: false });
  if (uploadError) redirect("/disputes?error=upload");

  const { error } = await supabase.from("dispute_evidence").insert({
    dispute_id: disputeId,
    uploaded_by: user.id,
    storage_path: path,
    note
  });
  if (error) {
    await supabase.storage.from("dispute-evidence").remove([path]);
    redirect("/disputes?error=evidence");
  }
  redirect("/disputes?evidence=added");
}


export async function createReviewAction(formData: FormData): Promise<void> {
  const bookingId = value(formData, "bookingId");
  const revieweeId = value(formData, "revieweeId");
  const rating = Number(value(formData, "rating"));
  const comment = value(formData, "comment");
  if (!/^[0-9a-f-]{36}$/i.test(bookingId) || !/^[0-9a-f-]{36}$/i.test(revieweeId) ||
      !Number.isInteger(rating) || rating < 1 || rating > 5 || comment.length > 2000) {
    redirect("/reviews?error=invalid");
  }
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { error } = await supabase.from("reviews").insert({
    booking_id: bookingId,
    reviewer_id: user.id,
    reviewee_id: revieweeId,
    rating,
    comment
  });
  if (error) redirect("/reviews?error=submit");
  redirect("/reviews?submitted=1");
}


export async function createAgencyApplicationAction(formData: FormData): Promise<void> {
  const legalName = value(formData, "legalName");
  const displayName = value(formData, "displayName");
  const registrationCountry = value(formData, "registrationCountry");
  const registrationNumber = value(formData, "registrationNumber");
  const contactEmail = value(formData, "contactEmail").toLowerCase();
  const contactPhone = value(formData, "contactPhone");
  const websiteUrl = value(formData, "websiteUrl");
  if (
    legalName.length < 2 || legalName.length > 180 ||
    displayName.length < 2 || displayName.length > 120 ||
    registrationCountry.length < 2 || registrationCountry.length > 120 ||
    registrationNumber.length > 120 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail) ||
    contactPhone.length > 32 ||
    (websiteUrl && (!validHttpsUrl(websiteUrl) || websiteUrl.length > 500))
  ) redirect("/agency?error=invalid");
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { error } = await supabase.from("agencies").insert({
    owner_id: user.id, legal_name: legalName, display_name: displayName,
    registration_country: registrationCountry, registration_number: registrationNumber || null,
    contact_email: contactEmail, contact_phone: contactPhone || null, website_url: websiteUrl || null
  });
  if (error) redirect("/agency?error=submit");
  redirect("/agency?submitted=1");
}

export async function createAdCampaignAction(formData: FormData): Promise<void> {
  const agencyId = value(formData, "agencyId");
  const title = value(formData, "title");
  const description = value(formData, "description");
  const destinationUrl = value(formData, "destinationUrl");
  const budget = Number(value(formData, "budget"));
  const currencyCode = value(formData, "currencyCode").toUpperCase();
  const startsAt = value(formData, "startsAt");
  const endsAt = value(formData, "endsAt");
  const start = parseUtcDateTime(startsAt);
  const end = parseUtcDateTime(endsAt);
  if (
    !/^[0-9a-f-]{36}$/i.test(agencyId) || title.length < 3 || title.length > 120 ||
    description.length < 10 || description.length > 1000 ||
    !validHttpsUrl(destinationUrl) || destinationUrl.length > 1000 ||
    !Number.isFinite(budget) || budget <= 0 || budget > 100000000 ||
    !/^[A-Z]{3}$/.test(currencyCode) ||
    !Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) ||
    start.getTime() <= Date.now() || end.getTime() <= start.getTime()
  ) redirect("/agency/ads?error=invalid");
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { error } = await supabase.from("advertising_campaigns").insert({
    agency_id: agencyId, title, description, destination_url: destinationUrl,
    budget, currency_code: currencyCode, starts_at: start.toISOString(), ends_at: end.toISOString()
  });
  if (error) redirect("/agency/ads?error=create");
  redirect("/agency/ads?created=1");
}

export async function submitAdCampaignAction(formData: FormData): Promise<void> {
  const campaignId = value(formData, "campaignId");
  if (!/^[0-9a-f-]{36}$/i.test(campaignId)) redirect("/agency/ads?error=invalid");
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { error } = await supabase.rpc("submit_ad_campaign", { p_campaign_id: campaignId });
  if (error) redirect("/agency/ads?error=submit");
  redirect("/agency/ads?submitted=1");
}

export async function reviewAgencyApplicationAction(formData: FormData): Promise<void> {
  const agencyId = value(formData, "agencyId");
  const decision = value(formData, "decision");
  const note = value(formData, "note");
  if (!/^[0-9a-f-]{36}$/i.test(agencyId) || !["approve", "reject"].includes(decision) || note.length > 1000) {
    redirect("/admin?error=invalid");
  }
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { error } = await supabase.rpc("review_agency_application", {
    p_agency_id: agencyId, p_approve: decision === "approve", p_note: note
  });
  if (error) redirect("/admin?error=agency");
  redirect("/admin?updated=agency");
}

export async function reviewAdCampaignAction(formData: FormData): Promise<void> {
  const campaignId = value(formData, "campaignId");
  const decision = value(formData, "decision");
  const note = value(formData, "note");
  if (!/^[0-9a-f-]{36}$/i.test(campaignId) || !["approve", "reject"].includes(decision) || note.length > 1000) {
    redirect("/admin?error=invalid");
  }
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { error } = await supabase.rpc("review_ad_campaign", {
    p_campaign_id: campaignId, p_approve: decision === "approve", p_note: note
  });
  if (error) redirect("/admin?error=campaign");
  redirect("/admin?updated=campaign");
}


export async function reviewVerificationAction(formData: FormData): Promise<void> {
  const verificationId = value(formData, "verificationId");
  const decision = value(formData, "decision");
  const note = value(formData, "note");
  if (!/^[0-9a-f-]{36}$/i.test(verificationId) ||
      !["approved", "rejected", "requires_resubmission"].includes(decision) || note.length > 1000) {
    redirect("/admin?error=verification");
  }
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { error } = await supabase.rpc("review_user_verification", {
    p_verification_id: verificationId, p_decision: decision, p_note: note
  });
  if (error) redirect("/admin?error=verification");
  redirect("/admin?updated=verification");
}

export async function moderateReviewAction(formData: FormData): Promise<void> {
  const reviewId = value(formData, "reviewId");
  const decision = value(formData, "decision");
  const note = value(formData, "note");
  if (!/^[0-9a-f-]{36}$/i.test(reviewId) || !["publish", "hide"].includes(decision) || note.length > 1000) {
    redirect("/admin?error=review");
  }
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { error } = await supabase.rpc("moderate_review", {
    p_review_id: reviewId, p_publish: decision === "publish", p_note: note
  });
  if (error) redirect("/admin?error=review");
  redirect("/admin?updated=review");
}

export async function resolveDisputeAction(formData: FormData): Promise<void> {
  const disputeId = value(formData, "disputeId");
  const decision = value(formData, "decision");
  const resolution = value(formData, "resolution");
  if (!/^[0-9a-f-]{36}$/i.test(disputeId) ||
      !["under_review", "resolved", "rejected"].includes(decision) ||
      resolution.length < 5 || resolution.length > 5000) {
    redirect("/admin?error=dispute");
  }
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { error } = await supabase.rpc("resolve_booking_dispute", {
    p_dispute_id: disputeId, p_decision: decision, p_resolution: resolution
  });
  if (error) redirect("/admin?error=dispute");
  redirect("/admin?updated=dispute");
}


export async function confirmBookingHandoverAction(formData: FormData): Promise<void> {
  const bookingId = value(formData, "bookingId");
  const country = value(formData, "country");
  const city = value(formData, "city");
  const note = value(formData, "note");
  if (!/^[0-9a-f-]{36}$/i.test(bookingId) || country.length > 120 || city.length > 120 || note.length > 1500) {
    redirect("/bookings?error=handover");
  }
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { error } = await supabase.rpc("confirm_booking_handover", {
    p_booking_id: bookingId, p_country: country || null, p_city: city || null, p_note: note
  });
  if (error) redirect("/bookings?error=handover");
  redirect("/bookings?updated=handover");
}

export async function confirmBookingDeliveryAction(formData: FormData): Promise<void> {
  const bookingId = value(formData, "bookingId");
  const country = value(formData, "country");
  const city = value(formData, "city");
  const note = value(formData, "note");
  if (!/^[0-9a-f-]{36}$/i.test(bookingId) || country.length > 120 || city.length > 120 || note.length > 1500) {
    redirect("/bookings?error=delivery");
  }
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { error } = await supabase.rpc("confirm_booking_delivery", {
    p_booking_id: bookingId, p_country: country || null, p_city: city || null, p_note: note
  });
  if (error) redirect("/bookings?error=delivery");
  redirect("/bookings?updated=delivery");
}


export async function cancelUnpaidBookingAction(formData: FormData): Promise<void> {
  const bookingId = value(formData, "bookingId");
  if (!/^[0-9a-f-]{36}$/i.test(bookingId)) redirect("/bookings?error=cancel");
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { error } = await supabase.rpc("cancel_unpaid_booking", { p_booking_id: bookingId });
  if (error) redirect("/bookings?error=cancel");
  redirect("/bookings?updated=cancelled");
}


export async function reviewShipmentModerationAction(formData: FormData): Promise<void> {
  const shipmentId = value(formData, "shipmentId");
  const decision = value(formData, "decision");
  const note = value(formData, "note");
  if (!/^[0-9a-f-]{36}$/i.test(shipmentId) ||
      !["approved", "rejected", "requires_changes"].includes(decision) || note.length > 1500) {
    redirect("/admin?error=shipment");
  }
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { error } = await supabase.rpc("review_shipment_moderation", {
    p_shipment_id: shipmentId, p_decision: decision, p_note: note
  });
  if (error) redirect("/admin?error=shipment");
  redirect("/admin?updated=shipment");
}


export async function updateDraftShipmentAction(formData: FormData): Promise<void> {
  const shipmentId = value(formData, "shipmentId");
  const originCountry = value(formData, "originCountry");
  const originCity = value(formData, "originCity");
  const destinationCountry = value(formData, "destinationCountry");
  const destinationCity = value(formData, "destinationCity");
  const requestedHandoverAt = value(formData, "requestedHandoverAt");
  const weightKg = Number(value(formData, "weightKg"));
  const itemCategory = value(formData, "itemCategory");
  const itemDescription = value(formData, "itemDescription");
  const declaredValueInput = value(formData, "declaredValue");
  const declaredValue = declaredValueInput ? Number(declaredValueInput) : null;
  const currencyCode = value(formData, "currencyCode").toUpperCase();
  const contentsConfirmed = formData.get("confirmContentsKnown") === "on";

  if (
    !/^[0-9a-f-]{36}$/i.test(shipmentId) || !contentsConfirmed ||
    ![originCountry, originCity, destinationCountry, destinationCity, itemCategory, itemDescription].every((v) => validText(v, 500)) ||
    (originCountry === destinationCountry && originCity === destinationCity) ||
    !validOptionalFutureDate(requestedHandoverAt) ||
    !Number.isFinite(weightKg) || weightKg <= 0 || weightKg > 500 ||
    (declaredValue !== null && (!Number.isFinite(declaredValue) || declaredValue < 0)) ||
    !/^[A-Z]{3}$/.test(currencyCode)
  ) redirect(`/shipments/${shipmentId}/edit?error=invalid`);

  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: updatedShipment, error } = await supabase.from("shipments").update({
    origin_country: originCountry, origin_city: originCity,
    destination_country: destinationCountry, destination_city: destinationCity,
    requested_handover_at: requestedHandoverAt ? parseUtcDateTime(requestedHandoverAt).toISOString() : null,
    weight_kg: weightKg, item_category: itemCategory, item_description: itemDescription,
    declared_value: declaredValue, currency_code: currencyCode
  }).eq("id", shipmentId).eq("sender_id", user.id).eq("status", "draft")
    .select("id").maybeSingle();
  if (error || !updatedShipment) redirect(`/shipments/${shipmentId}/edit?error=save`);
  const { error: publishError } = await supabase.rpc("publish_shipment", { p_shipment_id: shipmentId });
  if (publishError) redirect(`/shipments/${shipmentId}/edit?error=submit`);
  redirect("/shipments?updated=resubmitted");
}


export async function uploadBookingProofAction(formData: FormData): Promise<void> {
  const bookingId = value(formData, "bookingId");
  const proofType = value(formData, "proofType");
  const note = value(formData, "note");
  const file = formData.get("file");
  if (!/^[0-9a-f-]{36}$/i.test(bookingId) ||
      !["handover", "delivery"].includes(proofType) ||
      !(file instanceof File) || file.size < 1 || file.size > maxPrivateUploadBytes ||
      !allowedEvidenceTypes.has(file.type) || !await hasAllowedFileSignature(file) ||
      note.length > 1500) {
    redirect("/bookings?error=proof");
  }

  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: booking } = await supabase.from("bookings")
    .select("id,sender_id,traveler_id,status")
    .eq("id", bookingId).maybeSingle();
  if (!booking || (booking.sender_id !== user.id && booking.traveler_id !== user.id)) {
    redirect("/bookings?error=proof");
  }
  const allowedStatuses = proofType === "handover"
    ? ["confirmed", "ready_for_handover", "in_progress"]
    : ["in_progress", "delivered", "completed"];
  if (!allowedStatuses.includes(booking.status)) redirect("/bookings?error=proof");

  const extension = file.type === "application/pdf" ? "pdf" : file.type === "image/png" ? "png" : "jpg";
  const objectPath = `${bookingId}/${randomUUID()}.${extension}`;
  const { error: uploadError } = await supabase.storage.from("delivery-proofs").upload(objectPath, file, {
    contentType: file.type,
    cacheControl: "3600",
    upsert: false
  });
  if (uploadError) redirect("/bookings?error=proof");

  const fileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 180) || `proof.${extension}`;
  const { error: metadataError } = await supabase.from("booking_delivery_proofs").insert({
    booking_id: bookingId,
    uploaded_by: user.id,
    proof_type: proofType,
    object_path: objectPath,
    file_name: fileName,
    content_type: file.type,
    size_bytes: file.size,
    note
  });
  if (metadataError) {
    await supabase.storage.from("delivery-proofs").remove([objectPath]);
    redirect("/bookings?error=proof");
  }
  redirect("/bookings?updated=proof");
}
