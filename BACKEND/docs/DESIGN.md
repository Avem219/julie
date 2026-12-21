# UI design system

Styling is in `../WEB/public/styles.css`; screens are built in `../WEB/public/app.js`. No build step, no web fonts, no icon fonts, no CDNs, so the app works offline and under a strict CSP.

## Direction
Follows the supplied reference screens: deep navy surfaces, electric-blue primary, gold highlight tiles and badges, soft blue-bordered cards. Dark is the default; the **Dark Mode** switch (sidebar and Settings) stores a light alternative in the browser and applies before first paint (`../WEB/public/theme.js`).

## Layout
- **Desktop:** fixed sidebar (navigation grouped by what your role may do, theme switch, sign out), top bar with title, notification bell with unread count, and profile chip. Admin and developer areas show a centred dashboard title.
- **Phone (under 860px):** top bar with menu, centred logo and bell; students get the five-tab bottom bar (Home, Search, Courses, Schedule, Profile); everything else is in the slide-in menu.
- **Dashboards** (admin, developer) use a four-column card grid that collapses to two and then one column.

## Brand and icons
`../WEB/public/logo.svg` (blue J with gold arc, mortarboard and open book), favicon set (`favicon.svg`, `favicon.ico`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`) and `site.webmanifest`. Navigation and UI icons are a small inline-SVG set in `app.js` (`icon(name)`); charts (bars, line, donut, ring) are generated as SVG from real data.

## Honesty rule
A control appears only if it works. Reference items with no backend (social sign-in, forgot password, biometric/PIN, photos, time-spent) are not drawn; payment methods show "Not connected" until a provider is wired in.

## Security note
The CSP allows inline styles (accents and progress widths are set per element); scripts stay locked to the app's own files and all text is inserted as text nodes.

## Screenshots
`docs/screenshots/` come from `e2e/*.py` and `e2e/compose-dashboards.py`.
