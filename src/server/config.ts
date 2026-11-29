import "server-only";

const apiUrl = () => process.env.TAILOREG_API_URL?.trim().replace(/\/+$/, "") ?? "";

export const serverConfig = {
  get apiUrl() {
    return apiUrl();
  },
  get apiPrefix() {
    return (process.env.TAILOREG_API_PREFIX ?? "/api/v1").replace(/\/+$/, "");
  },
  /** With no API URL the app runs against the built-in in-memory demo. */
  get demo() {
    return apiUrl() === "";
  },
  get mediaBaseUrl() {
    return process.env.TAILOREG_MEDIA_BASE_URL?.trim().replace(/\/+$/, "") ?? "";
  },
};
