/**
 * Adapter between API JSON and the UI types.
 * Accepts a few common field spellings so small naming differences in the
 * backend don't break screens. Adjust here if your schema differs.
 */
import type {
  Address,
  CustomerOffer,
  Message,
  OfferStatus,
  Price,
  RequestItem,
  RequestStatus,
  ServiceRequest,
  ServiceType,
  Setting,
  TailorOffer,
  TailorProfile,
  TailorStatus,
  TailorSummary,
  User,
} from "./types";

type Raw = Record<string, unknown>;

const obj = (v: unknown): Raw => (v && typeof v === "object" && !Array.isArray(v) ? (v as Raw) : {});

function first(source: Raw, ...keys: string[]): unknown {
  for (const key of keys) {
    const value = source[key];
    if (value !== undefined && value !== null) return value;
  }
  return null;
}

const str = (source: Raw, ...keys: string[]): string => {
  const value = first(source, ...keys);
  return value === null ? "" : String(value);
};

const num = (source: Raw, ...keys: string[]): number | null => {
  const value = first(source, ...keys);
  if (value === null || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

const strings = (value: unknown): string[] => (Array.isArray(value) ? value.map(String) : []);

/** Lists may arrive as a bare array or wrapped as `{ items: [...] }`. */
export function asList(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  const o = obj(value);
  for (const key of ["items", "results", "data"]) {
    if (Array.isArray(o[key])) return o[key] as unknown[];
  }
  return [];
}

const STATUS_ALIASES: Record<string, RequestStatus> = {
  open: "pending",
  created: "pending",
  dispatched: "pending",
  searching: "pending",
  offered: "pending",
  assigned: "confirmed",
  accepted: "confirmed",
  tailor_selected: "confirmed",
  canceled: "cancelled",
  completed: "delivered",
};

const requestStatus = (value: string): RequestStatus => {
  const key = value.toLowerCase();
  return STATUS_ALIASES[key] ?? ((key || "pending") as RequestStatus);
};

const serviceType = (value: string): ServiceType => (value.toLowerCase() || "alteration") as ServiceType;

export function toUser(value: unknown): User {
  const r = obj(value);
  return {
    id: str(r, "id", "user_id"),
    phone: str(r, "phone", "phone_number"),
    full_name: str(r, "full_name", "name"),
    role: (str(r, "role").toLowerCase() || "customer") as User["role"],
  };
}

export function toAddress(value: unknown): Address {
  const r = obj(value);
  return {
    id: str(r, "id"),
    label: str(r, "label", "title"),
    street: str(r, "street", "street_address", "address_line", "line1"),
    building: str(r, "building", "building_number"),
    floor: str(r, "floor"),
    apartment: str(r, "apartment", "flat"),
    area: str(r, "area", "district"),
    city: str(r, "city", "governorate"),
    latitude: num(r, "latitude", "lat"),
    longitude: num(r, "longitude", "lng", "lon"),
  };
}

export function toTailorSummary(value: unknown): TailorSummary {
  const r = obj(value);
  const user = obj(r.user);
  return {
    id: str(r, "id", "tailor_id"),
    name:
      str(r, "workshop_name", "tailor_name", "full_name", "name") || str(user, "full_name", "name", "phone"),
    area: str(r, "area", "tailor_area"),
    phone: str(r, "phone") || str(user, "phone"),
    rating: num(r, "rating", "average_rating", "tailor_rating"),
    ratings_count: num(r, "ratings_count", "rating_count", "reviews_count"),
  };
}

export function toTailorProfile(value: unknown): TailorProfile {
  const r = obj(value);
  const user = obj(r.user);
  return {
    id: str(r, "id", "tailor_id"),
    full_name: str(r, "full_name") || str(user, "full_name", "name"),
    phone: str(r, "phone") || str(user, "phone"),
    workshop_name: str(r, "workshop_name", "shop_name", "name"),
    workshop_address: str(r, "workshop_address", "address"),
    area: str(r, "area", "service_area"),
    city: str(r, "city"),
    latitude: num(r, "latitude", "lat", "workshop_latitude"),
    longitude: num(r, "longitude", "lng", "workshop_longitude"),
    service_radius_km: num(r, "service_radius_km", "radius_km") ?? 5,
    services: strings(first(r, "services", "offered_services")).map(serviceType),
    status: (str(r, "status", "approval_status").toLowerCase() || "pending") as TailorStatus,
    is_available: Boolean(first(r, "is_available", "available")),
    rating: num(r, "rating", "average_rating"),
    ratings_count: num(r, "ratings_count", "rating_count"),
  };
}

export function toPrice(value: unknown): Price {
  const r = obj(value);
  return {
    id: str(r, "id"),
    service_type: serviceType(str(r, "service_type", "service")),
    item_type: str(r, "item_type", "item"),
    price: num(r, "price", "amount") ?? 0,
  };
}

function toItem(value: unknown): RequestItem {
  const r = obj(value);
  return {
    item_type: str(r, "item_type", "type", "name"),
    quantity: num(r, "quantity", "qty") ?? 1,
    notes: str(r, "notes", "description"),
  };
}

export function toRequest(value: unknown): ServiceRequest {
  const r = obj(value);
  const address = first(r, "address", "pickup_address");
  const tailor = first(r, "tailor", "chosen_tailor");
  const chosen = obj(first(r, "chosen_offer", "selected_offer"));
  const customer = obj(r.customer);
  const parsedAddress = address && typeof address === "object" ? toAddress(address) : null;
  return {
    id: str(r, "id", "request_id"),
    service_type: serviceType(str(r, "service_type", "service")),
    status: requestStatus(str(r, "status")),
    items: asList(r.items).map(toItem),
    photo_keys: strings(first(r, "photo_keys", "photos")),
    notes: str(r, "notes", "description"),
    area: str(r, "area") || parsedAddress?.area || "",
    address: parsedAddress,
    created_at: str(r, "created_at"),
    tailor: tailor ? toTailorSummary(tailor) : chosen.tailor ? toTailorSummary(chosen.tailor) : null,
    customer: r.customer
      ? { name: str(customer, "full_name", "name"), phone: str(customer, "phone") }
      : null,
    agreed_price: num(r, "agreed_price", "final_price") ?? num(chosen, "proposed_price"),
    agreed_days: num(r, "agreed_days") ?? num(chosen, "proposed_days"),
    pickup_code: str(r, "pickup_code") || null,
    return_code: str(r, "return_code") || null,
    search_widened: Boolean(first(r, "search_widened", "radius_widened")),
  };
}

const offerStatus = (value: string): OfferStatus => (value.toLowerCase() || "pending") as OfferStatus;

export function toCustomerOffer(value: unknown): CustomerOffer {
  const r = obj(value);
  return {
    id: str(r, "id", "offer_id"),
    request_id: str(r, "request_id"),
    status: offerStatus(str(r, "status")),
    tailor: toTailorSummary(r.tailor ?? { ...r, id: r.tailor_id }),
    proposed_price: num(r, "proposed_price", "price"),
    proposed_days: num(r, "proposed_days", "days"),
    distance_km: num(r, "distance_km", "approx_distance_km", "approximate_distance_km"),
  };
}

export function toTailorOffer(value: unknown): TailorOffer {
  const r = obj(value);
  const req = obj(r.request);
  const merged = { ...req, ...r };
  return {
    id: str(r, "id", "offer_id"),
    request_id: str(r, "request_id") || str(req, "id"),
    status: offerStatus(str(r, "status")),
    service_type: serviceType(str(merged, "service_type", "service")),
    area: str(merged, "area"),
    distance_km: num(merged, "distance_km", "approx_distance_km", "approximate_distance_km"),
    items: asList(merged.items).map(toItem),
    photo_keys: strings(first(merged, "photo_keys", "photos")),
    notes: str(merged, "notes", "description"),
    created_at: str(r, "created_at"),
    expires_at: str(r, "expires_at") || null,
    proposed_price: num(r, "proposed_price"),
    proposed_days: num(r, "proposed_days"),
  };
}

export function toMessage(value: unknown): Message {
  const r = obj(value);
  return {
    id: str(r, "id"),
    sender_id: str(r, "sender_id", "sender_user_id", "user_id"),
    body: str(r, "body", "content", "text", "message"),
    created_at: str(r, "created_at", "sent_at"),
  };
}

export function toSettings(value: unknown): Setting[] {
  const list = asList(value);
  if (list.length) {
    return list.map((entry) => {
      const r = obj(entry);
      return { key: str(r, "key", "name"), value: str(r, "value"), description: str(r, "description") };
    });
  }
  return Object.entries(obj(value)).map(([key, v]) => ({ key, value: String(v), description: "" }));
}
