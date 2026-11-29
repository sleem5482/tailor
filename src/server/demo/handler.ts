import "server-only";
import type { BackendCall } from "../backend";
import {
  demoStore,
  iso,
  newId,
  type DemoOffer,
  type DemoRequest,
  type DemoStore,
  type DemoTailor,
  type DemoUser,
} from "./store";

/** A small stand-in for the FastAPI service, following the README's API reference. */

class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
const fail = (status: number, message: string): never => {
  throw new HttpError(status, message);
};

type Body = Record<string, unknown>;
type Ctx = { db: DemoStore; params: string[]; body: Body; query: URLSearchParams; user: DemoUser; headers: Record<string, string> };

const text = (value: unknown, max = 500) => String(value ?? "").trim().slice(0, max);
const positive = (value: unknown, label: string) => {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) fail(422, `${label} must be greater than zero.`);
  return n;
};

const OPEN_OFFERS = ["pending", "accepted"];
const timeoutMs = (db: DemoStore) =>
  Number(db.settings.find((s) => s.key === "OFFER_TIMEOUT_MINUTES")?.value ?? 30) * 60_000;

function haversine(aLat: number, aLng: number, bLat: number, bLng: number) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h =
    Math.sin(rad(bLat - aLat) / 2) ** 2 +
    Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(rad(bLng - aLng) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

const estimate = (db: DemoStore, tailorId: string, request: DemoRequest) =>
  request.items.reduce((sum, item) => {
    const match = db.prices.find(
      (p) => p.tailor_id === tailorId && p.service_type === request.service_type && p.item_type === item.item_type,
    );
    return sum + (match?.price ?? 65) * item.quantity;
  }, 0);

function dispatch(db: DemoStore, request: DemoRequest, factor = 1) {
  const address = db.addresses.find((a) => a.id === request.address_id)!;
  const now = Date.now();
  const nearby = db.tailors
    .filter((t) => t.status === "approved" && t.is_available && t.services.includes(request.service_type))
    .filter((t) => request.service_type !== "ironing" || t.area === address.area)
    .map((t) => ({ t, km: haversine(address.latitude, address.longitude, t.latitude, t.longitude) }))
    .filter(({ t, km }) => km <= t.service_radius_km * factor)
    .filter(({ t }) => !db.offers.some((o) => o.request_id === request.id && o.tailor_id === t.id))
    .sort((a, b) => a.km - b.km)
    .slice(0, 10);

  nearby.forEach(({ t, km }, index) => {
    // The signed-in demo tailor answers by hand; the others reply after a few seconds.
    const manual = t.id === "t-hassan";
    db.offers.push({
      id: newId(),
      request_id: request.id,
      tailor_id: t.id,
      status: "pending",
      distance_km: Math.round(km * 10) / 10,
      proposed_price: null,
      proposed_days: null,
      created_at: iso(now),
      expires_at: iso(now + timeoutMs(db)),
      auto_accept_at: manual ? null : now + 5_000 + index * 6_000,
      auto_days: 1 + (index % 3),
    });
  });
  request.dispatched_at = now;
}

/** Advances simulated replies and timeouts. Runs before every demo call. */
function tick(db: DemoStore) {
  const now = Date.now();
  for (const offer of db.offers) {
    if (offer.status === "pending" && offer.auto_accept_at && offer.auto_accept_at <= now) {
      const request = db.requests.find((r) => r.id === offer.request_id);
      if (request?.status !== "pending") continue;
      offer.status = "accepted";
      offer.proposed_price = Math.round(estimate(db, offer.tailor_id, request) / 5) * 5;
      offer.proposed_days = offer.auto_days;
    }
  }
  for (const request of db.requests) {
    if (request.status !== "pending" || now - request.dispatched_at < timeoutMs(db)) continue;
    const mine = db.offers.filter((o) => o.request_id === request.id);
    if (mine.some((o) => o.status === "accepted")) continue;
    mine.filter((o) => o.status === "pending").forEach((o) => (o.status = "expired"));
    if (!request.search_widened) {
      request.search_widened = true;
      dispatch(db, request, 2);
    } else {
      request.status = "expired";
    }
  }
}

const tailorOf = (db: DemoStore, user: DemoUser) => db.tailors.find((t) => t.user_id === user.id);

const requireRole = (user: DemoUser, role: DemoUser["role"]) => {
  if (user.role !== role) fail(403, `This action needs a ${role} account.`);
};

const requireTailor = ({ db, user }: Ctx): DemoTailor => {
  requireRole(user, "tailor");
  return tailorOf(db, user) ?? fail(404, "You haven't applied as a tailor yet.");
};

const publicUser = ({ id, phone, full_name, role }: DemoUser) => ({ id, phone, full_name, role });

function tailorSummary(db: DemoStore, tailor: DemoTailor, includePhone = false) {
  const owner = db.users.find((u) => u.id === tailor.user_id)!;
  return {
    id: tailor.id,
    workshop_name: tailor.workshop_name,
    full_name: owner.full_name,
    area: tailor.area,
    rating: tailor.rating,
    ratings_count: tailor.ratings_count,
    ...(includePhone ? { phone: owner.phone } : {}),
  };
}

const tailorProfile = (db: DemoStore, tailor: DemoTailor) => {
  const owner = db.users.find((u) => u.id === tailor.user_id)!;
  return { ...tailor, full_name: owner.full_name, phone: owner.phone };
};

/** Applies the privacy rule: full address and phone only for the confirmed parties. */
function requestView(db: DemoStore, request: DemoRequest, viewer: DemoUser) {
  const address = db.addresses.find((a) => a.id === request.address_id);
  const customer = db.users.find((u) => u.id === request.customer_id)!;
  const tailor = db.tailors.find((t) => t.id === request.tailor_id);
  const isOwner = viewer.id === request.customer_id;
  const isChosen = !!tailor && tailor.user_id === viewer.id;
  const isAdmin = viewer.role === "admin";
  const showAddress = isOwner || isChosen || isAdmin;

  return {
    id: request.id,
    service_type: request.service_type,
    status: request.status,
    items: request.items,
    photo_keys: request.photo_keys,
    notes: request.notes,
    created_at: request.created_at,
    area: address?.area ?? "",
    address: showAddress ? address : null,
    tailor: tailor ? tailorSummary(db, tailor, true) : null,
    customer: isChosen || isAdmin ? { full_name: customer.full_name, phone: customer.phone } : null,
    agreed_price: request.agreed_price,
    agreed_days: request.agreed_days,
    pickup_code: isOwner ? request.pickup_code : null,
    return_code: isOwner ? request.return_code : null,
    search_widened: request.search_widened,
    history: request.history,
  };
}

function findRequest({ db, user, params }: Ctx) {
  const request = db.requests.find((r) => r.id === params[0]) ?? fail(404, "Request not found.");
  const tailor = tailorOf(db, user);
  const allowed =
    user.role === "admin" || request.customer_id === user.id || (tailor && request.tailor_id === tailor.id);
  if (!allowed) fail(403, "You don't have access to this request.");
  return request;
}

function offerView(db: DemoStore, offer: DemoOffer) {
  const request = db.requests.find((r) => r.id === offer.request_id)!;
  const address = db.addresses.find((a) => a.id === request.address_id);
  const { auto_accept_at: _a, auto_days: _d, tailor_id: _t, ...rest } = offer;
  return {
    ...rest,
    service_type: request.service_type,
    area: address?.area ?? "",
    items: request.items,
    photo_keys: request.photo_keys,
    notes: request.notes,
  };
}

function myOffer(ctx: Ctx) {
  const tailor = requireTailor(ctx);
  return (
    ctx.db.offers.find((o) => o.id === ctx.params[0] && o.tailor_id === tailor.id) ?? fail(404, "Offer not found.")
  );
}

function setStatus(request: DemoRequest, status: string, note?: string) {
  request.status = status;
  request.history.push({ status, at: iso(), note });
}

const code = () => String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));

function issueTokens(db: DemoStore, userId: string) {
  const access_token = `demo-a-${newId()}`;
  const refresh_token = `demo-r-${newId()}`;
  db.tokens.set(access_token, { userId, kind: "access" });
  db.tokens.set(refresh_token, { userId, kind: "refresh" });
  return { access_token, refresh_token, token_type: "bearer" };
}

const phoneOf = (value: unknown) => text(value, 20).replace(/[\s-]/g, "").replace(/^0(?=1)/, "+20");

/* ---------- public auth routes ---------- */

function auth(db: DemoStore, route: string, body: Body) {
  const phone = phoneOf(body.phone);
  const existing = db.users.find((u) => u.phone === phone);

  switch (route) {
    case "auth/login":
      if (!existing || existing.password !== body.password) fail(401, "Wrong phone number or password.");
      return issueTokens(db, existing!.id);
    case "auth/register": {
      if (existing) fail(409, "This phone number already has an account.");
      if (!/^\+?\d{10,15}$/.test(phone)) fail(422, "Enter a valid phone number.");
      if (text(body.password).length < 8) fail(422, "Use a password with at least 8 characters.");
      const user: DemoUser = {
        id: newId(),
        phone,
        password: String(body.password),
        full_name: text(body.full_name, 80),
        role: body.role === "tailor" ? "tailor" : "customer",
      };
      db.users.push(user);
      return issueTokens(db, user.id);
    }
    case "auth/otp/request":
      return { message: "Code sent." };
    case "auth/otp/verify":
      if (body.code !== "123456") fail(401, "That code isn't right. In demo mode the code is 123456.");
      if (!existing) fail(404, "No account uses this phone number. Create one first.");
      return issueTokens(db, existing!.id);
    case "auth/refresh": {
      const found = db.tokens.get(String(body.refresh_token));
      if (found?.kind !== "refresh") fail(401, "Your session has ended. Sign in again.");
      return issueTokens(db, found!.userId);
    }
    default:
      return fail(404, "Not found.");
  }
}

/* ---------- signed-in routes ---------- */

const ADDRESS_FIELDS = ["label", "street", "building", "floor", "apartment", "area", "city"] as const;

function addressFrom(body: Body) {
  const out = Object.fromEntries(ADDRESS_FIELDS.map((f) => [f, text(body[f], 120)])) as Record<
    (typeof ADDRESS_FIELDS)[number],
    string
  >;
  if (!out.street || !out.area) fail(422, "Street and area are required.");
  const latitude = Number(body.latitude);
  const longitude = Number(body.longitude);
  if (body.latitude == null || !Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    fail(422, "Set the location so we can find tailors near you.");
  }
  return { ...out, latitude, longitude };
}

function profileFrom(body: Body) {
  const services = Array.isArray(body.services) ? body.services.map(String) : [];
  if (!text(body.workshop_name) || !text(body.area)) fail(422, "Workshop name and area are required.");
  if (!services.length) fail(422, "Choose at least one service.");
  if (body.latitude == null || body.longitude == null) fail(422, "Set the workshop location.");
  return {
    workshop_name: text(body.workshop_name, 80),
    workshop_address: text(body.workshop_address, 160),
    area: text(body.area, 60),
    city: text(body.city, 60),
    latitude: Number(body.latitude),
    longitude: Number(body.longitude),
    service_radius_km: positive(body.service_radius_km, "Radius"),
    services,
  };
}

function paginate<T>(list: T[], query: URLSearchParams) {
  const limit = Math.min(Number(query.get("limit") ?? 20), 100);
  const offset = Number(query.get("offset") ?? 0);
  return list.slice(offset, offset + limit);
}

const newest = (a: { created_at: string }, b: { created_at: string }) => b.created_at.localeCompare(a.created_at);

type Route = [method: string, pattern: string, run: (ctx: Ctx) => unknown];

const routes: Route[] = [
  ["GET", "me", ({ user }) => publicUser(user)],
  [
    "PUT",
    "me",
    ({ user, body }) => {
      user.full_name = text(body.full_name, 80) || user.full_name;
      return publicUser(user);
    },
  ],

  ["GET", "me/addresses", ({ db, user }) => db.addresses.filter((a) => a.user_id === user.id)],
  [
    "POST",
    "me/addresses",
    ({ db, user, body }) => {
      const address = { id: newId(), user_id: user.id, ...addressFrom(body) };
      db.addresses.push(address);
      return address;
    },
  ],
  [
    "PUT",
    "me/addresses/:id",
    ({ db, user, params, body }) => {
      const address =
        db.addresses.find((a) => a.id === params[0] && a.user_id === user.id) ?? fail(404, "Address not found.");
      return Object.assign(address, addressFrom(body));
    },
  ],
  [
    "DELETE",
    "me/addresses/:id",
    ({ db, user, params }) => {
      const index = db.addresses.findIndex((a) => a.id === params[0] && a.user_id === user.id);
      if (index < 0) fail(404, "Address not found.");
      if (db.requests.some((r) => r.address_id === params[0])) {
        fail(409, "This address is used by a request, so it can't be deleted.");
      }
      db.addresses.splice(index, 1);
      return null;
    },
  ],

  [
    "POST",
    "tailors/apply",
    ({ db, user, body }) => {
      if (tailorOf(db, user)) fail(409, "You already applied.");
      const tailor: DemoTailor = {
        id: newId(),
        user_id: user.id,
        ...profileFrom(body),
        status: "pending",
        is_available: false,
        rating: null,
        ratings_count: 0,
      };
      db.tailors.push(tailor);
      user.role = "tailor";
      return tailorProfile(db, tailor);
    },
  ],
  ["GET", "tailors/me/profile", (ctx) => tailorProfile(ctx.db, requireTailor(ctx))],
  [
    "PUT",
    "tailors/me/profile",
    (ctx) => tailorProfile(ctx.db, Object.assign(requireTailor(ctx), profileFrom(ctx.body))),
  ],
  [
    "PUT",
    "tailors/me/availability",
    (ctx) => {
      const tailor = requireTailor(ctx);
      if (tailor.status !== "approved") fail(403, "Your workshop needs approval first.");
      tailor.is_available = Boolean(ctx.body.is_available);
      return tailorProfile(ctx.db, tailor);
    },
  ],
  [
    "GET",
    "tailors/me/prices",
    (ctx) => {
      const tailor = requireTailor(ctx);
      return ctx.db.prices.filter((p) => p.tailor_id === tailor.id);
    },
  ],
  [
    "POST",
    "tailors/me/prices",
    (ctx) => {
      const tailor = requireTailor(ctx);
      const service_type = text(ctx.body.service_type, 20);
      const item_type = text(ctx.body.item_type, 40).toLowerCase();
      if (!service_type || !item_type) fail(422, "Choose a service and an item.");
      const price = positive(ctx.body.price, "Price");
      const found = ctx.db.prices.find(
        (p) => p.tailor_id === tailor.id && p.service_type === service_type && p.item_type === item_type,
      );
      if (found) return Object.assign(found, { price });
      const row = { id: newId(), tailor_id: tailor.id, service_type, item_type, price };
      ctx.db.prices.push(row);
      return row;
    },
  ],
  [
    "DELETE",
    "tailors/me/prices/:id",
    (ctx) => {
      const tailor = requireTailor(ctx);
      const index = ctx.db.prices.findIndex((p) => p.id === ctx.params[0] && p.tailor_id === tailor.id);
      if (index < 0) fail(404, "Price not found.");
      ctx.db.prices.splice(index, 1);
      return null;
    },
  ],
  [
    "GET",
    "tailors/me/offers",
    (ctx) => {
      requireRole(ctx.user, "tailor");
      const tailor = tailorOf(ctx.db, ctx.user);
      if (!tailor) return [];
      const status = ctx.query.get("status");
      const mine = ctx.db.offers
        .filter((o) => o.tailor_id === tailor.id && (!status || o.status === status))
        .sort(newest);
      return paginate(mine, ctx.query).map((o) => offerView(ctx.db, o));
    },
  ],

  ["GET", "offers/:id", (ctx) => offerView(ctx.db, myOffer(ctx))],
  [
    "POST",
    "offers/:id/accept",
    (ctx) => {
      const offer = myOffer(ctx);
      if (offer.status !== "pending") fail(409, "This offer is no longer open.");
      offer.proposed_price = positive(ctx.body.proposed_price, "Price");
      offer.proposed_days = positive(ctx.body.proposed_days, "Days");
      offer.status = "accepted";
      return offerView(ctx.db, offer);
    },
  ],
  [
    "POST",
    "offers/:id/decline",
    (ctx) => {
      const offer = myOffer(ctx);
      if (offer.status !== "pending") fail(409, "This offer is no longer open.");
      offer.status = "declined";
      return offerView(ctx.db, offer);
    },
  ],

  [
    "GET",
    "requests",
    ({ db, user, query }) => {
      const tailor = tailorOf(db, user);
      const mine = db.requests
        .filter((r) => (user.role === "tailor" ? r.tailor_id === tailor?.id : r.customer_id === user.id))
        .sort(newest);
      return paginate(mine, query).map((r) => requestView(db, r, user));
    },
  ],
  [
    "POST",
    "requests",
    ({ db, user, body, headers }) => {
      requireRole(user, "customer");
      const key = headers["x-idempotency-key"] ? `${user.id}:${headers["x-idempotency-key"]}` : "";
      const repeat = db.requests.find((r) => r.id === db.idempotency.get(key));
      if (repeat) return requestView(db, repeat, user);

      const address =
        db.addresses.find((a) => a.id === body.address_id && a.user_id === user.id) ??
        fail(422, "Choose one of your saved addresses.");
      const items = (Array.isArray(body.items) ? (body.items as Body[]) : []).map((i) => ({
        item_type: text(i.item_type, 40),
        quantity: Math.min(positive(i.quantity, "Quantity"), 100),
        notes: text(i.notes, 300),
      }));
      if (!items.length) fail(422, "Add at least one item.");

      const request: DemoRequest = {
        id: newId(),
        customer_id: user.id,
        address_id: address.id,
        service_type: text(body.service_type, 20),
        status: "pending",
        items,
        photo_keys: Array.isArray(body.photo_keys) ? body.photo_keys.map(String).slice(0, 6) : [],
        notes: text(body.notes),
        created_at: iso(),
        dispatched_at: Date.now(),
        search_widened: false,
        tailor_id: null,
        agreed_price: null,
        agreed_days: null,
        pickup_code: null,
        return_code: null,
        history: [],
      };
      if (request.service_type === "ironing") {
        const minimum = Number(db.settings.find((s) => s.key === "IRONING_MIN_ORDER_AMOUNT")?.value ?? 50);
        const local = db.tailors.find((t) => t.area === address.area && t.status === "approved");
        if (local && estimate(db, local.id, request) < minimum) {
          fail(422, `Ironing orders start at EGP ${minimum}. Add a few more items.`);
        }
      }
      db.requests.push(request);
      if (key) db.idempotency.set(key, request.id);
      dispatch(db, request);
      return requestView(db, request, user);
    },
  ],
  ["GET", "requests/:id", (ctx) => requestView(ctx.db, findRequest(ctx), ctx.user)],
  [
    "POST",
    "requests/:id/cancel",
    (ctx) => {
      const request = findRequest(ctx);
      if (request.customer_id !== ctx.user.id) fail(403, "Only the customer can cancel.");
      if (!["pending", "confirmed"].includes(request.status)) {
        fail(409, "This request can no longer be cancelled.");
      }
      setStatus(request, "cancelled");
      ctx.db.offers
        .filter((o) => o.request_id === request.id && OPEN_OFFERS.includes(o.status))
        .forEach((o) => (o.status = "expired"));
      return requestView(ctx.db, request, ctx.user);
    },
  ],
  [
    "GET",
    "requests/:id/offers",
    (ctx) => {
      const request = findRequest(ctx);
      if (request.customer_id !== ctx.user.id) fail(403, "Only the customer can see these offers.");
      return ctx.db.offers
        .filter((o) => o.request_id === request.id && ["accepted", "chosen"].includes(o.status))
        .map((o) => ({
          id: o.id,
          request_id: o.request_id,
          status: o.status,
          proposed_price: o.proposed_price,
          proposed_days: o.proposed_days,
          distance_km: o.distance_km,
          tailor: tailorSummary(ctx.db, ctx.db.tailors.find((t) => t.id === o.tailor_id)!),
        }));
    },
  ],
  [
    "POST",
    "requests/:id/choose-offer",
    (ctx) => {
      const request = findRequest(ctx);
      if (request.customer_id !== ctx.user.id) fail(403, "Only the customer can choose.");
      if (request.status !== "pending") fail(409, "A tailor was already chosen.");
      const offer =
        ctx.db.offers.find(
          (o) => o.id === ctx.body.offer_id && o.request_id === request.id && o.status === "accepted",
        ) ?? fail(404, "That offer isn't available any more.");
      ctx.db.offers
        .filter((o) => o.request_id === request.id)
        .forEach((o) => (o.status = o.id === offer.id ? "chosen" : "rejected"));
      Object.assign(request, {
        tailor_id: offer.tailor_id,
        agreed_price: offer.proposed_price,
        agreed_days: offer.proposed_days,
        pickup_code: code(),
        return_code: code(),
      });
      setStatus(request, "confirmed");
      return requestView(ctx.db, request, ctx.user);
    },
  ],
  [
    "POST",
    "requests/:id/handoff/verify",
    (ctx) => {
      const request = findRequest(ctx);
      const stage = ctx.body.stage;
      const expected = stage === "pickup" ? request.pickup_code : request.return_code;
      const needed = stage === "pickup" ? "confirmed" : "ready";
      if (request.status !== needed) fail(409, "This handoff isn't due yet.");
      if (!expected || ctx.body.code !== expected) fail(400, "That code doesn't match. Check it and try again.");
      if (stage === "pickup") {
        setStatus(request, "picked_up");
      } else {
        setStatus(request, "returned");
        setStatus(request, "delivered");
      }
      return requestView(ctx.db, request, ctx.user);
    },
  ],
  [
    "POST",
    "requests/:id/status",
    (ctx) => {
      const tailor = requireTailor(ctx);
      const request = findRequest(ctx);
      if (request.tailor_id !== tailor.id) fail(403, "This job isn't assigned to you.");
      const next = String(ctx.body.status);
      const from: Record<string, string> = { in_progress: "picked_up", ready: "in_progress" };
      if (from[next] !== request.status) fail(409, "That status change isn't allowed right now.");
      setStatus(request, next, text(ctx.body.note, 300) || undefined);
      return requestView(ctx.db, request, ctx.user);
    },
  ],
  [
    "GET",
    "requests/:id/messages",
    (ctx) => {
      const request = findRequest(ctx);
      return ctx.db.messages.filter((m) => m.request_id === request.id);
    },
  ],
  [
    "POST",
    "requests/:id/messages",
    (ctx) => {
      const request = findRequest(ctx);
      if (!request.tailor_id) fail(409, "Choose a tailor before sending messages.");
      const body = text(ctx.body.body, 1000);
      if (!body) fail(422, "Write a message first.");
      const message = { id: newId(), request_id: request.id, sender_id: ctx.user.id, body, created_at: iso() };
      ctx.db.messages.push(message);
      return message;
    },
  ],

  [
    "POST",
    "uploads/presign",
    ({ db, body }) => {
      const name = text(body.filename, 80).replace(/[^\w.-]+/g, "_") || "photo.jpg";
      const key = `requests/${newId()}-${name}`;
      db.pendingUploads.add(key);
      return { upload_url: `/api/demo/upload/${key}`, storage_key: key };
    },
  ],

  [
    "GET",
    "admin/tailors",
    ({ db, query }) => {
      const status = query.get("status");
      return paginate(
        db.tailors.filter((t) => !status || t.status === status),
        query,
      ).map((t) => tailorProfile(db, t));
    },
  ],
  [
    "POST",
    "admin/tailors/:id/approve",
    ({ db, params }) => {
      const tailor = db.tailors.find((t) => t.id === params[0]) ?? fail(404, "Tailor not found.");
      tailor.status = "approved";
      return tailorProfile(db, tailor);
    },
  ],
  [
    "POST",
    "admin/tailors/:id/suspend",
    ({ db, params }) => {
      const tailor = db.tailors.find((t) => t.id === params[0]) ?? fail(404, "Tailor not found.");
      tailor.status = "suspended";
      tailor.is_available = false;
      return tailorProfile(db, tailor);
    },
  ],
  [
    "GET",
    "admin/requests",
    ({ db, user, query }) =>
      paginate([...db.requests].sort(newest), query).map((r) => requestView(db, r, user)),
  ],
  ["GET", "admin/settings", ({ db }) => db.settings],
  [
    "PUT",
    "admin/settings/:id",
    ({ db, params, body }) => {
      const setting = db.settings.find((s) => s.key === params[0]) ?? fail(404, "Setting not found.");
      setting.value = String(positive(body.value, "Value"));
      return setting;
    },
  ],
];

function match(method: string, path: string) {
  const parts = path.split("/");
  for (const [m, pattern, run] of routes) {
    const expected = pattern.split("/");
    if (m !== method || expected.length !== parts.length) continue;
    if (expected.every((e, i) => e === ":id" || e === parts[i])) {
      return { run, params: parts.filter((_, i) => expected[i] === ":id").map(decodeURIComponent) };
    }
  }
  return null;
}

export async function handleDemo(call: BackendCall): Promise<Response> {
  const db = demoStore();
  try {
    const body = (call.body ? JSON.parse(call.body) : {}) as Body;
    tick(db);
    if (call.path.startsWith("auth/")) return Response.json(auth(db, call.path, body));

    const session = call.token ? db.tokens.get(call.token) : undefined;
    const user =
      (session?.kind === "access" ? db.users.find((u) => u.id === session.userId) : undefined) ??
      fail(401, "Sign in to continue.");
    if (call.path.startsWith("admin/")) requireRole(user, "admin");

    const found = match(call.method, call.path) ?? fail(404, "Not found.");
    const result = found.run({
      db,
      user,
      body,
      params: found.params,
      query: new URLSearchParams(call.search),
      headers: call.headers ?? {},
    });
    return result === null ? new Response(null, { status: 204 }) : Response.json(result);
  } catch (error) {
    if (error instanceof HttpError) return Response.json({ detail: error.message }, { status: error.status });
    if (error instanceof SyntaxError) return Response.json({ detail: "Invalid request." }, { status: 400 });
    console.error(error);
    return Response.json({ detail: "The demo server hit an error." }, { status: 500 });
  }
}
