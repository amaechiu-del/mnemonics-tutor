# Mnemonic Generator

An AI-powered mnemonic generator that helps you build unforgettable memory hooks for acronyms, spelling, and sequences.

## What It Does

The app offers three mnemonic types:

- **Acronym** — Expand an acronym (e.g. `NASA`, `HOMES`) into a memorable sentence where each word starts with the corresponding letter
- **Spelling** — Generate a mnemonic sentence to remember how to spell a tricky word letter by letter
- **Sequence** — Create a vivid story or sentence to memorize an ordered list of items (e.g. the planets)

For each input, the AI generates 3 distinct mnemonic options. The key letters are highlighted in the result cards so the pattern is immediately visible.

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | TanStack Start (React 19 + Vite 7) |
| Routing | TanStack Router (file-based) |
| Styling | Tailwind CSS 4 + custom CSS (Playfair Display, IBM Plex Mono, Lora fonts) |
| AI Backend | Anthropic `claude-haiku-4-5` via Netlify AI Gateway |
| Deployment | Netlify |

## Running Locally

```bash
npm install
npm run dev
```

The app runs at [http://localhost:3000](http://localhost:3000).

The AI endpoint (`/api/generate-mnemonic`) requires Netlify's AI Gateway environment variables, which are injected automatically on Netlify. To run the AI feature locally, use the Netlify CLI dev server:

```bash
npx netlify dev
```

This starts the full stack at [http://localhost:8888](http://localhost:8888) with AI Gateway credentials available.

## Voice Tutoring

Generated mnemonics can be read aloud with ElevenLabs. Configure `ELEVENLABS_API_KEY` and `ELEVENLABS_VOICE_ID` as server-side environment variables in Netlify or the local environment. The browser requests audio from `/api/speak-mnemonic`; provider credentials are never sent to the client. Voice playback returns an explicit configuration error until both variables are set.
