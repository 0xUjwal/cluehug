# ClueHug

ClueHug lets you hide a gift behind one to six clues. Tuck a note, photo, video, link, or file inside a digital envelope, then send it to someone who can answer a riddle or remember where you first met. Both sides use a browser. No account is required.

**Try it in under a minute.** Choose **Open an example gift** on the home page to solve a two-clue coffee invitation. [Open ClueHug](https://cluehug.vercel.app/)

| Receive the envelope | Solve a clue | Open the letter |
| --- | --- | --- |
| ![Sealed envelope from Mira with a teaser about a bookshop](audit/feature-2/mobile-receiver.png) | ![Second clue asking the recipient to unscramble a word](audit/finished/mobile-03-example.png) | ![Opened letter revealing a Saturday coffee invitation](audit/finished/mobile-04-reveal.png) |

## Make and send a gift

1. **Write the reveal.** Start from scratch or choose an occasion. Add your message or attachment. Put anything the recipient can read before solving in the optional envelope teaser.
2. **Choose the clues.** Use a built-in riddle, a word scramble, or a personal question. Each clue accepts up to five answer alternatives. Capitalization, spaces, and punctuation are ignored. Hints are optional. By default, recipients can skip after three wrong guesses. You can change that to 1–10 guesses or require an answer. Retries are unlimited.
3. **Preview the whole gift.** Pick a theme and play through the recipient experience. Set an opening time if you want the envelope to wait. The recipient sees the time in their own time zone.
4. **Send it your way.** Copy the link, use the device share sheet where available, download a QR image for a printed card, or send the puzzle file.

The recipient can opt into a silent reveal animation. The app follows their light or dark appearance and reduced-motion preferences. In personal-question mode, their first-try score stays on their device.

## Sharing limits

| Format | When to use it |
| --- | --- |
| **Gift link** | For chat or email. The complete URL can be up to **24,000 characters**. If a messenger truncates it, send the puzzle file instead. |
| **Printable QR** | For a physical card. ClueHug generates a downloadable PNG locally when the complete URL fits in **2,953 bytes**. Scanning opens the same gift link. |
| **Puzzle file** | For larger gifts. Send the downloaded **`.cluehug`** file and ask the recipient to choose **Open puzzle file** on the home page. The **8 MiB** limit applies to the original attachment. The encrypted export can be larger. |

Uploaded photos are resized to a maximum of 1,200 pixels on the longest side and converted to JPEG. For a larger video, you can include a link to its host.

## What stays private

ClueHug creates and opens gifts locally. A share link carries the gift in its URL fragment, which browsers omit from the HTTP request to the host. Anyone you share the full link or file with can keep or forward it. Editing a gift creates a new link. Previously shared copies stay usable.

- **Visible before solving:** Sender and recipient names, teaser, opening time, theme, mode, and the first clue and its enabled hint. Keep the surprise itself in the reveal.
- **Puzzle encryption:** Each clue encrypts the next clue or reveal with a random AES-256-GCM key. Each accepted answer wraps that key using PBKDF2-SHA-256 with 180,000 iterations. Familiar answers can be guessed offline. A skippable clue includes its opening key, and anyone inspecting the gift can bypass the guess counter. Scheduled opening also relies on the recipient’s device clock. Use ClueHug for personal surprises and keep sensitive information out of gifts.
- **Storage and tracking:** Optional text drafts are saved in the maker’s browser. Attachments are excluded from saved drafts. ClueHug has no backend, analytics, or read receipts. External media providers may receive requests when the recipient reveals or opens their content.

## Run locally

From the repository root, serve the static files with Python 3:

```sh
python3 -m http.server 4173
```

On Windows, use `py -3 -m http.server 4173`. Open [localhost:4173](http://localhost:4173/) in a recent browser with Web Crypto and Compression Streams support.

### Test and deploy

With Node.js and npm installed, run the Chromium browser tests:

```sh
npm ci
npx playwright install chromium
npm test
```

Run `npm run build` to create **`dist/`**. Deploy that directory at the domain root over HTTPS. The included Vercel configuration sets the build command, output directory, and response security headers. [Deployment configuration](vercel.json)

[Test notes](docs/testing.md) · [Product research](docs/product-research.md)
