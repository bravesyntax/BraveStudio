# BraveStudio

Open-source **Hinglish AI Script, Voiceover & Synced Video Studio** — built for Indian creators, D2C founders, educators, and marketers.

Live workspace: [studio.bravesyntax.com](https://studio.bravesyntax.com)

## Features

1. **Step 1 — Topic & Visual Resource Vault**
   - Enter any video topic, target length (`15s`, `30s`, `45s`, `60s`), and delivery format (Single Narrator or Dual Speaker).
   - Attach local MP4/WebM/MOV clips and JPG/PNG slides, pin a corner Brand Watermark Logo, and add exact pricing/product facts so scripts stay grounded in real numbers.
2. **Step 2 — AI Hinglish Script Editor & 1-Click Rewrites**
   - Generate Romanized Hinglish split into visual story beats.
   - Apply **1-Click AI Hinglish Rewrites** (`Shorter 15s Cut`, `Stronger Hook`, `Mumbai Hinglish`, `Delhi Hinglish`, `Dual-Speaker`).
   - Edit beats live with synced Storyboard preview cards, `<breath>` / `|yeah|` cues, and single-beat voice auditioning.
3. **Step 3 — Voice Audition & 24 kHz WAV Studio**
   - Listen to live voice samples for every Indian voice persona (`Aarav`, `Kabir`, `Vikram`, `Ananya`, `Meera`) via dedicated **Play / Stop** buttons before rendering full audio.
   - Tune regional inflection (`Pan-India`, `Mumbai`, `Delhi`) and pacing (`Measured`, `Natural`, `Punchy`), and synthesize uncompressed 24 kHz 16-bit mono WAV takes.
4. **Step 4 — Script-Synced Video Studio & Export**
   - Multi-scene timeline automatically synced to your WAV voiceover duration.
   - Generate free-tier **AI Visual Infographic Cards** per scene or across all beats, set Ken Burns motion (`Zoom In`, `Zoom Out`, `Pan Left`, `Static`), or auto-fill scenes from uploaded clips.
   - Pick **Caption Style** presets (`Boxed`, `Creator Pop`, `Karaoke`, `Minimal`), add copyright-free **Background Music (BGM)** (`Lo-Fi Pulse`, `Studio Pad`, `Reel Beat`, or custom MP3/WAV upload) with **Auto-Ducking** during speech.
   - Export `.MP4` (via WebCodecs + `mp4-muxer` with automatic `MediaRecorder` fallback to `.WEBM`), plus download synced `.SRT` and `.VTT` subtitle tracks.
5. **Auto-Save Drafts & Local Project Snapshots**
   - Automatic `localStorage` draft recovery plus local Project Snapshots and `.json` project export.

## Run Locally (`localhost:3000`)

```bash
npm install
cp .env.example .env.local
# Add your GEMINI_API_KEY from https://aistudio.google.com/apikey
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Docker & Self-Hosting (`studio.bravesyntax.com`)

```bash
docker build -t bravestudio .
docker run -d \
  --name bravestudio \
  -p 3000:3000 \
  -e GEMINI_API_KEY="your_google_ai_studio_key" \
  --restart unless-stopped \
  bravestudio
```

Point Nginx or Caddy reverse proxy at `http://127.0.0.1:3000` for `studio.bravesyntax.com`:

```caddyfile
studio.bravesyntax.com {
  reverse_proxy 127.0.0.1:3000
}
```

## Tech Stack

- **Framework**: Next.js 15 App Router, React 19, TypeScript
- **UI & Motion**: Tailwind CSS v4, Framer Motion (`motion/react`), Lucide Icons
- **AI**: Google Gemini (`gemini-4-hydrogen` for Hinglish scripts/rewrites/visual specs, `gemini-3.8-flash-lite-tts` & `gemini-3.8-flash-tts` for Indian Hinglish speech)
- **Video & Audio Engine**: HTML5 Canvas 2D, Web Audio API, WebCodecs + `mp4-muxer`, and MediaRecorder

## License

MIT License
