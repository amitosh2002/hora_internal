import { vi } from "vitest";
import { render } from "@testing-library/react";

/** Answer a client's requests from `routes` ("GET /path": [status, data] or a function), without a network. */
export const serve = (http, routes) => {
  const adapter = vi.fn(async (config) => {
    const route = routes[`${config.method.toUpperCase()} ${config.url}`];
    if (!route) throw new Error(`Unexpected request: ${config.method} ${config.url}`);
    const [status, data] = typeof route === "function" ? await route(config) : route;
    const response = { status, data, config, headers: {} };
    if (status < 400) return response;
    throw Object.assign(new Error(`status ${status}`), { config, response });
  });
  http.defaults.adapter = adapter;
  return {
    /** Bodies sent to a route, parsed. */
    sent: (method, url) => adapter.mock.calls.map(([c]) => c).filter((c) => c.method === method && c.url === url).map((c) => c.data && JSON.parse(c.data)),
    headers: () => adapter.mock.calls.map(([c]) => c.headers.Authorization),
  };
};

/** Start the whole app at a path, as a fresh page load would. */
export const openApp = async (path, { level = 500, routes = {}, token = "tok", demoRoutes } = {}) => {
  vi.resetModules();
  window.history.replaceState(null, "", path);
  if (token) localStorage.setItem("internal_token:PROD", token);
  const { session } = await import("../src/services/api");
  const { demoSession } = await import("../src/services/demoApi");
  const server = serve(session.http, {
    "GET /api/internal/auth/me": [200, { user: { _id: "me", name: "Sam", email: "sam@example.com", accessType: level } }],
    ...routes,
  });
  const demoServer = serve(demoSession.http, demoRoutes || {});
  const { default: App } = await import("../src/App");
  render(<App />);
  return { server, demoServer };
};
