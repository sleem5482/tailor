# TailorEG Web

The web interface for the TailorEG API, an Uber-style tailoring marketplace in Egypt
(alteration, repair, ironing). It covers customers, tailors and admins, in English and
Arabic, with light and dark themes, on phone and desktop.

Built with Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 and TanStack Query.

## Run it

Needs Node.js 20.9 or newer.

```bash
npm install
npm run dev          # http://localhost:3000
```

Production:

```bash
npm run build
npm run start
```

## Demo mode

With no `TAILOREG_API_URL`, the app runs on a built-in pretend backend. No database or
API is needed. The sign-in page shows one-click demo accounts.

| Role     | Phone           | Password      |
| -------- | --------------- | ------------- |
| Customer | `+201000000001` | `password123` |
| Tailor   | `+201000000002` | `password123` |
| Admin    | `+201000000000` | `password123` |

The one-time code is `123456`. Demo data is held in memory and resets when the server
restarts. To try a whole order, sign in as the customer in one browser and as the tailor
in a private window.

Demo mode is for showing the app. Set `TAILOREG_API_URL` before real users reach it.

## Connect your API

```bash
cp .env.example .env.local
```

| Variable                  | Default   | What it does                                                      |
| ------------------------- | --------- | ----------------------------------------------------------------- |
| `TAILOREG_API_URL`        | empty     | API origin, for example `http://localhost:8000`. Empty means demo. |
| `TAILOREG_API_PREFIX`     | `/api/v1` | Must match the API's `API_V1_PREFIX`.                             |
| `TAILOREG_MEDIA_BASE_URL` | empty     | Public base URL of the photo storage. Photos load from here.      |

Restart the app after changing them.

The browser never calls the API directly. It calls this app, which adds the access token
and refreshes it when it expires. Tokens stay in httpOnly cookies, so the API needs no
CORS setup. Photo uploads are the exception: the browser sends them straight to the
presigned URL, so your storage must accept a cross-origin `PUT` from this site.

## Check these against your API

The interface was built from the API's README, which lists endpoints but not their data
formats. The formats below are **assumptions**. Compare them with `/openapi.json`.

### Sent by the app

| Call                                  | Body                                                                                             |
| ------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `POST /auth/register`                 | `phone`, `password`, `role`, `full_name?`                                                        |
| `POST /auth/login`                    | `phone`, `password`                                                                              |
| `POST /auth/otp/request`              | `phone`                                                                                          |
| `POST /auth/otp/verify`               | `phone`, `code`                                                                                  |
| `POST /auth/refresh`                  | `refresh_token`                                                                                  |
| `PUT /me`                             | `full_name`                                                                                      |
| `POST`, `PUT /me/addresses`           | `label`, `street`, `building`, `floor`, `apartment`, `area`, `city`, `latitude`, `longitude`     |
| `POST /tailors/apply`, `PUT .../profile` | `workshop_name`, `workshop_address`, `area`, `city`, `latitude`, `longitude`, `service_radius_km`, `services[]` |
| `PUT /tailors/me/availability`        | `is_available`                                                                                   |
| `POST /tailors/me/prices`             | `service_type`, `item_type`, `price`                                                             |
| `POST /uploads/presign`               | `filename`, `content_type`                                                                       |
| `POST /requests`                      | `service_type`, `address_id`, `items[{item_type, quantity, notes?}]`, `photo_keys[]`, `notes?`   |
| `POST /requests/{id}/choose-offer`    | `offer_id`                                                                                       |
| `POST /offers/{id}/accept`            | `proposed_price`, `proposed_days`                                                                |
| `POST /offers/{id}/decline`           | `reason?`                                                                                        |
| `POST /requests/{id}/handoff/verify`  | `stage`, `code`                                                                                  |
| `POST /requests/{id}/status`          | `status`, `note?`                                                                                |
| `POST /requests/{id}/messages`        | `body`                                                                                           |
| `PUT /admin/settings/{key}`           | `value`                                                                                          |

### Expected back

- Sign-in calls return `access_token` and `refresh_token`.
- `GET /me` returns `id`, `phone`, `full_name`, `role` (`customer`, `tailor`, `admin`).
- Presign returns `upload_url` and `storage_key`.
- Request status is one of `pending`, `confirmed`, `picked_up`, `in_progress`, `ready`,
  `returned`, `delivered`, `cancelled`, `expired`.
- A request includes `items`, and after confirmation `tailor`, `address`, `agreed_price`.
  The customer also receives `pickup_code` and `return_code`.
- Lists are a plain array, or wrapped in `items`, `results` or `data`.

All reading of API responses happens in `src/lib/normalize.ts`. If a field is named
differently, fix it there. Request bodies are built in `src/components/views/`.

## Limits

- It has been tested against the demo backend only, not your FastAPI service.
- The API lists no photo download endpoint, hence `TAILOREG_MEDIA_BASE_URL`.
- The API lists no rating endpoint, so ratings are shown but cannot be given.
- The tailor's job list assumes `GET /requests` returns the jobs assigned to that tailor.
- The API has no push channel, so live screens refresh every 4 to 15 seconds.

## Where things are

| Path                   | Contents                                     |
| ---------------------- | -------------------------------------------- |
| `src/app/[lang]/`      | Pages, one folder per route                  |
| `src/app/api/`         | Sign-in, API proxy, photo routes             |
| `src/components/views` | Screens for customer, tailor, admin, shared  |
| `src/components/ui`    | Buttons, fields, dialogs and other basics    |
| `src/lib/`             | Types, API calls, formatting, translations   |
| `src/server/`          | Server settings, session cookies, demo backend |
| `src/app/globals.css`  | Colours and visual style                     |
| `src/proxy.ts`         | Language and signed-out redirects            |
