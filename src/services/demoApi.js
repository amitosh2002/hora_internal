import { createClient } from "./client";
import { tokenKeyFor } from "./regions";

// Client demos run on their own backend and database, so staff have a separate
// login there. See deploy/DEMO.md in Backend_SD.
export const DEMO_SIGNED_OUT = "toolbox:demo-signed-out";

export const demoBackendUrl = () => import.meta.env.VITE_DEMO_BACKEND_URL || "";

export const demoSession = createClient({
  baseURL: demoBackendUrl(),
  tokenKey: tokenKeyFor("DEMO"),
  onSignedOut: () => window.dispatchEvent(new Event(DEMO_SIGNED_OUT)),
});
