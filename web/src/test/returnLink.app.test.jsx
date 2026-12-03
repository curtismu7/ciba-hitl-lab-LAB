// Opened from Customer Agent LAB: the strip and the header Back button show; nothing is preselected.
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import React from "react";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { returnLinkFor } from "../return-link/returnTargets.js";

vi.mock("../lib/api.js", () => ({
  getTalkTrack: vi.fn(async () => ({ talkTrack: [] })),
  getShelf: vi.fn(async () => ({ shelfUrl: "https://shelf.example" })),
  requestModeSwitch: vi.fn(),
  getCatalog: vi.fn(async () => ({
    banner: "B", source: "mock",
    persona: { sub: "user.0042", clientId: "web-banking" },
    agent: { clientId: "personal-agent" },
    gateway: { aud: "https://ai-gateway.invalid" },
    downstream: { aud: "https://api.downstream.invalid" },
    diagram: {
      title: "CIBA HITL", intro: "i",
      groups: { login: { label: "G1", color: "blue" } },
      nodes: [{ id: "app", label: "Application", kind: "login", x: 0, y: 0 }, { id: "gw", label: "Gateway", kind: "login", x: 300, y: 200 }],
      edges: [{ from: "app", to: "gw", dashed: false }],
      steps: [{ from: "app", to: "gw", label: "Step 1", what: "w", why: "y" }],
    },
  })),
  getInfo: vi.fn(async () => ({ source: "mock", realAvailable: false, realReason: "x", banner: "B" })),
  resetServer: vi.fn(), runWrite: vi.fn(), approveCiba: vi.fn(), denyCiba: vi.fn(), decodeToken: vi.fn(),
}));
import App from "../App.jsx";

afterEach(cleanup);

afterEach(() => { cleanup(); window.history.replaceState(null, "", "/"); sessionStorage.clear(); });

const NOTE = { name: "Opened from Customer Agent LAB" };

describe("return link", () => {
  it("the vendored files match return-link.sha256, which names the parent commit", () => {
    const dir = path.join(process.cwd(), "src", "return-link");
    const text = fs.readFileSync(path.join(dir, "return-link.sha256"), "utf8");
    expect(text.split("\n")[0]).toMatch(/^# vendored byte for byte from curtismu7\/AI-DEMO-Standalone shared\/return-link at [0-9a-f]{7,40}/);
    const pins = text.split("\n").filter((l) => l && !l.startsWith("#")).map((l) => l.split(/\s+/));
    expect(pins.map(([, f]) => f).sort()).toEqual(["ReturnLink.jsx", "ReturnLink.test.jsx", "returnTargets.js"]);
    for (const [h, f] of pins) expect(createHash("sha256").update(fs.readFileSync(path.join(dir, f))).digest("hex"), f).toBe(h);
  });

  it("?from=customer-agent: shell bar first, the strip first in main (no banner above it), header Back in the shell bar TopMenu", async () => {
    window.history.replaceState(null, "", "/?from=customer-agent&uc=UC-LEARN14&vertical=banking");
    render(<App />);
    const note = await screen.findByRole("note", NOTE);
    expect(note.textContent).toContain("UC-LEARN14");
    expect(document.querySelector("main#main").firstElementChild).toBe(note);
    expect(screen.queryByTestId("banner")).toBeNull();
    expect(document.querySelector("header.shell-bar").nextElementSibling).toBe(document.querySelector("main#main"));
    expect(document.querySelector("header.shell-bar .top-menu button.return-link--header")).not.toBeNull();
    expect(screen.getAllByRole("button", { name: /Back to Customer Agent LAB/ })).toHaveLength(2);
  });

  it("?from=ai-demo-standalone: the strip first in main, header Back in the tools", async () => {
    window.history.replaceState(null, "", "/?from=ai-demo-standalone&uc=UC-LEARN14");
    render(<App />);
    const note = await screen.findByRole("note", { name: "Opened from AI Demo Standalone" });
    expect(note.textContent).toContain("UC-LEARN14");
    expect(document.querySelector("main#main").firstElementChild).toBe(note);
    expect(screen.getAllByRole("button", { name: /Back to AI Demo Standalone/ })).toHaveLength(2);
  });

  it("no from, an unknown from or a bad id: no strip, no button", async () => {
    for (const q of ["/", "/?from=elsewhere&uc=UC-LEARN14", "/?from=customer-agent&uc=%3Cb%3E", "/?from=customer-agent&uc=UC-LEARN14&vertical=a%20b"]) {
      window.history.replaceState(null, "", q);
      render(<App />);
      await screen.findByTestId("mode-badge");
      expect(screen.queryByRole("button", { name: /Back to/ })).toBeNull();
      expect(screen.queryByRole("note", NOTE)).toBeNull();
      cleanup();
    }
  });

  it("Back goes to the proxy path behind the lab proxy, to the direct URL on the app's own port", () => {
    window.history.replaceState(null, "", "/ciba-hitl-lab/?from=customer-agent&uc=UC-LEARN14");
    expect(returnLinkFor("ciba-hitl-lab").href).toBe("/customer-agent/?returned=ciba-hitl-lab&uc=UC-LEARN14");
    window.history.replaceState(null, "", "/?from=customer-agent&uc=UC-LEARN14");
    expect(returnLinkFor("ciba-hitl-lab").href).toBe("http://127.0.0.1:5603/?returned=ciba-hitl-lab&uc=UC-LEARN14");
  });
});
