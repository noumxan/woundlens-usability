# WoundLens usability testing site

A static site for running moderated usability sessions on the WoundLens prototype. It saves the results to a Google Sheet.

| File | What it is |
|---|---|
| `index.html` | Session runner: consent, about-you questions, the 3 tasks with automatic logging, SEQ after each task, SUS, interview notes |
| `prototype.html` | Your WoundLens prototype. The only change is a small hook that tells the runner which screen is showing |
| `results.html` | Live results: charts, task metrics, quotes and CSV downloads for the appendix. Protected by a key |
| `guide.html` | Facilitator script, a paper backup sheet and references (printable) |
| `config.js` | Your settings (endpoint URL, withdrawal date) |
| `common.js` | Shared code |
| `apps-script/Code.gs` | The Google Sheets backend. It goes into Apps Script, **not** onto Vercel |

---

## Step 1: Try it locally (optional, 1 min)
Open the folder in VS Code and run `npx serve .`, or use any static server, then open the URL it prints.
Without an endpoint, sessions save in the browser. You can still view them on `results.html` → "Use sessions on this device".

## Step 2: Connect the Google Sheet (5 min)
1. Create a new Google Sheet, e.g. "WoundLens usability data".
2. **Extensions → Apps Script**. Delete the starter code and paste in everything from `apps-script/Code.gs`.
3. Change `RESULTS_KEY = 'change-me'` to a key only you know, then save.
4. **Deploy → New deployment → Select type: Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**. This is needed so the site can post results. Nobody can *read* data without the key.
5. Click **Deploy**, authorise with your Google account (choose Advanced → "Go to project" if Google warns you), then copy the **Web app URL** (ends in `/exec`).
6. Paste it into `config.js` as `endpoint: 'https://script.google.com/macros/s/.../exec'`.
7. Check the `withdrawBy` date in `config.js`.

If you edit `Code.gs` later, go to **Deploy → Manage deployments → ✏️ → Version: New version → Deploy**. The URL stays the same.

## Step 3: Deploy to Vercel (5 min)
1. Create a GitHub repo (private is fine) and upload all the files in this folder. You can drag them into the GitHub web page.
2. In Vercel: **Add New → Project → Import** the repo.
3. Framework preset: **Other**. Leave the build settings empty, then click **Deploy**.
4. You get a URL like `https://woundlens-usability.vercel.app`.

Or use the CLI: run `npm i -g vercel`, then `vercel` and then `vercel --prod` in this folder.

## Step 4: Check it end to end before real participants
1. Open the site on the phone you'll test with. Tick **Pilot session** and run through everything.
2. Check that new rows appear in the Sheet tabs: Participants, Tasks, Interview, Events, Raw.
3. Open `/results.html`, enter your key, tick "Include pilot sessions" and check the charts.

## On the day
- Start screen → participant code (auto P01, P02…) → **Start session**. Hand the device over at the consent screen.
- During tasks, the top bar has **Task** (re-read the scenario), **I'm done**, and **⋯** for the facilitator: hint given, gave up, end task, restart.
- The bar turns **green** when the task's goals are met. Time on task stops at that moment.
- After each task, the participant rates ease (SEQ), then the facilitator screen lets you confirm the outcome and type observations and quotes.
- If the internet drops, sessions are kept on the device. Upload them later from the start screen. There's also a "Download this session" backup on the last screen.
- If someone withdraws mid-session, tap **Stop session**. Nothing is saved.

## What gets measured
| Behavioural (automatic) | Attitudinal (participant) | Qualitative (facilitator) |
|---|---|---|
| Completion against task goals, time on task, taps, misclicks, screens vs shortest path, backtracks, error/guidance messages, hints | SEQ per task (1–7), SUS (0–100, with Bangor et al. adjectives) | Think-aloud observations and quotes, 6 interview answers, closing notes |

## Notes for the report
- Every figure comes from your real participants. The site only records and summarises.
- Suggested AI declaration line: *"Claude (Anthropic) was used to build the test instrumentation (session runner, logging, Google Sheets script and results page). All participant data, observations and analysis are my own."* Adjust it to match what you actually used.
- Put the CSV downloads and the facilitator guide in your appendices. Screenshot the results page for the Results section.
