import { session } from "./api";
import { createClient } from "./client";
import { tokenKeyFor } from "./regions";

// Client demos run on their own backend and database. Staff reach it with a
// short pass from the region they are signed in to. A region that gives none
// leaves the demo server's own accounts. See deploy/DEMO.md in Backend_SD.
export const DEMO_SIGNED_OUT = "toolbox:demo-signed-out";

const PASS_PATH = "/api/internal/auth/demo-pass";
const RENEW_BEFORE_MS = 60_000;

export const demoBackendUrl = () => import.meta.env.VITE_DEMO_BACKEND_URL || "";

let pass = null; // { token, expiresAt }, kept in memory only

const getPass = async () => {
  const { data } = await session.http.post(PASS_PATH);
  pass = { token: data.pass, expiresAt: Date.now() + data.expiresIn * 1000 };
};

const client = createClient({
  baseURL: demoBackendUrl(),
  tokenKey: tokenKeyFor("DEMO"),
  onSignedOut: () => {
    pass = null;
    window.dispatchEvent(new Event(DEMO_SIGNED_OUT));
  },
});

client.http.interceptors.request.use(async (config) => {
  if (!pass) return config;
  if (pass.expiresAt - Date.now() < RENEW_BEFORE_MS) await getPass();
  config.headers.Authorization = `Bearer ${pass.token}`;
  return config;
});

export const demoSession = {
  ...client,
  hasPass: () => pass !== null,
  /** Signs in with a pass where the region gives one. Resolves to whether there is a login to use. */
  connect: async () => {
    try {
      await getPass();
      client.logout(); // a saved demo login would be sent instead of the pass
      return true;
    } catch (error) {
      if (error.response?.status === 404) return client.hasSession();
      throw error;
    }
  },
  logout: () => {
    pass = null;
    client.logout();
  },
};
