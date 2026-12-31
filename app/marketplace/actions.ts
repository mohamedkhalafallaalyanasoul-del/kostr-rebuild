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
  return new Date(input.endsWith("Z") ? input : `${input}:00Z`);
}

function validDate(input: string): boolean {
  const date = parseUtcDateTime(input);
  return Number.isFinite(date.getTime()) && date.getTime() > Date.now();
}

function validOptionalDate(input: string): boolean {
  return !input || Number.isFinite(parseUtcDateTime(input).getTime());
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
    !validOptionalDate(requestedHandoverAt) ||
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
  redirect("/dashboard?created=shipment");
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

export async function submitVerificationAction(formData: FormData): Promise<void> {
  const documentType = value(formData, "documentType");
  const file = formData.get("document");
  if (!allowedDocumentTypes.has(documentType) || !(file instanceof File) ||
      file.size <= 0 || file.size > maxPrivateUploadBytes ||
      !allowedEvidenceTypes.has(file.type)) {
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
      !allowedEvidenceTypes.has(file.type)) {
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
