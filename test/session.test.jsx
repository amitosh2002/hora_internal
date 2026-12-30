import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { openApp, serve } from "./helpers";

// Which backend requests go to, and when a login is over.

beforeEach(() => localStorage.clear());

const load = async () => {
  vi.resetModules();
  return { ...(await import("../src/services/regions")), ...(await import("../src/services/api")), ...(await import("../src/services/client")) };
};

describe("regions", () => {
  it("shows the region that requests really go to when none was chosen", async () => {
    // The sidebar used to say DEV while requests went to production.
    await openApp("/");
    expect(await screen.findByLabelText("Region")).toHaveValue("PROD");
    const { session } = await import("../src/services/api");
    expect(session.http.defaults.baseURL).toBe("https://api.hora.team");
  });

  it("keeps showing the region this tab changes when another tab switches", async () => {
    await openApp("/");
    await screen.findByLabelText("Region");
    localStorage.setItem("hora_region", "DEV"); // the other tab
    const toggle = screen.getByRole("button", { name: "Sidebar" });
    fireEvent.click(toggle);
    fireEvent.click(toggle);

    expect(screen.getByLabelText("Region")).toHaveValue("PROD");
    const { session } = await import("../src/services/api");
    expect(session.http.defaults.baseURL).toBe("https://api.hora.team");
  });

  it("ignores an unknown saved region", async () => {
    localStorage.setItem("hora_region", "toString");
    expect((await load()).getRegion()).toBe("PROD");
  });

  it("keeps one login per region, and moves the old shared one to the region in use", async () => {
    localStorage.setItem("hora_region", "STAGE");
    localStorage.setItem("internal_token", "old");
    const { session } = await load();
    expect(session.hasSession()).toBe(true);
    expect(localStorage.getItem("internal_token:STAGE")).toBe("old");
    expect(localStorage.getItem("internal_token")).toBeNull();

    localStorage.setItem("hora_region", "PROD");
    expect((await load()).session.hasSession()).toBe(false);
  });
});

describe("when a login is over", () => {
  const request = async (status, message) => {
    const { createClient } = await load();
    const onSignedOut = vi.fn();
    localStorage.setItem("key", "tok");
    const client = createClient({ baseURL: "https://x.test", tokenKey: "key", onSignedOut });
    serve(client.http, { "GET /thing": [status, { message }], "POST /api/internal/auth/login": [status, { message }] });
    return { client, onSignedOut };
  };

  it.each([
    [401, "Unauthorized: Account is disabled or no longer exists", true],
    // The backend answers 403, not 401, for an expired token.
    [403, "Forbidden: Invalid or expired token", true],
    [403, "Forbidden: Minimum access level 400 required. Your level: 200", false],
    [500, "Internal server error", false],
  ])("%i %s signs out: %s", async (status, message, signsOut) => {
    const { client, onSignedOut } = await request(status, message);
    await expect(client.http.get("/thing")).rejects.toThrow();
    expect(onSignedOut).toHaveBeenCalledTimes(signsOut ? 1 : 0);
    expect(client.hasSession()).toBe(!signsOut);
  });

  it("a wrong password is not an ended login", async () => {
    const { client, onSignedOut } = await request(401, "Invalid credentials");
    await expect(client.login("a@b.co", "x")).rejects.toThrow();
    expect(onSignedOut).not.toHaveBeenCalled();
  });
});

describe("signing in and out", () => {
  it("signs in, then out", async () => {
    localStorage.setItem("internal_token:DEMO", "demo");
    await openApp("/login", {
      token: null,
      routes: { "POST /api/internal/auth/login": [200, { token: "new", user: { id: "me", name: "Sam", accessType: 400 } }] },
    });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "sam@example.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "correct horse" } });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Service Control Center")).toBeInTheDocument();
    expect(screen.getByText("Admin")).toBeInTheDocument();
    expect(localStorage.getItem("internal_token:PROD")).toBe("new");

    fireEvent.click(screen.getByRole("button", { name: "Log out" }));
    expect(await screen.findByText("Welcome back")).toBeInTheDocument();
    expect(localStorage.getItem("internal_token:PROD")).toBeNull();
    expect(localStorage.getItem("internal_token:DEMO")).toBeNull();
  });

  it("does not guess who is signed in when the account cannot be loaded", async () => {
    // It used to show "Super Admin" until the account arrived.
    await openApp("/", { routes: { "GET /api/internal/auth/me": [500, {}] } });
    expect(await screen.findByRole("button", { name: "Try again" })).toBeInTheDocument();
    // A region that is down must not lock staff out of the others.
    expect(screen.getByLabelText("Region")).toBeEnabled();
    expect(screen.getByRole("button", { name: "Log out" })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText(/super admin/i)).not.toBeInTheDocument());
  });
});
