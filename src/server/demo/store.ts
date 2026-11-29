import "server-only";
import { findArea } from "@/lib/areas";

/** In-memory data for demo mode. Everything resets when the server restarts. */

export type DemoUser = {
  id: string;
  phone: string;
  password: string;
  full_name: string;
  role: "customer" | "tailor" | "admin";
};

export type DemoTailor = {
  id: string;
  user_id: string;
  workshop_name: string;
  workshop_address: string;
  area: string;
  city: string;
  latitude: number;
  longitude: number;
  service_radius_km: number;
  services: string[];
  status: "pending" | "approved" | "suspended";
  is_available: boolean;
  rating: number | null;
  ratings_count: number;
};

export type DemoItem = { item_type: string; quantity: number; notes: string };

export type DemoRequest = {
  id: string;
  customer_id: string;
  address_id: string;
  service_type: string;
  status: string;
  items: DemoItem[];
  photo_keys: string[];
  notes: string;
  created_at: string;
  dispatched_at: number;
  search_widened: boolean;
  tailor_id: string | null;
  agreed_price: number | null;
  agreed_days: number | null;
  pickup_code: string | null;
  return_code: string | null;
  history: { status: string; at: string; note?: string }[];
};

export type DemoOffer = {
  id: string;
  request_id: string;
  tailor_id: string;
  status: "pending" | "accepted" | "declined" | "expired" | "chosen" | "rejected";
  distance_km: number;
  proposed_price: number | null;
  proposed_days: number | null;
  created_at: string;
  expires_at: string;
  /** Simulated tailors reply on their own at this time. */
  auto_accept_at: number | null;
  auto_days: number;
};

export type DemoAddress = {
  id: string;
  user_id: string;
  label: string;
  street: string;
  building: string;
  floor: string;
  apartment: string;
  area: string;
  city: string;
  latitude: number;
  longitude: number;
};

export type DemoStore = {
  users: DemoUser[];
  tailors: DemoTailor[];
  addresses: DemoAddress[];
  prices: { id: string; tailor_id: string; service_type: string; item_type: string; price: number }[];
  requests: DemoRequest[];
  offers: DemoOffer[];
  messages: { id: string; request_id: string; sender_id: string; body: string; created_at: string }[];
  settings: { key: string; value: string; description: string }[];
  tokens: Map<string, { userId: string; kind: "access" | "refresh" }>;
  idempotency: Map<string, string>;
  pendingUploads: Set<string>;
  files: Map<string, { bytes: Buffer; type: string }>;
};

export const DEMO_PASSWORD = "password123";
export const newId = () => crypto.randomUUID();
export const iso = (time = Date.now()) => new Date(time).toISOString();
const minutesAgo = (m: number) => iso(Date.now() - m * 60_000);

function seed(): DemoStore {
  const store: DemoStore = {
    users: [],
    tailors: [],
    addresses: [],
    prices: [],
    requests: [],
    offers: [],
    messages: [],
    settings: [
      { key: "OFFER_TIMEOUT_MINUTES", value: "30", description: "Minutes before the search widens or expires" },
      { key: "MAX_OFFERS_PER_REQUEST", value: "10", description: "Most tailors notified per request" },
      { key: "RADIUS_WIDEN_FACTOR", value: "2.0", description: "Radius multiplier on the first timeout" },
      { key: "IRONING_MIN_ORDER_AMOUNT", value: "50.0", description: "Smallest ironing order in EGP" },
    ],
    tokens: new Map(),
    idempotency: new Map(),
    pendingUploads: new Set(),
    files: new Map(),
  };

  const user = (id: string, phone: string, full_name: string, role: DemoUser["role"]) =>
    store.users.push({ id, phone, full_name, role, password: DEMO_PASSWORD });

  user("u-admin", "+201000000000", "Nadia Farouk", "admin");
  user("u-mariam", "+201000000001", "Mariam Hassan", "customer");
  user("u-omar", "+201000000003", "Omar Adel", "customer");

  const tailor = (
    key: string,
    phone: string,
    owner: string,
    shop: string,
    area: string,
    offset: [number, number],
    street: string,
    extra: Partial<DemoTailor> = {},
  ) => {
    user(`u-${key}`, phone, owner, "tailor");
    const centre = findArea(area)!;
    store.tailors.push({
      id: `t-${key}`,
      user_id: `u-${key}`,
      workshop_name: shop,
      workshop_address: street,
      area,
      city: centre.city,
      latitude: centre.latitude + offset[0],
      longitude: centre.longitude + offset[1],
      service_radius_km: 6,
      services: ["alteration", "repair", "ironing"],
      status: "approved",
      is_available: true,
      rating: 4.8,
      ratings_count: 112,
      ...extra,
    });
    const table: [string, string, number][] = [
      ["alteration", "trousers", 70],
      ["alteration", "dress", 140],
      ["alteration", "shirt", 60],
      ["repair", "jeans", 55],
      ["repair", "jacket", 95],
      ["ironing", "shirt", 18],
      ["ironing", "trousers", 20],
    ];
    const factor = key === "hassan" ? 1 : key === "nile" ? 1.15 : 0.9;
    for (const [service_type, item_type, price] of table) {
      store.prices.push({
        id: newId(),
        tailor_id: `t-${key}`,
        service_type,
        item_type,
        price: Math.round(price * factor),
      });
    }
  };

  tailor("hassan", "+201000000002", "Hassan Mahmoud", "Am Hassan Tailoring", "Maadi", [0.007, 0.004], "Road 9, next to the bakery");
  tailor("nile", "+201000000004", "Salma Youssef", "Nile Stitch Studio", "Maadi", [-0.009, 0.006], "Street 233, Degla", {
    rating: 4.9,
    ratings_count: 64,
  });
  tailor("sayed", "+201000000005", "El Sayed Ibrahim", "El Sayed Alterations", "Maadi", [0.004, -0.015], "Canal Street", {
    rating: 4.5,
    ratings_count: 203,
  });
  tailor("rania", "+201000000006", "Rania Kamal", "Rania Atelier", "Nasr City", [0.003, 0.002], "Abbas El Akkad", {
    rating: 4.7,
    ratings_count: 38,
  });
  tailor("karim", "+201000000007", "Karim Nabil", "Karim Tailor House", "Dokki", [0.002, 0.001], "Mossadak Street", {
    status: "pending",
    is_available: false,
    rating: null,
    ratings_count: 0,
  });

  const address = (id: string, user_id: string, label: string, street: string, building: string) =>
    store.addresses.push({
      id,
      user_id,
      label,
      street,
      building,
      floor: "3",
      apartment: "7",
      area: "Maadi",
      city: "Cairo",
      latitude: 29.9602,
      longitude: 31.2569,
    });
  address("a-home", "u-mariam", "Home", "Road 231", "14");
  address("a-omar", "u-omar", "Flat", "Road 77", "5");

  const request = (r: Partial<DemoRequest> & Pick<DemoRequest, "id" | "status" | "service_type" | "items">) => {
    store.requests.push({
      customer_id: "u-mariam",
      address_id: "a-home",
      photo_keys: [],
      notes: "",
      created_at: minutesAgo(5),
      dispatched_at: Date.now(),
      search_widened: false,
      tailor_id: null,
      agreed_price: null,
      agreed_days: null,
      pickup_code: null,
      return_code: null,
      history: [],
      ...r,
    });
  };

  const offer = (request_id: string, tailor_id: string, extra: Partial<DemoOffer> = {}) =>
    store.offers.push({
      id: newId(),
      request_id,
      tailor_id,
      status: "pending",
      distance_km: 1.2,
      proposed_price: null,
      proposed_days: null,
      created_at: minutesAgo(4),
      expires_at: iso(Date.now() + 26 * 60_000),
      auto_accept_at: null,
      auto_days: 2,
      ...extra,
    });

  // Waiting for the customer to choose between quotes.
  request({
    id: "7c1f0a52-demo-quotes",
    status: "pending",
    service_type: "alteration",
    items: [
      { item_type: "trousers", quantity: 2, notes: "Shorten by 3 cm" },
      { item_type: "dress", quantity: 1, notes: "Take in at the waist" },
    ],
    notes: "Needed before Thursday evening if possible.",
  });
  offer("7c1f0a52-demo-quotes", "t-nile", { status: "accepted", proposed_price: 320, proposed_days: 2, distance_km: 1.1 });
  offer("7c1f0a52-demo-quotes", "t-sayed", { status: "accepted", proposed_price: 250, proposed_days: 4, distance_km: 1.5 });
  offer("7c1f0a52-demo-quotes", "t-hassan", { distance_km: 0.9 });

  // Already with the demo tailor.
  request({
    id: "3b9d4e18-demo-active",
    status: "in_progress",
    service_type: "repair",
    items: [{ item_type: "jacket", quantity: 1, notes: "Replace the zip" }],
    created_at: minutesAgo(60 * 26),
    tailor_id: "t-hassan",
    agreed_price: 110,
    agreed_days: 2,
    pickup_code: "482913",
    return_code: "705264",
  });
  offer("3b9d4e18-demo-active", "t-hassan", { status: "chosen", proposed_price: 110, proposed_days: 2, distance_km: 0.9 });
  store.messages.push(
    { id: newId(), request_id: "3b9d4e18-demo-active", sender_id: "u-hassan", body: "I found a matching brass zip. It will be ready tomorrow.", created_at: minutesAgo(180) },
    { id: newId(), request_id: "3b9d4e18-demo-active", sender_id: "u-mariam", body: "Perfect, thank you.", created_at: minutesAgo(172) },
  );

  // Finished.
  request({
    id: "a4e82c6d-demo-done",
    status: "delivered",
    service_type: "ironing",
    items: [{ item_type: "shirt", quantity: 5, notes: "" }],
    created_at: minutesAgo(60 * 24 * 6),
    tailor_id: "t-sayed",
    agreed_price: 80,
    agreed_days: 1,
  });
  offer("a4e82c6d-demo-done", "t-sayed", { status: "chosen", proposed_price: 80, proposed_days: 1, distance_km: 1.5 });

  // A second customer waiting on the demo tailor.
  request({
    id: "e51a7b90-demo-incoming",
    customer_id: "u-omar",
    address_id: "a-omar",
    status: "pending",
    service_type: "alteration",
    items: [{ item_type: "suit", quantity: 1, notes: "Sleeves are about 2 cm long" }],
    notes: "Wedding on Friday.",
    created_at: minutesAgo(2),
  });
  offer("e51a7b90-demo-incoming", "t-hassan", { distance_km: 0.6, created_at: minutesAgo(2), expires_at: iso(Date.now() + 28 * 60_000) });

  return store;
}

const globalStore = globalThis as typeof globalThis & { __tailorDemo?: DemoStore };

export function demoStore(): DemoStore {
  return (globalStore.__tailorDemo ??= seed());
}
