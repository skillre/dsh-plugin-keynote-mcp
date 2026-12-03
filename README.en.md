# @skillre/dsh-plugin-keynote-mcp

> Status: experimental

Connects DSH to the MCP server that Keynote serves itself (`http://127.0.0.1:8866/mcp`), so the agent can read and edit the open presentation in plain language — slides, text, tables, shapes, images and presenter notes.

[中文](README.md)

## What this is

This package is a **composition-only bundle**. It ships no business logic and starts no process of
its own. Its whole job is to insert two rows into the profile:

| Row ID | Package | Purpose |
|---|---|---|
| `skillre-keynote-mcp` | `@skillre/dsh-plugin-keynote-mcp` (this package) | lets the plugin manager attribute, disable and remove the bundle as a unit |
| `skillre-keynote-mcp-server` | `@deepseek-ai/dsh-mcp-client` | connects to Keynote's MCP server and registers the `mcp__keynote__<tool>` tools |

The empty `apply()` in `src/index.ts` is **deliberate, not unfinished scaffolding**: the MCP
connection is owned by the row in `cordis.patch.yml`, whose configuration stays visible and editable
in the composed profile. A `mount()` here would reserve the `keynote` server name a second time and
fail the load.

So the "implementation" in this repository is the patch file itself. Changing it changes the
plugin's behavior.

## Requirements

**Keynote must be running on this Mac, with its MCP server listening on `127.0.0.1:8866`.**

Keynote serves that HTTP endpoint itself; the plugin does not start it. While Keynote is closed:

- DSH **still starts normally** and is not aborted (`failOnStartupError: false`);
- the `mcp__keynote__*` tools are temporarily unavailable;
- once Keynote is running again the client reconnects and the tools reappear.

## Install

**The user** chooses the source and confirms installation in the DSH Desktop Client or Web UI
**Plugins** manager. A developer or agent must not install into a user's profile on their behalf.

After publication, enter the npm package spec (recommended — see "Updates" below):

```
@skillre/dsh-plugin-keynote-mcp@<version>
```

Before publication you can offer the **absolute path** of a built `.tgz`, but only after verifying
that the target manager accepts that source and that the artifact is installable. Offer a GitHub
repository URL only when the manager supports it and the repo ships a safe, self-contained
`prepare` build that has been verified.

## Updates (must work)

This plugin's **only delivery channel is the npm registry**. That is not a preference: DSH's
in-place update capability applies only to a bundle installed from a registry spec saved under its
own name.

- A plugin installed from `github:`, `git+`, a local directory or a tarball gets **no Versions
  section**; the only upgrade is uninstall then reinstall.
- A plugin installed from an npm package name gets a **Versions** section with one-click in-place
  update, and a failed update reinstalls the previous version automatically.

Before release, confirm:

| Requirement | Why |
|---|---|
| Published to npm | package `@skillre/dsh-plugin-keynote-mcp`, independent SemVer from `0.1.0` |
| `publishConfig.access: "public"` | npm refuses a scoped package without it |
| No `private: true` | otherwise it can never be published |
| No protected management row in `cordis.patch.yml` | the bundle would become unremovable and lose its update path |
| `engines.dsh` covers the DSH line you actually mount | otherwise an update target is refused as `incompatible-version` |

`npm run check` enforces the repository-side half through the fleet update-readiness audit. The
last step is a user action: install from the npm package spec in **Plugins**, not from a GitHub URL.

## Configuration

**This plugin exposes no user-facing Config.** The connection parameters live in
`cordis.patch.yml` and ship with the package:

| Field | Value | Why |
|---|---|---|
| `serverName` | `keynote` | decides the tool names `mcp__keynote__<tool>`; renaming it breaks tool calls in existing sessions |
| `transport` | `streamable-http` | Keynote serves a Streamable HTTP endpoint, not stdio |
| `url` | `http://127.0.0.1:8866/mcp` | the loopback endpoint Keynote serves itself |
| `maxInstructionBytes` | `131072` | the server sends ~36 KB of instructions; the 32,768 default rejects the connection outright |
| `failOnStartupError` | `false` | Keynote being closed must never abort the harness start |

To change any of these, edit `cordis.patch.yml` and release a new version — do not hand-edit them in
a user profile, which would make the package contents diverge from the running behavior.

## Compatibility

| DSH version | Result | Verified | Notes |
|---|---|---|---|
| 0.2.3-alpha.3 | passed | 2026-12-03 | Isolated profile + packed tarball: both rows composed by `--dump-config`, bounded startup passed |

Machine-readable evidence lives in `compatibility.json`. The record above comes from a **real mount test**:

1. `npm pack` produced the final tarball;
2. an isolated, disposable profile was created under its own `DSH_HOME` and the tarball installed
   (not a source link);
3. `--dump-config` confirmed both `skillre-keynote-mcp` and `skillre-keynote-mcp-server` rows and
   their full config composed correctly;
4. a bounded real startup confirmed `MCP resource servers ... ["keynote"]` in the system prompt —
   the row mounted — and that startup still succeeded with Keynote not running;
5. the test bundle was uninstalled, its dependency and bundle selection verified gone, and the
   isolated profile deleted.

`engines.dsh` is judged with DSH's `includePrerelease` semantics, so `>=0.2.2-rc.5 <0.3.0` accepts
both `0.2.2-rc.5` and `0.2.3-alpha.3`. A peer range is not compatibility evidence.

## Display metadata

DSH reads a plugin card **without activating the plugin**, so these resources must ship inside the package:

- `locale/en.json` (required) and `locale/zh.json`, shaped as `{"meta": {"title": "...", "description": "..."}}`.
  They are resolved through the Node ESM resolver, so `exports` must declare `"./locale/*.json"`; without that
  entry the resolver throws `ERR_PACKAGE_PATH_NOT_EXPORTED`, DSH **swallows the failure silently**, and the card
  degrades to the bare package name with no diagnostic anywhere.
- `icon`: a top-level field naming an in-package relative SVG/PNG/JPEG/WebP file of at most 256 KiB; `files` must cover it.

`package.json#dsh.manifestVersion` is `1`.

### Detail preview image

The plugin detail page does **not** show the README. It shows the document `meta.detail` names in
`locale/<lang>.json`, and that document holds **exactly one picture**. The three layers:

| Layer | Files | Content |
|---|---|---|
| Card title / subtitle | `meta.title` / `meta.description` in `locale/en.json`, `locale/zh.json` | one line, <= 120 characters |
| Detail page | `docs/DETAIL.md`, `docs/DETAIL.zh.md` | a single `![alt](preview*.svg)` line |
| Developer docs | `README.md` / `README.en.md` (this file) | install, configuration, compatibility, limits |

`docs/preview*.svg` **is the authority**: hand-authored or exported from a design tool, DSH renders
the file as written. A **Feishu whiteboard** is one optional way to author it; record the board URLs
and tokens in `docs/PREVIEW.md` and round-trip with:

```sh
node scripts/preview.mjs check            # offline validation (npm run check runs it)
node scripts/preview.mjs pull --lang zh   # export the board over the local SVG
node scripts/preview.mjs push --lang zh   # push the local SVG onto the board (rebuilds it)
```

`docs/PREVIEW.md` holds internal Feishu links and tokens, so `files` excludes it with
`!docs/PREVIEW.md`.

The canvas uses a 640x300 logical ratio (integer multiples allowed). That is a **fleet convention,
not a DSH rule**: DSH renders the SVG as a Markdown image and does not check its ratio, but the
detail page is laid out for that banner.

## Local development verification

**Use an owned, disposable, non-Desktop profile only**, and install the packed tarball:

```sh
npm install
npm run check
npm pack

# isolated profile (never desktop, never your daily profile)
export DSH_HOME=/tmp/dsh-kn-test/home
dsh plugin --profile mnttest add "$PWD"/skillre-dsh-plugin-keynote-mcp-<version>.tgz
dsh --profile mnttest --dump-config | grep -A6 skillre-keynote-mcp
```

These commands are **temporary tests only**. Perform a bounded startup, then stop the process and
uninstall the test bundle or clean up only the confirmed owned isolated profile even if the test
fails; check that dependency, selection and config changes are gone.

Never use `dsh plugin ... add .`: handing the source directory to the package manager creates a
source link, so the plugin resolves against **its own** `node_modules` instead of the host's. That
hides API drift between plugin and running DSH — everything passes locally, then the packed install
crashes the profile at startup.

## Development contract

1. Load the Cordis plugin development skill when available; otherwise check the target DSH version's current documentation and live inspection options.
2. Query exact current Service, Event, Builtin, Tool, Slot and Theme contracts through DSH Inspect Providers.
3. Promote verified behavior into TypeScript, configuration schemas, tests and Bundle composition.
4. Prove that every side effect is removed on stop or update.

This package is the composition-only special case: the empty `apply()` in `src/index.ts` is the end
state, not a template to fill in. Only when real Host/Client behavior is needed should `src/` grow an
implementation, with matching tests and an update to this section.

## Bundle identity

- npm: `@skillre/dsh-plugin-keynote-mcp`
- GitHub: `skillre/dsh-plugin-keynote-mcp`
- Cordis row: `skillre-keynote-mcp` (plus the MCP row `skillre-keynote-mcp-server`)
- Cordis plugin name: `skillre-keynote-mcp`

`package.json#dsh.bundle.patch` points at the published `cordis.patch.yml`.

## Security

- **Network**: this package makes no network requests of its own. The MCP client row it declares
  connects only to the loopback endpoint `127.0.0.1:8866` served by Keynote; there is no remote
  endpoint and no outbound credential.
- **Filesystem**: `apply()` is empty — no file access, no subprocesses, no persistence.
- **Data boundary**: tool calls let the agent read and modify the content of the presentation you
  have open. That content enters the session context as tool results and is therefore subject to
  your model's context policy.
- **Credentials**: this package holds and requests no keys or tokens.

## Uninstall and rollback

See [UNINSTALL.md](UNINSTALL.md). Removing the bundle in the Plugins manager removes both rows at
once, and the `mcp__keynote__*` tools and the server's instructions leave the system prompt together.
Keynote itself is unaffected.

## Known limitations

- Depends on the MCP server Keynote serves itself; when Keynote is not running or not listening on
  that port the tools are unavailable (DSH still starts normally).
- The endpoint is fixed at `127.0.0.1:8866` and the port is not configurable; a different port means
  editing `cordis.patch.yml` and releasing again.
- macOS only in practice: Keynote does not exist on other platforms.
- Composition-only: no UI or commands of its own.
- DSH is evolving quickly; historical examples are not the current API source of truth.

## License

MIT
