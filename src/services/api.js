import { createClient } from "./client";
import { REGIONS, getRegion, migrateLegacyToken, tokenKeyFor } from "./regions";

migrateLegacyToken();

export const session = createClient({
  baseURL: REGIONS[getRegion()],
  tokenKey: tokenKeyFor(getRegion()),
  onSignedOut: () => {
    if (window.location.pathname !== "/login") window.location.assign("/login");
  },
});

export default session.http;
