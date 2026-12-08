# The web page (`src/curfew/web/`)

## Serving (`server.py`)

- At `https://curfew.home.arpa` (`[web] name`; since 1.142.1): the short `https://curfew`
  (homehub's firewall sends it here; see the README) is sent on to it with a 302 (pages,
  not posts), since passkeys refuse a site name without a dot. Both are in homehub's
  `/etc/hosts`, which Pi-hole answers from, and in the certificate (`make-cert.sh`, which
  reissues it when its names change). The TVs use `https://homehub:8088`, left as it is.
- HTTPS on `[web] port` (8088), certificate from homehub's CA (`make-cert.sh` before
  each start); plain HTTP gets a redirect. HTTP/1.1 keep-alive, so polling doesn't pay
  for a handshake each time.
- Content policy: everything from `'self'`, no inline scripts or styles, no framing.
  New markup must not need inline `style=` or `<script>`.
- `/app.css` and `/app.js` are real files in `static/`, served with a content hash in the
  URL and cached for a year, as are the screensaver's scripts (`FLOW_SCRIPTS`: `flow-light.js`,
  `flow-town.js`, `flow-forest.js`, `flow-highway.js` (joined from `static/highway/`), `flow-sound.js`, `flow.js`), which only its page loads, after app.js; icons, the manifest, the font and `/ca.crt` are public.
- Forms are capped at `MAX_FORM_BYTES`.

## Sign-in (`auth.py`)

- Accounts in `[web] users` (`bo-web`, `al`; `curfew-admin` until 1.142.0), login-only system accounts, checked
  against `/etc/shadow`. Sessions last 12 h (`hr_session` cookie), and are kept over a restart
  (`sessions.json` in the state directory, root's alone, each token only as its hash): before
  1.137.0 every update signed everyone out, as reps never did (it keeps its own for 90 days). Five failures from one
  address lock it out for 10 minutes.
- Passkeys (`webauthn.py`, `auth.Passkeys`; since 1.141.0): an account can add passkeys in
  Home's Options fold, at the top as on Devices, shut until opened (Add, shown only where the
  browser has passkeys; each with Remove; on the Network page in 1.141.0, moved since: Options
  is where the account's own settings go, not the house's), then sign in with one (the sign-in
  page's passkey button, below Sign in with space between: Face ID on an iPhone, Touch ID on a
  Mac). Only ES256 keys, user verification required (Face ID, not just a tap), no attestation
  asked for; checked with the standard library (`cbor`, `verify_es256`: P-256 by hand). Kept
  in `passkeys.json` in the state directory, root's alone, public keys only, each with its
  site (`rp`, the host's name without the port: `curfew.home.arpa`) and account; a passkey
  signs in only on its own site and only while its account is still in `[web]`. A challenge
  is answered once, within 2 minutes (`CHALLENGE_SECONDS`); failures count toward the same
  lockout as passwords'. Routes: POST `/passkey/begin` (`purpose=signin` signed out,
  `purpose=add` signed in), `/passkey/signin`, `/passkey/add`, `/passkey/remove`.
- **Once an account has a passkey it's the only way in** (since 1.143.0; two factors: the
  phone, and Face ID): its password is refused at sign-in ("This account signs in with its
  passkey", said before the password is checked, so it tells nothing about it), and its
  password sessions stop working (`Handler.signed_in`). The session that adds the passkey
  becomes a passkey's (`Sessions.upgrade`: Face ID was just used). Removing its last passkey
  lets the password in again.
- The way back in (a lost phone) is on homehub: `sudo curfew passkeys` lists them, `sudo
  curfew passkeys --reset ACCOUNT` removes the account's, so its password signs in again. The
  page reads `passkeys.json` again when it changes (`Passkeys.fresh`), so no restart.
- A device a passkey has signed in on (or added one on) is remembered (`curfew_passkey`, a
  year; nothing secret: it changes only what's shown first; since 1.146.6): its sign-in page
  leads with the passkey's button and asks for it as the page opens (`data-passkey-auto`:
  Face ID at once where the browser allows it unpressed; else the button), the password
  folded under "Use a password" (`render_login`'s `first`; opened where the browser has no
  passkeys). Not asked for at once after signing out (Sign out goes to `/?out=1`) nor once a
  password's been tried; a locked session's page leads with it too, and a password refused
  for an account with a passkey shows the passkey first. Elsewhere the name field offers
  the device's saved passkeys as it's tapped (autofill: `autocomplete="username webauthn"`,
  `mediation: conditional`, asked again every 100 s, before the server's 2-minute challenge
  is stale; ended by a press of the button, as a browser takes one request at a time).
- A session begun with a passkey locks after 5 minutes unseen (`LOCK_SECONDS`: no page or
  feed asked for; on a phone, the app put away): pages show the sign-in page with Unlock (no
  message since 1.143.0), feeds 401. Its pages carry `data-lock`, so the page reloads (to be
  locked) when brought back after that long. When each session was last seen is kept in
  memory only: after a restart a passkey's session is locked. Password sessions never lock
  (the TVs', and accounts without passkeys).
- Three levels (`Handler.role`, since 1.145.0): **admin** (every account in `[web] users`
  not a parent: `bo-web`), everything; **parent** (`[web] parents`: `al`), and **viewer**.
  A parent's Home is a viewer's (tiles, not links; the live view; today's chart; no sections)
  with their Options and the profile cards: names not links, no create card, and their
  controls an hour at most (`override_controls(parent=True)`: Pause for 30 min or 1 h, Resume
  for 1 hour, bonus time; Pause all / Resume all likewise). Every other page and TV tab sends
  them to `/`, the refreshed parts are 401, and every post but sign-in, sign-out, the theme,
  their passkeys, `/profile` and `/undo` is 403; `/profile` itself refuses (403) what
  `policy.apply_parent_action` doesn't allow, so nothing rests on hiding buttons. Why: al's
  phone is borrowed by a child; past Face ID he could still lift his curfew for an hour, but
  nothing lasting (no device moved to another profile, no schedule gone).
- Every change is written to the journal with the account that made it (`bo-web: Paused
  Kids for 1 hour`), Undo's too; an Undo token undoes only its own account's change
  (`Change.by`).
- Read-only accounts in `[web] viewers` (`cy`), made the same way: a session remembers
  who signed in (`Sessions.user`), and a viewer's (`Handler.viewer`) gets Home's figures
  only (the tiles, not links; the live view; today's chart without its link; no sections
  in the top bar, so no tab bar on a phone) and Flow (`/flow` and its feeds).
  Any other page or TV tab sends it to `/`; the refreshed parts are 401; every post but
  sign-in, sign-out, the theme and the TV's own settings is 403.
- The TV signs in with its key instead, which opens only `/tv` (see [tv.md](tv.md)). A
  password session can view `/tv` too (an admin's: a viewer's or a parent's sees Flow).
- The top bar links to Flow (`FLOW_LINK`, `/flow?back=/`: its Back comes back
  to Home; [flow.md](flow.md)), on a phone too, as Sign out is a glyph (`SIGN_OUT`), not words.

## Routes

| Path | What |
|---|---|
| `/` | Home: tiles, new devices, profile cards, the live view, the last 24 h |
| `/devices` | the two switches and the device table; a menu beside the filter shows one type (`type_filter`: those listed, with how many; with the filter, both apply); its filter matches a device's row and facts (name, profile, status, IP, MAC, maker) or its profile's heading, never its opened row's controls, whose menus name every profile (`deviceText`, `applyFilter`) |
| `/device?mac=` | one device: what it is, why it has internet or not, its controls (`manage`, in an opened row of `/devices` too: buttons, then drop-downs for its profile, None among them, its type, Automatic with what that guesses or one set, and its pool), its use, its fixed address |
| `/profile?id=` | one profile: status, week, schedules, sites, use, devices, manage |
| `/network` | the connection path, quality, speed, the constellation, DHCP and Pi-hole cards |
| `/dhcp` | the DHCP server, pools, fixed addresses, leases, options |
| `/usage` | the connection, a device or a profile over 24 h / 7 d / 30 d |
| `/live.json` | ppp0's counters (and `?mac=` one device's; `?devices=1` all), signed in |
| `/network/path`, `/network/pihole` | parts a page refreshes in place (`PARTS`) |
| `/flow` | Flow; see [flow.md](flow.md) |
| `/tv…` | the TV; see [tv.md](tv.md) |
| POST `/login`, `/logout`, `/theme`, `/settings`, `/profile`, `/device`, `/dhcp`, `/wake`, `/undo` | changes |

Unknown paths are 404; pages without a session show the sign-in form; feeds without one
are 401.

## Changes and Undo (`undo.py`)

- Every change posts a form, goes through `change_state`, and answers with the page as
  it now is. A toast says what happened in words, with **Undo** for 120 s.
- Undo puts the state back only while nothing else has changed it since, so it can never
  wipe out someone else's change.
- Without JavaScript, every form still works as a normal post.
- A drop-down (`pick_form`; a device's fixed address too, whose Remove gives way to it) has a Save that shows once it's changed (`bindPicks`), and the
  page doesn't refresh till it's saved or put back. It isn't saved as it's chosen: the arrow keys
  go through every choice between. On a phone an opened device is facts a line each, buttons two
  to a line, and its drop-downs in one column, each as wide as the others.

## Behaviour in the browser (`static/app.js`)

- Forms post in the background; the server's new `<main>` and top bar are swapped in
  with no reload and no jump; changed figures count to their new values.
- Pages refresh every `[refresh] page` seconds (30) unless someone is typing, renaming
  or has a pop-up open. The connection path refreshes every 10 s, Pi-hole every 30 s,
  live charts every 2 s, the constellation's glow every 5 s. Polling stops while the
  tab is hidden. Elements marked `data-keep` (the live chart) survive swaps.
- One tooltip follows the pointer for every hover hint.
- app.js is ES5-compatible JavaScript (`var`, `function`): it also runs in the Fire TV's
  WebView. The screensaver's code is in its own files (docs/flow.md), the same ES5, no build.

## Look (`layout.py`, `components.py`, `charts.py`, `icons.py`, `sky.py`, `app.css`)

- No icon named at all (no `apple-touch-icon`, no tab icon, none in the manifest): an iPhone then
  draws the name's first letter on its home screen, a C, which is liked better; with a tab icon
  it took that. `/icon-*.png` are still served, for nothing in particular. The manifest's background is
  dark, #121211, as reps' is, which the letter's tile takes.

- Theme (`THEMES`): *System*, *Light*, *Dark*, *Paper* (warm), *Ocean* (cool), *Midnight* (deep
  blue) or *Forest* (deep green), chosen from the palette in the top bar (`theme_switch`, a menu
  of their names) and on the sign-in page, kept in the `curfew_theme` cookie and applied by
  the server, the browser's own bar in that theme's surface colour. Every colour is a CSS
  variable with a light and a dark value; each further theme changes a few of them over one of
  those two. reps has the same themes, chosen on its own Theme screen.
- Font: Amazon Ember, the standard for the house's web pages (reps too), served from
  homehub's `[paths] ember_dir` and kept out of the repo; the system font (Inter on the TV
  pages) without it. A Fire TV uses its own copy.
- Chart colours: download blue, upload orange (the dataviz categorical steps, validated
  per surface), curfew amber. Charts are server-drawn SVG, each with a table twin.
- The top bar is tinted by homehub's sky (dawn, day, dusk, night from sunrise and
  sunset at `[sky]`, else fixed hours), and night whenever any profile's curfew is on.
  The logo is tonight's moon. No sun or moon crosses the bar (a sun or moon on an arc by
  the clock did until 1.146.9).
- Below 600 px, table rows become cards and sections move to a bottom tab bar.
- Status pills: Allowed, Scheduled, Paused, Blocked, New device, Private.

## Rules for changes

- Nothing on a page decides who gets internet: it shows `internet_status` and posts
  actions.
- Reads that are slow or shared (leases, Pi-hole, the connection path, the VPN) go
  through `cache.Recent`, so many viewers don't multiply the work.
- The page never reveals where traffic goes, only how much.
