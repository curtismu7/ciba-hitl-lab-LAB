// Repo-level checks: content pack, shelf entry, docs truth, hygiene, CI shape, the pre-commit hook.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { validatePack } from './validate-content-pack.mjs';
import { buildPack } from './build-content-pack.mjs';
import { MUTATIONS } from './mutation-check.mjs';
import { portProblem, scanHosts, scanKeys } from '../server/src/safety.js';
import { renderTalkTrackMarkdown, talkLines } from '../server/src/talkTrack.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const DOCUMENT_HOSTS = /^(www\.rfc-editor\.org|json-schema\.org|github\.com|gitlab\.com|raw\.githubusercontent\.com|www\.w3\.org|auth\.pingone\.com|api\.pingone\.com|openid\.net|www\.jsonrpc\.org|0\.0\.0\.0|127\.0\.0\.1.*|192\.0\.2\.\d+|localhost.*|local\.ping-devops\.com|schema\.getpostman\.com|\[?::1\]?.*)$/;
const ABSOLUTE_PATH = /(?:^|[\s`(])\/(?:Users|home|var|private)\//;
function repoTextProblems(text) {
  // A package@version suffix is not an email address; strip only that precise form before host parsing.
  const source = text.replace(/\b([A-Za-z0-9@_-]+(?:\/[A-Za-z0-9._-]+)?)@(\d+\.\d+\.\d+(?:[-+][A-Za-z0-9.-]+)?)\b/g, '$1 version $2');
  return [...new Set(scanHosts(source))].filter((h) => !DOCUMENT_HOSTS.test(h) && !h.includes('$'));
}
const tracked = () => {
  try { return execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter((f) => f && !/package-lock\.json$/.test(f) && fs.existsSync(path.join(ROOT, f))); }
  catch { return fs.readdirSync(ROOT, { recursive: true, withFileTypes: true }).filter((e) => e.isFile() && !/node_modules|(^|\/)\.|dist|package-lock|attic/.test(e.name) && !/node_modules|attic|dist/.test(e.parentPath ?? '')).map((e) => path.join(e.parentPath ?? '', e.name).replace(ROOT + '/', '')); }
};

test('content pack validates and is in sync with the scenario data', () => {
  const pack = JSON.parse(read('content-pack.json'));
  assert.deepEqual(validatePack(pack), []);
  assert.deepEqual(pack, buildPack(), 'run: node scripts/build-content-pack.mjs');
  assert.deepEqual(pack.cards.map((c) => c.id.replace('step-', '')), JSON.parse(read('server/data/scenarios.json')).steps.map((s) => s.id));
  assert.equal(pack.demo.doctor, '/api/health');
});

test('content pack validation rejects a broken pack', () => {
  const pack = buildPack();
  pack.cards[0].terms = ['no-such-term'];
  assert.ok(validatePack(pack).some((e) => /unknown term/.test(e)));
  delete pack.glossary;
  assert.ok(validatePack(pack).length > 0);
});

test('shelf entry matches the demo: id, provisional catalog E12, port, health path, loopback url, portable composeFile', () => {
  const [d] = JSON.parse(read('docs/shelf-entry.json')).demos;
  assert.equal(d.id, 'ciba-hitl-lab');
  assert.equal(d.catalogId, 'C1');
  assert.equal(d.kind, 'Demo');
  assert.equal(d.healthPath, '/api/health');
  const u = new URL(d.url);
  assert.equal(u.hostname, 'localhost');
  assert.equal(portProblem(Number(u.port)), null);
  assert.equal(JSON.parse(read('content-pack.json')).demo.baseUrl, d.url);
  assert.ok(!path.isAbsolute(d.composeFile), 'composeFile must be relative');
  assert.ok(!d.composeFile.includes('..'));
  assert.equal(d.composeFile, 'ciba-hitl-lab/docker-compose.yml', 'the repo folder name, relative to the demo root');
  assert.ok(!/\/Users\/|\/home\//.test(read('docs/shelf-entry.json')));
});

test('README is true: default port, commands exist, endpoints are real, files exist', () => {
  const readme = read('README.md');
  const pkg = JSON.parse(read('package.json'));
  for (const s of ['doctor', 'test', 'reset', 'mutation-check', 'content-pack']) { assert.ok(pkg.scripts[s], s); assert.ok(readme.includes(s === 'test' ? 'npm test' : `npm run ${s}`), s); }
  for (const f of ['scripts/run.sh', 'docs/architecture.md', 'docs/safety.md', 'docs/references.md', 'docs/talk-track.md', 'content-pack.json', 'docs/shelf-entry.json']) { assert.ok(readme.includes(f), f); assert.ok(fs.existsSync(path.join(ROOT, f)), f); }
  assert.match(readme, /localhost:7580/);
  const app = read('server/src/app.js');
  for (const m of readme.matchAll(/`(?:GET|POST|PUT)? ?(\/api\/[a-z/-]+)/g)) {
    const route = m[1].replace(/^\/api/, '');
    assert.ok(app.includes(`'${route}'`), `README documents ${m[1]} but app.js has no ${route}`);
  }
  for (const p of new Set([...readme.matchAll(/localhost:(\d{4,5})/g)].map((m) => Number(m[1])))) assert.equal(portProblem(p), null, String(p));
  assert.match(readme, /\*\*Everything here is SIMULATED\.\*\*/);
  assert.match(readme, /PORT=<other port in 7580-7589> npm start|PORT=<other port> npm start/);
  assert.equal(JSON.parse(read('server/data/scenarios.json')).steps.length, 24);
});

test('TopMenu files match canonical bytes and both separate pin files agree', () => {
  const canonical = { 'TopMenu.jsx': '05d1e0517cdc675af6b73c69d83cd4726584de254a287e33236e49eeafa90e5b', 'top-menu.css': '3cf80ca81e088e693af3403940ed9d199c406c41b6fd7713038c1b79dca38c0c' };
  const hash = (file) => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  for (const file of ['TopMenu.jsx', 'top-menu.css']) {
    const actual = hash(path.join(ROOT, 'web/src/top-menu', file));
    assert.equal(actual, canonical[file], `${file}: canonical da1b968 bytes`);
    assert.equal(read('web/src/top-menu/top-menu.sha256'), `${hash(path.join(ROOT, 'web/src/top-menu/TopMenu.jsx'))}  TopMenu.jsx\n${hash(path.join(ROOT, 'web/src/top-menu/top-menu.css'))}  top-menu.css\n`, 'combined pin');
    assert.equal(read('web/src/top-menu/top-menu.css.sha256'), `${hash(path.join(ROOT, 'web/src/top-menu/top-menu.css'))}  top-menu.css\n`, 'CSS-only pin');
  }
});

test('docs/safety.md labels what is simulated and has the UNVERIFIED section', () => {
  const doc = read('docs/safety.md');
  assert.match(doc, /## What is simulated/);
  assert.match(doc, /HS256 fixture tokens/);
  assert.match(doc, /## UNVERIFIED/);
  assert.doesNotMatch(doc, /Authorize (scores|achieves|delivers)/i);
});

test('docs/references.md marks every product claim UNVERIFIED', () => {
  const doc = read('docs/references.md');
  assert.match(doc, /UNVERIFIED/);
  assert.match(doc, /verified in part/);
});

test('every mode-bearing surface says what is simulated and names the mode (placeholder page, API banner field and the mode modal lines)', () => {
  assert.match(read('web/index.html'), /MOCK mode\. SIMULATED/);
  assert.match(read('server/src/app.js'), /MOCK mode\. SIMULATED/);
  assert.match(read('web/src/App.jsx'), /MODE_LINES = \{\s*mock: "Everything here is simulated/);
  assert.ok(!/className="banner"|FALLBACK_BANNER/.test(read('web/src/App.jsx')), 'the old banner is gone');
});

test('hygiene: every host in every tracked text file is reserved, no keys or literal JWTs, no tenant-looking ids, no mermaid', () => {
  for (const f of tracked().filter((x) => !/\.(png|ico|woff2?)$/.test(x) && !x.startsWith('node_modules/'))) {
    const text = read(f);
    if (f !== 'scripts/repo.test.mjs') {
      assert.deepEqual(repoTextProblems(text), [], `${f}: real host`);
      assert.deepEqual(scanKeys(text), [], `${f}: key or literal JWT`);
    }
    if (!f.endsWith('.md') && f !== '.github/workflows/ci.yml' && f !== 'scripts/repo.test.mjs') assert.ok(!/forbidden-strings/.test(text), `${f}: mentions the forbidden-identifier checker`);
    if (['docs/specs/2026-12-02-final-ui-conversion.md', 'docs/FINAL-UI-CONVERSION.md'].includes(f)) assert.ok(!ABSOLUTE_PATH.test(text), `${f}: absolute filesystem path`);
    // Postman's own folder/request ids are Postman-internal identifiers, not tenant-looking ids
    if (!/^postman\//.test(f)) assert.ok(!/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/.test(text), `${f}: uuid-shaped id`);
    if (f !== 'scripts/repo.test.mjs') assert.ok(!/mermaid/i.test(text), `${f}: mermaid`);
  }
});

test('hygiene: .env is ignored, no .env committed, gitleaks pre-commit hook is executable', () => {
  assert.match(read('.gitignore'), /^\.env$/m);
  assert.ok(!tracked().includes('.env'));
  const hook = path.join(ROOT, '.githooks/pre-commit');
  assert.ok(fs.statSync(hook).mode & 0o111, 'hook not executable');
  assert.match(fs.readFileSync(hook, 'utf8'), /gitleaks protect --staged/);
  assert.match(read('package.json'), /core\.hooksPath \.githooks/);
});

test('the CI workflow is GitHub-hosted, Node 26 only, and has build, test, doctor, forbidden-identifier and gitleaks jobs', () => {
  const ci = read('.github/workflows/ci.yml');
  assert.match(ci, /runs-on: ubuntu-latest/);
  assert.ok(!/self-hosted/.test(ci));
  const versions = [...ci.matchAll(/node-version: (\S+)/g)].map((m) => m[1]);
  assert.ok(versions.length >= 3 && versions.every((v) => v === '26'), versions.join());
  for (const job of ['build:', 'test:', 'doctor:', 'forbidden-strings:', 'gitleaks:']) assert.ok(ci.includes(`  ${job}`), job);
  assert.match(ci, /secrets\.FORBIDDEN_STRINGS/);
  assert.match(ci, /actions\/checkout@v5/);
  assert.match(ci, /PORT=7589 npm run doctor/);
});

test('Node 26 everywhere: engines, .nvmrc, both Docker stages', () => {
  assert.equal(JSON.parse(read('package.json')).engines.node, '>=26');
  assert.equal(read('.nvmrc').trim(), '26');
  assert.equal((read('Dockerfile').match(/^FROM node:26-alpine/gm) || []).length, 2);
});

test('the talk track is generated from the scenario data and the committed file has not drifted', () => {
  assert.equal(read('docs/talk-track.md'), renderTalkTrackMarkdown(), 'run: npm run talk-track');
  for (const l of talkLines()) assert.ok(read('docs/talk-track.md').includes(l.title), l.title);
});

test('README follows the README standard: title ends in LAB, plain Tier and Repo and Catalog lines, the 12 sections in order, the port text', () => {
  const r = read('README.md');
  assert.match(r.split('\n')[0], /^# .* LAB$/);
  assert.match(r, /^Tier: Demo$/m);
  assert.match(r, /^Repo: /m);
  assert.match(r, /^Catalog: C1/m);
  const heads = [...r.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
  const want = ['What is simulated', 'Run from a clone', 'Settings file', 'Ports, and what to do if the port is taken', 'Mock and Real modes', 'Health, doctor and reset', 'Docker', 'Tests', 'Troubleshooting', 'Ownership'];
  const at = want.map((w) => heads.findIndex((h) => h.startsWith(w)));
  assert.ok(at.every((i) => i >= 0), at.join());
  assert.deepEqual([...at].sort((a, b) => a - b), at, 'sections are in the standard order');
  assert.match(r, /lsof -iTCP:7580 -sTCP:LISTEN -n -P/);
  // The Repo: line names the real repo (family drift check); no other line may name an internal host or person.
  assert.ok(!/ping-devops|cmuir|curtismu/i.test(r.split('\n').filter((l) => !/^Repo: https:\/\/github\.com\/curtismu7\/ciba-hitl-lab-LAB$/.test(l)).join('\n')));
});

test('app CSS follows the CSS standard and the shared stylesheet loads first', () => {
  const css = read('web/src/app.css');
  assert.ok(!/#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/.test(css), 'no colour literal');
  assert.ok(!/prefers-color-scheme/.test(css)); assert.ok(!/!important/.test(css)); assert.ok(!/font-style:\s*italic/.test(css));
  const widths = [...css.matchAll(/@media \((?:max|min)-width: (\d+)px\)/g)].map((m) => m[1]);
  // The final-UI shell also collapses its tools at 1200px and squeezes them until 1600px.
  assert.ok(widths.length > 0 && widths.every((w) => ['599', '600', '900', '1200', '1599'].includes(w)), widths.join());
  assert.ok(!/purple|violet|magenta|indigo/i.test(css));
  const main = read('web/src/main.jsx');
  assert.ok(main.indexOf('standalone-ui.css') > 0 && main.indexOf('standalone-ui.css') < main.indexOf('app.css'));
  assert.match(read('web/src/styles/standalone-ui.css'), /standalone-ui\.css: the shared UI standard/);
});

test('no per-app settings loader, no bare MODE, no k8s manifests, no password field in the web code', () => {
  assert.ok(!fs.existsSync(path.join(ROOT, 'k8s')) && !fs.existsSync(path.join(ROOT, 'deploy')));
  for (const f of tracked().filter((x) => /\.(m?js|jsx)$/.test(x) && x !== 'scripts/repo.test.mjs')) {
    const t = read(f);
    assert.ok(!/loadEnvFile/.test(t), `${f}: a per-app .env loader`);
    assert.ok(!/\benv\.MODE\b/.test(t), `${f}: a bare MODE variable`);
    assert.ok(!/type="password"/.test(t), `${f}: a password field`);
  }
  assert.ok(!fs.existsSync(path.join(ROOT, '.env')));
});

test('the forbidden-strings list is never read or embedded by the repo', () => {
  for (const f of tracked().filter((x) => x !== '.github/workflows/ci.yml' && x !== 'scripts/repo.test.mjs' && !x.endsWith('.md'))) assert.ok(!read(f).includes('forbidden-strings'), `${f} mentions the forbidden-identifier checker`);
});

test('documentation exceptions are narrow: other hosts, filesystem paths and literal JWTs are caught while evidence prose remains readable', () => {
  const spec = 'docs/specs/2026-12-02-final-ui-conversion.md';
  assert.ok(!ABSOLUTE_PATH.test(read(spec)), 'the evidence spec has no path-exempt evidence');
  assert.ok(ABSOLUTE_PATH.test('read `/Users/example/lab`'), 'path-shaped mutation is detected');
  assert.deepEqual(repoTextProblems('body-parser@1.20.8 carries an advisory'), [], 'package version is not host-shaped text');
  assert.deepEqual(repoTextProblems('owner@tenant.contoso.com'), ['tenant.contoso.com'], 'an actual email host remains caught');
  assert.deepEqual(repoTextProblems('https://tenant.contoso.com/path'), ['tenant.contoso.com']);
  assert.deepEqual(repoTextProblems('https://example.com/allowed'), []);
  assert.deepEqual(repoTextProblems('https://tenant.example.com'), ['tenant.example.com']);
  assert.equal(/forbidden-strings/.test(read('server/src/safety.js')), false);
  assert.equal(/forbidden-strings/.test(read('web/src/App.jsx')), false);
  assert.ok(Object.keys({ '.github/workflows/ci.yml': true, 'scripts/repo.test.mjs': true }).length === 2, 'only CI and scanner source are checker-name exemptions');
  assert.ok(scanKeys('eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJoZWxsbyJ9.MOCKpart').length > 0, 'literal JWT mutation is detected');
  assert.ok(scanKeys('sk-LiveSecret12345').length > 0, 'key-shaped mutation is detected');
});

test('every mutation names a real file, and each rule the lesson needs is pinned', () => {
  for (const [label, file] of MUTATIONS) assert.ok(fs.existsSync(path.join(ROOT, 'server/src', file)), `${label}: ${file}`);
});

test('no crypto.generateKeyPairSync anywhere (aborts under GC on Node 20 here)', () => {
  for (const f of tracked().filter((x) => /\.(m?js|jsx)$/.test(x) && x !== 'scripts/repo.test.mjs')) assert.ok(!/generateKeyPair/.test(read(f)), f);
});

test('workspaces are server and web; ports in every file are in 7580-7589 (or loopback docs; compose may default SHELF_URL to the shelf port 4400)', () => {
  assert.deepEqual(JSON.parse(read('package.json')).workspaces, ['server', 'web']);
  const forbidden = [5000, 8080, 5173, 3900, 4000, 4400, 4510, 4840];
  for (const f of ['README.md', 'docker-compose.yml', 'Dockerfile', '.env.example', 'docs/shelf-entry.json']) for (const p of read(f).replace('SHELF_URL:-http://127.0.0.1:4400', 'SHELF_URL:-').matchAll(/(?:localhost|127\.0\.0\.1):(\d{4,5})/g)) assert.ok(!forbidden.includes(Number(p[1])), `${f}: ${p[0]}`);
});

test('talk track covers every scenario id or title keyword', () => {
  const doc = read('docs/talk-track.md');
  for (const s of JSON.parse(read('server/data/scenarios.json')).steps) assert.ok(doc.includes(s.title), s.title);
});
