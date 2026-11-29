/**
 * Data shapes the UI works with.
 *
 * The project README lists endpoints but not their schemas, so these were
 * inferred. `lib/normalize.ts` is the single place that maps API responses to
 * these types. Check it against /openapi.json when connecting the real API.
 */

export type Role = "customer" | "tailor" | "admin";

export type ServiceType = "alteration" | "repair" | "ironing";

export type RequestStatus =
  | "pending"
  | "confirmed"
  | "picked_up"
  | "in_progress"
  | "ready"
  | "returned"
  | "delivered"
  | "cancelled"
  | "expired";

export type OfferStatus = "pending" | "accepted" | "declined" | "expired" | "chosen" | "rejected";

export type TailorStatus = "pending" | "approved" | "suspended";

export type User = {
  id: string;
  phone: string;
  full_name: string;
  role: Role;
};

export type Address = {
  id: string;
  label: string;
  street: string;
  building: string;
  floor: string;
  apartment: string;
  area: string;
  city: string;
  latitude: number | null;
  longitude: number | null;
};

export type AddressInput = Omit<Address, "id">;

export type TailorSummary = {
  id: string;
  name: string;
  area: string;
  phone: string;
  rating: number | null;
  ratings_count: number | null;
};

export type TailorProfile = {
  id: string;
  full_name: string;
  phone: string;
  workshop_name: string;
  workshop_address: string;
  area: string;
  city: string;
  latitude: number | null;
  longitude: number | null;
  service_radius_km: number;
  services: ServiceType[];
  status: TailorStatus;
  is_available: boolean;
  rating: number | null;
  ratings_count: number | null;
};

export type TailorProfileInput = Pick<
  TailorProfile,
  | "workshop_name"
  | "workshop_address"
  | "area"
  | "city"
  | "latitude"
  | "longitude"
  | "service_radius_km"
  | "services"
>;

export type Price = {
  id: string;
  service_type: ServiceType;
  item_type: string;
  price: number;
};

export type RequestItem = {
  item_type: string;
  quantity: number;
  notes: string;
};

export type ServiceRequest = {
  id: string;
  service_type: ServiceType;
  status: RequestStatus;
  items: RequestItem[];
  photo_keys: string[];
  notes: string;
  area: string;
  address: Address | null;
  created_at: string;
  tailor: TailorSummary | null;
  customer: { name: string; phone: string } | null;
  agreed_price: number | null;
  agreed_days: number | null;
  pickup_code: string | null;
  return_code: string | null;
  search_widened: boolean;
};

export type CustomerOffer = {
  id: string;
  request_id: string;
  status: OfferStatus;
  tailor: TailorSummary;
  proposed_price: number | null;
  proposed_days: number | null;
  distance_km: number | null;
};

export type TailorOffer = {
  id: string;
  request_id: string;
  status: OfferStatus;
  service_type: ServiceType;
  area: string;
  distance_km: number | null;
  items: RequestItem[];
  photo_keys: string[];
  notes: string;
  created_at: string;
  expires_at: string | null;
  proposed_price: number | null;
  proposed_days: number | null;
};

export type Message = {
  id: string;
  sender_id: string;
  body: string;
  created_at: string;
};

export type Setting = {
  key: string;
  value: string;
  description: string;
};
