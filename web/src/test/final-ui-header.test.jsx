import React from "react";
import fs from "node:fs";
import path from "node:path";
import { beforeEach, expect, test, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../App.jsx";

vi.mock("../lib/api.js", () => ({
  getTalkTrack: vi.fn(async () => ({ talkTrack: [] })),
  getShelf: vi.fn(async () => ({ shelfUrl: "https://shelf.example" })),
  getCatalog: vi.fn(async () => ({ banner: "B", source: "mock", diagram: { title: "CIBA HITL", steps: [] } })),
  getInfo: vi.fn(async () => ({ source: "mock", realAvailable: false, version: "0.1.0" })),
  requestModeSwitch: vi.fn(async () => ({ source: "mock", realAvailable: false })),
  resetServer: vi.fn(async () => ({ ok: true })),
  runWrite: vi.fn(), approveCiba: vi.fn(), denyCiba: vi.fn(), expireCiba: vi.fn(), decodeToken: vi.fn(),
}));

beforeEach(() => { window.location.hash = ""; sessionStorage.clear(); globalThis.fetch = vi.fn(async () => ({ ok: true, json: async () => ({ shelfUrl: "https://shelf.example" }) })); });

test("shared compact tools retain both destinations, every tool and Shelf", async () => {
  const user = userEvent.setup();
  render(<App />);
  const nav = (await screen.findByTestId("top-menu")).parentElement.querySelector('nav[aria-label="Tabs"]');
  expect(within(nav).getByRole("link", { name: "Flow" })).toBeInTheDocument();
  expect(within(nav).getByRole("link", { name: "Live run" })).toBeInTheDocument();
  await user.click(within(nav).getByRole("link", { name: "Live run" }));
  expect(screen.getByTestId("run-write")).toBeInTheDocument();
  await user.click(screen.getByTestId("menu-button"));
  const sheet = screen.getByTestId("menu-sheet");
  expect(within(sheet).getByRole("link", { name: "Flow" })).toBeInTheDocument();
  const sheetMode = within(sheet).getByRole("group", { name: "Mode" });
  expect(within(sheetMode).getByRole("button", { name: "Mock" })).toHaveAttribute("aria-pressed", "true");
  expect(within(sheetMode).getByRole("button", { name: "Real" })).toHaveAttribute("aria-disabled", "true");
  for (const label of ["Present", "Talk track", "Postman", "v0.1.0", "Reset"]) expect(within(sheet).getByRole("button", { name: label })).toBeInTheDocument();
  expect(within(sheet).getByRole("link", { name: "Help" })).toHaveAttribute("href", "https://github.com/curtismu7/ciba-hitl-lab#readme");
  expect(within(sheet).getByRole("link", { name: "Shelf" })).toHaveAttribute("href", "https://shelf.example");
  await user.click(screen.getByTestId("view-menu"));
  await user.click(screen.getByTestId("view-theme-dark"));
  expect(document.documentElement).toHaveAttribute("data-theme", "dark");
  await user.click(screen.getByTestId("view-font-L"));
  expect(document.documentElement.style.getPropertyValue("--fs")).toBe("18px");
  // This CSS-consumption regression failed before the root rule was restored.
  // Production Chromium separately proves computed Medium/Large root and inherited header sizes.
  const css = fs.readFileSync(path.join(process.cwd(), "src", "app.css"), "utf8");
  expect(css).toMatch(/html\s*\{\s*font-size:\s*var\(--fs,\s*16px\);/);
});
