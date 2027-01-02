import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { openApp } from "./helpers";

// Each page against the backend's real rules: what a level may do, the values
// the models accept, and errors that are shown rather than swallowed.

beforeEach(() => localStorage.clear());

const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name) => fireEvent.click(screen.getByRole("button", { name }));

const FLAG = { id: "f1", key: "new_board", value: "enabled", active: true, category: "GENERAL" };
const SERVICE = { serviceId: "s1", key: "DORA", name: "Dora", planType: "PAID", isActive: true };
const PAIR = { _id: "p1", key: "LIMIT", value: "5", category: "General", isActive: true };
const CODE = { code: "ACME20", partnerName: "Acme", percentOff: 20, includesTrial: true, isActive: true, validUntil: null, projects: 3 };

describe("what each level is offered", () => {
  it("a viewer can read but not change", async () => {
    await openApp("/services", { level: 100, routes: { "GET /api/hora/v1/services": [200, { data: [SERVICE] }] } });
    expect(await screen.findByText("DORA")).toBeInTheDocument();
    expect(screen.getByRole("switch")).toBeDisabled();
    for (const name of [/New service/, /Edit/, /Delete/]) expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Client Demos" })).not.toBeInTheDocument();
  });

  it("only level 400 can delete a service, after confirming", async () => {
    const routes = { "GET /api/hora/v1/services": [200, { data: [SERVICE] }], "DELETE /api/hora/v1/services/s1": [200, { success: true }] };
    const { server } = await openApp("/services", { level: 400, routes });
    await screen.findByText("DORA");
    click("Delete");
    expect(server.sent("delete", "/api/hora/v1/services/s1")).toHaveLength(0);
    click("Yes");
    expect(await screen.findByText("Dora deleted")).toBeInTheDocument();
  });

  it("staff accounts are for super admins, who can set a password but not change themselves", async () => {
    const users = [{ _id: "me", name: "Sam", email: "sam@example.com", accessType: 500, isActive: true, createdAt: "2026-12-01" }, { _id: "u2", name: "Kit", email: "kit@example.com", accessType: 100, isActive: true, createdAt: "2026-12-01" }];
    const { server } = await openApp("/onboarding", {
      routes: { "GET /api/internal/users": [200, { data: users }], "POST /api/internal/auth/reset-password": [200, { success: true }] },
    });
    expect(await screen.findByLabelText("Access level of Sam")).toBeDisabled();
    expect(screen.getByLabelText("Access level of Kit")).toBeEnabled();

    fireEvent.click(within(screen.getByText("kit@example.com").closest("tr")).getByRole("button", { name: "Set password" }));
    type("New password", "a long password");
    click("Change password");
    expect(await screen.findByText("Password changed for Kit")).toBeInTheDocument();
    expect(server.sent("post", "/api/internal/auth/reset-password")).toEqual([{ email: "kit@example.com", newPassword: "a long password" }]);
  });
});

describe("lists", () => {
  it("say when they could not be loaded, and try again", async () => {
    let attempts = 0;
    await openApp("/featureflag", {
      routes: { "GET /api/internal/feature-flags": () => (attempts++ === 0 ? [500, { message: "Database is down" }] : [200, { data: [FLAG] }]) },
    });
    expect(await screen.findByText("Database is down")).toBeInTheDocument();
    click("Try again");
    // This flag has no description, which used to crash the search.
    expect(await screen.findByText("new_board")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "board" } });
    expect(screen.getByText("new_board")).toBeInTheDocument();
  });
});

describe("configuration", () => {
  it("offers only categories the backend accepts, and finds older spellings", async () => {
    const accepted = ["GENERAL", "SYSTEM", "UI", "AUTH", "API", "FEATURE_FLAG"];
    const { server } = await openApp("/config", {
      routes: { "GET /api/internal/config": [200, { data: [PAIR] }], "PUT /api/internal/config/p1": [200, { success: true }] },
    });
    await screen.findByText("LIMIT");
    click("General");
    expect(screen.getByText("LIMIT")).toBeInTheDocument();

    click("Edit");
    const select = within(screen.getByRole("dialog")).getByLabelText("Category");
    expect([...select.options].map((o) => o.value)).toEqual(accepted);
    expect(select).toHaveValue("GENERAL");
    fireEvent.change(select, { target: { value: "SYSTEM" } });
    click("Save changes");
    await screen.findByText("LIMIT updated");
    expect(server.sent("put", "/api/internal/config/p1")[0]).toMatchObject({ category: "SYSTEM", value: "5" });
  });
});

describe("saving", () => {
  const routes = (put) => ({ "GET /api/internal/config": [200, { data: [PAIR] }], "PUT /api/internal/config/p1": put });
  const editValue = async (value) => {
    await screen.findByText("LIMIT");
    click("Edit");
    fireEvent.change(within(screen.getByRole("dialog")).getByDisplayValue("5"), { target: { value } });
    click("Save changes");
  };

  it("stores values without stray spaces or line breaks", async () => {
    const { server } = await openApp("/config", { routes: routes([200, { success: true }]) });
    await editValue(" 5000\n");
    await screen.findByText("LIMIT updated");
    expect(server.sent("put", "/api/internal/config/p1")[0].value).toBe("5000");
  });

  it("cannot be dismissed halfway, and then shows why it failed", async () => {
    let answer;
    await openApp("/config", { routes: routes(() => new Promise((resolve) => { answer = resolve; })) });
    await editValue("6");
    await waitFor(() => expect(answer).toBeDefined());
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
    answer([500, { message: "Database is down" }]);
    expect(await screen.findByRole("alert")).toHaveTextContent("Database is down");
  });
});

describe("partner discounts", () => {
  const API = "/api/internal/partner-codes";

  it("creates a code with its discount", async () => {
    const { server } = await openApp("/partner-codes", { level: 400, routes: { [`GET ${API}`]: [200, { data: [] }], [`POST ${API}`]: [201, { data: CODE }] } });
    await screen.findByText("No partner codes found");
    click("New code");
    type("Code", "acme 20");
    type("Partner name", "Acme");
    type("Discount (%)", "20");
    click("Create code");
    expect(await screen.findByText("ACME20 created")).toBeInTheDocument();
    expect(server.sent("post", API)).toEqual([{ code: "ACME20", partnerName: "Acme", percentOff: 20, validUntil: null, includesTrial: true, isActive: true }]);
  });

  it("keeps the form open with the reason when saving is refused", async () => {
    await openApp("/partner-codes", { level: 400, routes: { [`GET ${API}`]: [200, { data: [CODE] }], [`PUT ${API}/ACME20`]: [400, { message: "The discount must be a whole number from 0 to 100." }] } });
    await screen.findByText("ACME20");
    click("Edit");
    click("Save changes");
    expect(await screen.findByRole("alert")).toHaveTextContent("The discount must be a whole number");
    expect(screen.getByLabelText("Partner name")).toHaveValue("Acme");
  });

  it("an editor can see codes but not change them", async () => {
    await openApp("/partner-codes", { level: 200, routes: { [`GET ${API}`]: [200, { data: [CODE] }] } });
    expect(await screen.findByText("20%")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit" })).not.toBeInTheDocument();
    expect(screen.getByRole("switch")).toBeDisabled();
  });
});

describe("client demos", () => {
  const API = "/api/internal/demos";
  const demo = { demoId: "d1", clientName: "Acme", status: "active", createdBy: "sam@example.com", expiresAt: "2027-01-10T00:00:00Z", openCount: 0 };

  const PASS = "POST /api/internal/auth/demo-pass";
  const noPass = { [PASS]: [404, { code: "DEMO_PASS_UNAVAILABLE" }] };

  it("needs no second login where the region gives a pass, and renews it before it ends", async () => {
    let made = 0;
    const { server, demoServer } = await openApp("/demos", {
      // 30 seconds is inside the renewal margin, so the next request needs a new one.
      routes: { [PASS]: () => [200, { pass: `pass-${++made}`, expiresIn: made === 1 ? 30 : 600 }] },
      demoRoutes: { [`GET ${API}`]: [200, { demos: [demo] }], [`POST ${API}/d1/revoke`]: [200, { demo }] },
    });
    await screen.findByText("Acme");
    expect(demoServer.headers()).toEqual(["Bearer pass-2"]);
    expect(screen.queryByText("Sign in to the demo server")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Sign out of demos/ })).not.toBeInTheDocument();

    click("End demo");
    click("Yes");
    await screen.findByText("The demo for Acme has ended");
    expect(new Set(demoServer.headers())).toEqual(new Set(["Bearer pass-2"]));
    expect(server.headers()).not.toContain("Bearer pass-2");
    expect(JSON.stringify({ ...localStorage })).not.toContain("pass-");
  });

  it("uses the pass, not an older demo login saved in the browser", async () => {
    localStorage.setItem("internal_token:DEMO", "old");
    const { demoServer } = await openApp("/demos", {
      routes: { [PASS]: [200, { pass: "pass", expiresIn: 600 }] },
      demoRoutes: { [`GET ${API}`]: [200, { demos: [] }] },
    });
    await screen.findByText("No demos yet");
    expect(demoServer.headers()).toEqual(["Bearer pass"]);
    expect(localStorage.getItem("internal_token:DEMO")).toBeNull();
  });

  it("offers the demo login, without trying forever, when the demo server refuses the pass", async () => {
    const { demoServer } = await openApp("/demos", {
      routes: { [PASS]: [200, { pass: "pass", expiresIn: 600 }] },
      demoRoutes: { [`GET ${API}`]: [403, { message: "Forbidden: Invalid or expired token" }] },
    });
    expect(await screen.findByText("Sign in to the demo server")).toBeInTheDocument();
    expect(demoServer.headers()).toHaveLength(1);
    expect(localStorage.getItem("internal_token:PROD")).toBe("tok");
  });

  it("can try again when the pass could not be made", async () => {
    let up = false;
    await openApp("/demos", {
      routes: { [PASS]: () => (up ? [200, { pass: "pass", expiresIn: 600 }] : [500, {}]) },
      demoRoutes: { [`GET ${API}`]: [200, { demos: [] }] },
    });
    expect(await screen.findByText("You could not be signed in to the demo server.")).toBeInTheDocument();
    up = true;
    click("Try again");
    expect(await screen.findByText("No demos yet")).toBeInTheDocument();
  });

  it("without a pass has its own login, then shows a new link once", async () => {
    const { server, demoServer } = await openApp("/demos", {
      routes: noPass,
      demoRoutes: {
        "POST /api/internal/auth/login": [200, { token: "demo-token", user: { id: "x", name: "Sam", accessType: 400 } }],
        [`GET ${API}`]: [200, { demos: [] }],
        [`POST ${API}`]: [201, { demo, link: "https://demo.hora.team/demo#secret" }],
      },
    });
    await screen.findByText("Sign in to the demo server");
    type("Email", "sam@example.com");
    type("Password", "demo password");
    click("Sign in");
    await screen.findByText("No demos yet");
    expect(localStorage.getItem("internal_token:PROD")).toBe("tok");

    click("New demo");
    type("Client name", "Acme");
    click("Create demo");
    expect(await screen.findByDisplayValue("https://demo.hora.team/demo#secret")).toBeInTheDocument();
    expect(demoServer.headers().at(-1)).toBe("Bearer demo-token");
    expect(server.headers()).not.toContain("Bearer demo-token");

    click("Done");
    expect(screen.queryByDisplayValue(/secret/)).not.toBeInTheDocument();
  });

  it("asks to sign in again when the demo login expires, leaving the main one alone", async () => {
    localStorage.setItem("internal_token:DEMO", "old");
    await openApp("/demos", { routes: noPass, demoRoutes: { [`GET ${API}`]: [403, { message: "Forbidden: Invalid or expired token" }] } });
    expect(await screen.findByText("Sign in to the demo server")).toBeInTheDocument();
    await waitFor(() => expect(localStorage.getItem("internal_token:DEMO")).toBeNull());
    expect(localStorage.getItem("internal_token:PROD")).toBe("tok");
  });
});
