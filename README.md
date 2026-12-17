<div align="center">
  <img src="docs/banner.jpg" alt="Bottlepost Banner" width="100%" />

  # Bottlepost

  **A few words from you, a little ocean, and a stranger somewhere.**

  An anonymous message-in-a-bottle web app where you can cast thoughts, stories, or questions into the ocean and discover bottles left by strangers around the world.

  **[Try it live at bottlepost.pages.dev](https://bottlepost.pages.dev/)**

</div>

---

## Preview

<div align="center">
  <img src="docs/screenshot.jpg" alt="Bottlepost Web App Screenshot" width="100%" />
</div>

---

## Features

- **Write a bottle** — Compose an anonymous message (up to 1,000 characters) and throw it into the ocean.
- **Discover** — Pick up a random bottle floating in the ocean, read it, and leave a reply—or skip it to let someone else find it.
- **My bottles** — Keep track of the bottles you've sent and see replies from strangers.
- **Country stamps** — Bottles and replies automatically display the sender's country when detected.
- **Ephemeral by design** — Bottles and responses expire after 48 hours (`172800` seconds) via SQLite triggers, keeping the ocean fresh.

---

## Tech Stack

- **Frontend:** React 19, HTML5, CSS3, bundled with `esbuild`
- **Backend (Local):** Node.js (`>=22.13.0`) with built-in SQLite (`ocean.sqlite`)
- **Edge / Production:** Cloudflare Pages Functions + Cloudflare D1 (`wrangler.json`)

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) `>= 22.13.0`

### Run Locally

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Build and start the server:**
   ```bash
   npm start
   ```
   This runs `npm run build` (`node build.cjs`, which bundles `app.jsx` and copies `index.html` and `style.css` into `dist/`) and starts `node server.js`.

3. **Initialize / inspect the database:**
   The SQLite schema is defined in [`schema.sql`](schema.sql) and used for both local `ocean.sqlite` and Cloudflare D1.

---

## Project Structure

```text
├── app.jsx          # React frontend application
├── build.cjs        # esbuild script that outputs to dist/
├── server.js        # Local Node.js server
├── sea.js           # Core ocean / bottle logic
├── discover.mjs     # Bottle discovery logic
├── functions/       # Cloudflare Pages Functions
├── schema.sql       # SQLite / D1 database schema & expiry triggers
├── wrangler.json    # Cloudflare Pages & D1 configuration
└── docs/            # README images (banner & screenshot)
```

---

## Deployment (Cloudflare Pages)

The project is configured for **Cloudflare Pages** with a **D1** database binding (`DB`) in `wrangler.json`:

1. Build the static assets:
   ```bash
   npm run build
   ```
2. Apply `schema.sql` to your D1 database (`bottlepost`), then deploy `./dist` and `./functions` via Wrangler.
