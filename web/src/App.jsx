import React, { useCallback, useEffect, useState } from "react";
import { getShelf } from "./lib/api.js";
import VerifyMark from "./components/VerifyMark.jsx";
import { applyFontSize } from "./top-menu/TopMenu.jsx";
// Opened from Customer Agent LAB (UC-LEARN14 routes here): strip + header Back only; no scenario or vertical is preselected.
import ReturnLink from "./return-link/ReturnLink.jsx";
import { getCatalog, getInfo, getTalkTrack, requestModeSwitch, resetServer, runWrite, approveCiba, denyCiba, expireCiba } from "./lib/api.js";
import TopMenu from "./top-menu/TopMenu";
import TalkTrackDialog from "./talk-track/TalkTrackDialog.jsx";
import FlowTab from "./tabs/FlowTab.jsx";
import RunTab from "./tabs/RunTab.jsx";
import RunObs, { headOf } from "./components/RunObs.jsx";
import ModeModal from "./mode-modal/ModeModal.jsx";

export const TABS = [["flow", "Flow"], ["run", "Live run"]];
// The Real-or-mock modal (shared mode-modal) replaces the simulation banner. Until /api/info has answered (and if the load fails) it shows nothing (mode null),
// so a Real lab never flashes MOCK. Real is narrow (server/src/realPingOne.js realRun): only the agent's client-credentials token and the RFC 8693 exchange are
// live calls; the REAL line names every leg that stays simulated (the same list as the run's `simulatedLegs`).
export const MODE_LINES = {
  mock: "Everything here is simulated: in-process mock IAM, Authorize policy, CIBA, gateway and MCP/RS. No tenant and no outbound network; tokens are mock and labelled.",
  real: "Two calls are real, against your PingOne tenant: the agent's client-credentials token and the RFC 8693 token exchange. The policy decision, the CIBA approval and its identifier, the gateway rewrite, the MCP tool and the response inspection stay simulated app-side.",
};
const read = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* not remembered */ } };
const tabFromHash = () => { const id = window.location.hash.replace(/^#\/?/, "").split("?")[0]; return TABS.some(([t]) => t === id) ? id : "flow"; };
const typing = (t) => !!t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);

export default function App() {
  const [catalog, setCatalog] = useState(null);
  const [info, setInfo] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [tab, setTab] = useState(tabFromHash);
  const [theme, setTheme] = useState(() => (["light", "dark"].includes(read("ciba.theme", "")) ? read("ciba.theme", "") : "auto"));
  const [fontSize, setFontSize] = useState(() => (["S", "M", "L"].includes(read("ciba.font", "")) ? read("ciba.font", "M") : "M"));
  const [shelfUrl, setShelfUrl] = useState(null);
  const [present, setPresent] = useState(() => read("ciba.present", "0") === "1");
  const [talkOpen, setTalkOpen] = useState(false);
  const [talk, setTalk] = useState([]);
  useEffect(() => { getTalkTrack().then((t) => setTalk(t.talkTrack ?? [])).catch(() => {}); }, []);
  const [run, setRun] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [announce, setAnnounce] = useState("");

  const loadAll = useCallback(async () => {
    const [c, i] = await Promise.all([getCatalog(), getInfo()]);
    setCatalog(c); setInfo(i);
  }, []);
  useEffect(() => { loadAll().catch((e) => setLoadError(e.message)); }, [loadAll]);
  useEffect(() => { const on = () => setTab(tabFromHash()); window.addEventListener("hashchange", on); return () => window.removeEventListener("hashchange", on); }, []);
  useEffect(() => { if (theme === "auto") { try { localStorage.removeItem("ciba.theme"); } catch { /* not remembered */ } delete document.documentElement.dataset.theme; } else { write("ciba.theme", theme); document.documentElement.dataset.theme = theme; } }, [theme]);
  useEffect(() => { applyFontSize(fontSize); write("ciba.font", fontSize); }, [fontSize]);
  useEffect(() => { getShelf().then((s) => setShelfUrl(s?.shelfUrl || null)).catch(() => setShelfUrl(null)); }, []);
  useEffect(() => { if (present) document.documentElement.dataset.present = "1"; else delete document.documentElement.dataset.present; }, [present]);
  useEffect(() => {
    const on = (e) => {
      if (document.querySelector('[role="dialog"][aria-modal="true"], .rn-backdrop, .fd-backdrop') || e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return;
      if (e.key === "p" || e.key === "P") setPresent((v) => { write("ciba.present", v ? "0" : "1"); return !v; });
      else if (e.key === "Escape") setPresent((v) => { if (v) write("ciba.present", "0"); return false; });
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);

  const onWrite = useCallback(async (identifierHeader) => {
    setBusy(true); setError(null);
    try {
      const r = await runWrite(identifierHeader || undefined);
      setRun(r);
      setAnnounce(r.outcome === "permit" ? "Permitted: the CIBA approval was verified and the tool ran."
        : r.outcome === "hitl_required" ? "Denied with an identifier: approve as the human, then replay."
        : `Result: ${r.outcome}.`);
    } catch (e) { setError(e.message); }
    setBusy(false);
  }, []);
  const onApprove = useCallback(async (id) => { setBusy(true); setError(null); try { await approveCiba(id); setAnnounce("Approved. Replay the write with the identifier."); } catch (e) { setError(e.message); } setBusy(false); }, []);
  const onDeny = useCallback(async (id) => { setBusy(true); setError(null); try { await denyCiba(id); setAnnounce("Refused. The refusal is terminal: no replay with this identifier can ever permit."); } catch (e) { setError(e.message); } setBusy(false); }, []);
  const onExpire = useCallback(async (id) => { setBusy(true); setError(null); try { await expireCiba(id); setAnnounce("Expired. An unanswered request expires: a replay with this identifier denies again."); } catch (e) { setError(e.message); } setBusy(false); }, []);
  const onReset = useCallback(async () => { await resetServer(); setRun(null); setAnnounce("Reset."); }, []);

  const onMode = useCallback(async (next) => {
    try {
      const r = await requestModeSwitch(next);
      setInfo(r);
      setAnnounce(r.message ?? `Mode: ${r.source}.`);
      setRun(null);
      const c = await getCatalog(); setCatalog(c); // reload all data after a switch (rule 19)
    } catch (e) { setAnnounce(e.message); }
  }, []);

  const extra = <span className="shell-extras"><VerifyMark id="ciba-hitl-lab" /><ReturnLink app="ciba-hitl-lab" variant="header" /><span hidden data-testid="mode-badge">{info?.source === "real" ? "Real" : "Mock"}</span></span>;
  const modal = <ModeModal mode={info ? (info.source === "real" ? "real" : "mock") : null} lines={MODE_LINES} storageKey="chl-mode" />;
  const closeMenuOnTab = (event) => {
    if (event.target.closest(".sheet .sheet__nav a")) document.querySelector('[data-testid="menu-button"]')?.click();
  };
  const navigation = <nav className="shell-bar__nav sheet__nav" aria-label="Tabs">
    {TABS.map(([id, label]) => <a key={id} href={`#/${id}`} aria-current={tab === id ? "page" : undefined}>{label}</a>)}
  </nav>;

  if (loadError || !catalog) {
    return (
      <>
        <a className="skip" href="#main">Skip to content</a>
        <main className="page" id="main" tabIndex={-1}>
          {loadError ? <p className="alert" role="alert">Could not reach the lab server: {loadError}</p> : <p className="muted" role="status">Loading the lab...</p>}
        </main>
        {modal}
      </>
    );
  }

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="shell-bar" onClick={closeMenuOnTab}>
        <span className="shell-brand">
          <span className="shell-logo" aria-hidden="true">LAB</span>
          <span className="shell-brand__text"><h1>CIBA HITL Lab</h1></span>
        </span>
        <TopMenu
          postman={{ repo: "curtismu7/ciba-hitl-lab-LAB", slug: "ciba-hitl-lab" }}
          mode={{ value: info?.source === "real" ? "real" : "mock", onChange: onMode, realAvailable: info ? info.realAvailable : null, realHint: info?.realReason || undefined }}
          theme={{ value: theme, onChange: setTheme }}
          fontSize={{ value: fontSize, onChange: setFontSize }}
          shelfUrl={shelfUrl || undefined}
          present={{ active: present, onToggle: () => setPresent((v) => { write("ciba.present", v ? "0" : "1"); return !v; }) }}
          talkTrack={{ active: talkOpen, onToggle: () => setTalkOpen((v) => !v) }}
          help={{ href: "https://github.com/curtismu7/ciba-hitl-lab#readme" }}
          version={info?.version ? `v${info.version}` : null}
          onReset={onReset}
          extra={extra}
        >
          {navigation}
          <span className="seg app-mode-sheet" role="group" aria-label="Mode">
            <button type="button" aria-pressed={info?.source !== "real"} onClick={() => onMode("mock")}>Mock</button>
            <button type="button" aria-pressed={info?.source === "real"} aria-disabled={info?.realAvailable === false} title={info?.realAvailable === false ? info?.realReason : undefined} onClick={() => info?.realAvailable && onMode("real")}>Real</button>
          </span>
          <button type="button" className="tbtn app-postman hide-sm" onClick={() => document.querySelector('[data-testid="postman-download"]')?.click()}>Postman</button>
        </TopMenu>
      </header>
      <main className="page" id="main" tabIndex={-1}>
        <ReturnLink app="ciba-hitl-lab" />
        {tab === "flow"
          ? <FlowTab catalog={catalog} />
          : <RunTab run={run} busy={busy} error={error} onWrite={onWrite} onApprove={onApprove} onDeny={onDeny} onExpire={onExpire} onReset={onReset} source={info?.source} />}
        {tab === "run" ? <RunObs head={run ? headOf(run) : null} loading={busy} /> : null}
      </main>
      <footer><p className="muted small">One login, one token exchange, one approval. The OBO token keeps the full scope set; per-tool narrowing happens in the Authorize policy, and a write only runs after a human - verified by Authorize, never by the agent.</p></footer>
      <div aria-live="polite" className="sr-only">{announce}</div>
      <TalkTrackDialog isOpen={talkOpen} onClose={() => setTalkOpen(false)} talk={talk} />
      {modal}
    </>
  );
}
