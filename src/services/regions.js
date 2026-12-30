// The Hora backends ToolBox can manage. Each has its own staff accounts, so
// each keeps its own login token.

export const REGIONS = {
  DEV: "https://hora-dev-backend.onrender.com",
  STAGE: "https://backend-sd-c6i1.onrender.com",
  PROD: "https://api.hora.team",
};

const REGION_KEY = "hora_region";
const LEGACY_TOKEN_KEY = "internal_token";

// Read once: the API client keeps the region it started with, while another tab
// can change the saved one. The region shown must be the one being changed.
const saved = localStorage.getItem(REGION_KEY);
const region = Object.hasOwn(REGIONS, saved ?? "") ? saved : "PROD";

/** The region this tab's requests go to. Everything that shows a region must read it from here. */
export const getRegion = () => region;

/** Reloads, so no data from the previous region stays on screen. */
export const switchRegion = (next) => {
  localStorage.setItem(REGION_KEY, next);
  window.location.reload();
};

export const tokenKeyFor = (name) => `internal_token:${name}`;

/** One token used to be shared by all regions; it belongs to the region in use. */
export const migrateLegacyToken = () => {
  const legacy = localStorage.getItem(LEGACY_TOKEN_KEY);
  if (!legacy) return;
  const key = tokenKeyFor(getRegion());
  if (!localStorage.getItem(key)) localStorage.setItem(key, legacy);
  localStorage.removeItem(LEGACY_TOKEN_KEY);
};
