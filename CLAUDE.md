# CLAUDE.md: working on Gaffer

This file is the handover for any Claude session working in this repo. Read it all before changing anything.
The README covers the features, the one-time Apple setup and the test table in more detail. This file holds the
rules, the routine, how things fit together, and what's in flight.

**This repo is public** (GitHub Pages serves it at https://gaffermanager.app/, Ethan's domain, set by the `CNAME` file; `.nojekyll` lets `.well-known/` through). Never send anyone the GitHub address. Nothing private
goes in it, this file included.

---

## 1. Who and what

- **Owner:** Ethan (GitHub `RandomEDP`). He is the gaffer (team admin) of his own small-sided (5-a-side) team, Sons of Pitches FC
  ("SOP FC"). They have a purple kit and a crowned-eagle crest. The squad is 8 including the keeper, the keeper stays on,
  games are 2 × 15 min with 5-minute subs, and everyone should play about the same. The team uses the app every week.
  Games are filmed on a GoPro mounted on the cage, running through half time, and/or on phones.
- **The app:** "Gaffer: Small-Sided Football" (`APP_NAME` near the top of the script in `index.html`, also passed to the
  reels' end card as `outro.app`). Never call it a "5-a-side" app (Ethan, October 2026; `tests/wording.test.mjs` checks):
  "5-a-side" only names the game format. Before that it was "Gaffer: 5-a-Side Team Manager", and before that it was called "AI Powered Tactics", which is why the repo, bundle ID and
  package names still say that.
  - It's an iPhone app (Capacitor wrapper), plus an Apple Watch companion, plus the same web app on GitHub Pages.
  - It's on TestFlight and has been submitted to App Store review.
  - There's also an **Android app for players** (chat, polls and highlights, nothing a gaffer does), from the same
    `index.html` in Capacitor's Android shell. Not on Google Play yet (see "The Android app" in section 6).
- **Ethan has no Mac.** All iOS building, signing and uploading happens on GitHub Actions (macOS runners). Don't suggest
  Xcode steps he would have to do himself. Find a way through CI.
- **Monetisation plan:**
  - Free tier with ads: everything except highlights, with one free try of the highlights feature.
  - Paid "Gaffer" tier at £4.99/month (shown as coming soon): everything, plus AI voiceovers on reels.
  - Team Elo and leaderboards (play nearby teams).
  - Plans and coming-soon screens only show when the experimental switch is on.
- **Big ambitions:** AI insights, chemistry, ratings, man of the match (eventually from video), commentary for full games
  and highlights, and computer-vision player tracking.

## 2. Hard rules (never break these)

1. **No secrets in the repo or in chat. Ever.**
   - Secrets live only in GitHub repository secrets (Apple signing) or Supabase Edge Function secrets (APNs, Google).
   - If Ethan is about to paste a key into chat, stop him and point him at the right secrets page.
   - `config.js` holds only the Supabase URL and the **publishable** key, which are public by design. Never put a
     `service_role` / secret key or the database password anywhere in the repo.
2. **Team organiser codes never go in the repo.** That includes Sons of Pitches FC's own 10-character organiser code.
   Each team's organiser code lets anyone become a gaffer of that team. Follow codes (6 characters) are fine.
3. **Never use or store the App Store Connect key file `AuthKey_CPB27TYJU9.p8`.** Ethan was advised to revoke and replace
   it. The build uses the `ASC_*` repository secrets only.
4. **Never put Ethan's home address in anything:** drafts, documents, the privacy page, App Store text, or test data.
5. **Don't create accounts or type passwords for him.** For example, the App Store reviewer demo account is his to
   create.
6. **Google service-account JSON:** it goes into the Supabase secret `GOOGLE_SERVICE_ACCOUNT` by Ethan himself. Never ask
   for it in chat.
7. Personal or contact details for correspondence (Apple replies and so on) come from Ethan when needed. Don't commit
   them.

## 3. How Ethan wants the work done

- **Standing instruction: when you commit, also kick off a TestFlight build.** Don't wait for it to finish. Just say it
  was kicked off (the run number is the build number).
- **Fix things now, properly, and test them.** He prefers a real fix today over a note for later. Before match days he has
  said, more than once, "I CANNOT have any bugs on the watch or the phone app. I need them to sync perfectly."
  Treat watch/phone sync as safety-critical: add tests that prove it.
- **Lots of tests.** Every fix comes with a test that would have caught it. Run the relevant suites before committing,
  and the whole lot for anything touching sync, the watch link or the database.
- **Plain, friendly British English** in the UI, in messages to him, and in code comments.
  - No jargon in user-facing text.
  - Say exactly what went wrong and what to do. For example, an early voice error said "the key isn't allowed to use
    it", which hid the real cause; he wanted the specific reason.
- **Footage wording:** say "GoPro or iPhone footage". Recommend one continuous video, or at least one per half.
- **Every time GoPro is mentioned, say an iPhone works too** (Ethan's rule), in the app, the store pictures, the pages and
  messages to him. `tests/wording.test.mjs` checks the app, the store text and the pages for it. Streaming from an iPhone
  is through a free RTMP app such as Larix Broadcaster with the same camera link; Gaffer also streams from the
  iPhone's own camera ("Film with this iPhone").
- Keep replies to him short: what changed, what to check on his phone, and that the TestFlight build was kicked off.
- When he reports a bug from a screenshot, reproduce it in a test first, then fix it.

## 4. The routine for every change

```bash
# 1. make the change (most app work is in index.html)
# 2. bump the service-worker cache name in sw.js, e.g. apt-v43 -> apt-v44 (any change to the web app needs this)
# 3. build the web app and sync it into the iOS project
npm run build:web && npx cap sync ios
# 4. test (see section 9); after an intended change to what a walk-through prints:
node tests/run.mjs <name> --update   # then read the golden diff in git
# 5. commit to main and push
git push origin HEAD:main
# 6. kick off TestFlight (standing instruction), don't wait
gh workflow run ios.yml -R RandomEDP/AI-Powered-Tactics --ref main -f testflight=true
```

- Work straight on `main` (that is how this repo has always been run). Commit messages are plain-English summaries,
  for example "Highlights from several cameras, each moment from the best one", with a body explaining why.
- **Supabase changes are not deployed by a push.** Migrations and edge functions have to be applied to the live
  project separately (section 7). Do it in the same piece of work, and keep the repo files identical to what's deployed.
- Every pull request into main and every push to main runs CI by itself: the tests split over four machines at once
  (`tests (1 of 4)` … `(4 of 4)`, `run.mjs --shard=k/4`) and, alongside them, the unsigned simulator build (`ios`); about
  6 minutes in all, where it used to be 23 one after the other. The TestFlight run does the tests, then signs and uploads
  (`testflight` job; a failing test blocks it). A TestFlight run has its own concurrency group, so a push to main no
  longer cancels it. Walk-throughs are only warnings on CI (`WALKS=warn`), because they run in real time. When a suite
  gets much slower, add it to `COST` in `tests/run.mjs` so the four shards stay even (each line on CI shows its seconds).
- Every push also builds the Android app (`android.yml`: the `android` tests, then an `.apk` and `.aab` kept as the run's
  artifacts). Nothing to kick off by hand for it.
- `ios/App/App/capacitor.config.json` (the native plugin list) is git-ignored and regenerated by `npx cap sync ios`
  locally and on CI. A new Capacitor plugin class in `plugins/reel-cutter` is picked up automatically.

## 5. Map of the code

| Path | What |
|---|---|
| `index.html` | The whole app (about 6,800 lines: HTML, CSS, JS in one file). Sections are marked `// ---- name` and `// ================= name`; grep for them |
| `config.js` | Supabase URL, publishable key, `siteUrl` for confirmation emails, `linkUrl` (Ethan's domain `https://gaffermanager.app/`) for every link sent to people outside the app. Never send the GitHub address to anyone: with `linkUrl` empty the buttons that send links (`linkBase`) don't show |
| `sw.js` | Offline cache. **Bump `CACHE` on every web change** |
| `privacy.html`, `support.html` | App Store pages (linked from the listing). The privacy page must cover any new data (it covers squad chat, for example) |
| `vendor/` | Bundled Supabase JS and fonts, so the app works with no signal |
| `scripts/build-web.mjs` | Copies the web files into `www/` for Capacitor (`www/` isn't committed) |
| `scripts/asc-certs.mjs` | CI helper: lists and revokes the dev certificate each signed build creates (Apple caps them) |
| `ios/App/App/` | iPhone app shell: `AppDelegate.swift`, `Info.plist`, entitlements, `whistle.wav` (notification sound, registered in `project.pbxproj` Resources), `PhoneHighlight*.swift` ("Mark a highlight" in the iPhone's Shortcuts app) |
| `ios/App/Clip/` | Gaffer's App Clip (SwiftUI, iOS 16, bundle id `com.randomedp.aipoweredtactics.Clip`, embedded in the app under `AppClips`). `ClipLogic.swift` is plain Foundation (reading the link, the one call, the words; `tests/clip/main.swift`); `ClipApp.swift` is the screen. See "Friendly games" |
| `ios/App/Watch/` | Apple Watch app (SwiftUI). `MatchLogic.swift` is the pure, Codable "WatchBrain" with all the decisions; `ContentView.swift`, `MatchModel.swift` and `WatchApp.swift` are the UI and the WatchConnectivity glue; `HighlightIntent.swift` is the "Mark a highlight" App Intent (Action button, Siri, Shortcuts) |
| `plugins/reel-cutter/` | Local Capacitor plugin package (Swift). Several plugin classes live in it, listed in the next table |
| `music/`, `scripts/make-music.py` | The beat edits' three tracks (Gaffer's own, synthesised by the script; `BEATS` in `index.html` holds their tempo, drop and end-card bars). Copied into the app by `build-web.mjs` |
| `supabase/migrations/` | `0001` … `0041` are applied to the live project (`0036` is Goal of the Week; `0037` lets the ad unlock a reel before it's made; `0038` is when the ball goes in, for beat edits; `0039` is comments on posts; `0040` is friendly games, applied as `0039a`/`0039b` through the MCP; `0041` is the App Clip's `friendly_preview`; `0042` is the Highlights tab's Just me; `0043` is the no-ad unlock; `0044` is the Goal of the Week prize; `0045` is Home's All feed; `0046` lets squad players run a game they started; `0047` unlocks a watched ad straight away; `0048` is any team size, 2 to 99 a side; `0049` is your own short clips; `0050` is the other side's scorers in friendlies; `0051` is a full poll's waitlist; `0052` lets the player running a game close its poll and report a challenge's score; `0053` is a game's full-video link; `0054` is ad-free teams; `0055` makes polls forget the answers of players taken out of the squad). New ones are numbered on from 0056 |
| `supabase/functions/` | `team-notify` (all push notifications), `reel-voice` (AI commentary), `live-stream` (live streaming through Cloudflare), `clip-store` (highlight clips in Cloudflare R2, and your own short clips with `own: true`), `ad-reward` (AdMob's signed call when a rewarded ad was watched; the one deployed with verify_jwt = false), `gopro-link` (what's in a GoPro share link, for the highlights; an iPhone video comes from Photos), `game-started` (old kick-off-only push, kept for old builds; the current app doesn't call it) |
| `supabase/seed_sons_of_pitches.sql` | One-off import of the original team (already run) |
| `.github/workflows/ios.yml` | Tests (four shards) with the build check alongside, and the TestFlight upload after the tests (`-f testflight=true`; `-f force=true` builds even if tests fail, for emergencies only) |
| `.github/workflows/android.yml` | Every push: the `android` tests, then builds the Android app (`.apk` to install, `.aab` for Google Play) as the run's artifacts. Run by hand with "Upload to Google Play" for the internal testing track (needs the Android secrets, section 7) |
| `android/` | The Android app shell (Capacitor). `MainActivity.java` (the back button), icons and splash in `app/src/main/res`, signing and version in `app/build.gradle`. `app/src/main/assets/public` is git-ignored and filled by `npx cap sync android` |
| `.github/workflows/store-text.yml` | "Update App Store text and pictures" (run by hand): sends `store/text/*.txt` (name, subtitle, description, keywords, promotional text, What's New in `whats_new.txt`: rewrite it for each new version) to App Store Connect through `scripts/asc-text.mjs` with the `ASC_*` secrets; with "Pictures too" ticked, `scripts/asc-shots.mjs` also replaces the 6.9" iPhone pictures with `store/6 iPhone (6.9 inch)` (only on a version that can still be edited; new ones go up before the old ones are deleted). With "Header and search pictures" ticked, `scripts/asc-header.mjs` uploads `store/4 Header and Search Results` to the app's asset library once and places the header (3840×1646) and search picture (3:2) on every language of the editable version that has none (Apple refuses review while any language lacks a header: "English (U.K.) - Header Image - This field is required", November 2026). Unticked "Send it" only shows what would change. Tests: `storetext.test.mjs`, `storeshots.test.mjs`, `storeheader.test.mjs` |
| `.github/workflows/db-backup.yml`, `db-restore.yml` | Gaffer's own nightly database backup (`scripts/db-backup.sh`: pg_dump, restored on the runner to check every row, encrypted, into the private R2 bucket `gaffer-backups`, 30 nightly plus 12 monthly) and, by hand only, a restore into a new Supabase project. `supabase/BACKUPS.md` has the secrets and the procedure. Test: `backup.test.mjs` |
| `.github/workflows/watch-shots.yml` | Takes Apple Watch App Store screenshots in a simulator (run by hand) |
| `store/` | App Store pictures, in the folders App Store Connect wants, plus social pictures in `5 Social` (squares, stories, a wide one). `node store/capture.mjs` plays SOP FC 15–2 Dog Squad through the test harness and takes the redesigned app's screens (402×874 @3×, dark mode), then `node store/compose.mjs` lays them all out in the purple style. `store/src/footage/` holds stills from that game's real highlights (the score box and GOAL bar are Gaffer's own); the screens' videos show them. Nothing behind the Experimental switch goes in |
| `shots/` | Raw screenshots from `tests/shots.mjs`, for checking the design |
| `tests/` | Section 9 |

The plugin classes in `plugins/reel-cutter/ios/Sources/ReelCutterPlugin/`:

| Class | What it does |
|---|---|
| `ReelCutterPlugin` | `saveVideo({url, file, job})` (a finished video downloaded as it is, for Save or share), `beatEdit` (a beat edit, see Highlights; the plan is read by `BeatEdit.swift`), `pickVideo({slot})`, `trimVideo({path, start, dur, file})` (your own short clip for posting: up to 30 s, 720p, about 3 Mbit/s), `socialVideo` (a post made tall for social media), `verticalVideo` (highlights made vertical, following the play: `VerticalVideo.swift`, `FollowPath.swift`), `fetchVideo({url, key, size})` (a GoPro link's video, or an iPhone's shared the same way, downloaded in the background, `BackgroundDownloads.swift`), `cut({clips:[{path,start,dur,caption,file,voice,voiceAt,bug,lower}], look, outro, …})`, `joinReel`, `share`, `shareText({text,url})`, `cleanup`. Uses AVFoundation. Footage from different cameras is turned upright and fitted to one frame. The graphics are in `ReelGraphics.swift` (see Highlights) |
| `WatchLinkPlugin` | The phone side of the watch link. It keeps a durable inbox of watch presses (UserDefaults `watchlink.inbox`), `push({state, seen})` and `pending()` |
| `ChatQuietPlugin` | Wraps the push notification handler so the open team chat's messages arrive without banner or sound, and so do the team's goals while its live stream is on screen. JS calls it as `ChatQuiet.quiet({code, live})` from `renderTabs()`/`renderLive()` via `chatQuiet()` |
| `GameCalendarPlugin` | The "add to calendar" sheet |
| `AppReviewPlugin` | Reviews on the App Store: `ask()` (Apple's own stars, `AppStore.requestReview`) and `write({id})` (opens Gaffer's page on Write a Review; with no id it looks the app up by bundle id in Apple's public lookup and keeps it) |
| `VoiceOverPlugin` | Your own commentary over a reel: `permission`, `prepare`, `start`, `level`, `stop` → `{path, dur, spans}`, `discard`, `mix({path, voice, lead, spans, file, job})`, `settings`. Speech spans and the game sound's dips are `VoiceSpans.swift` (plain Foundation, `tests/voice/main.swift`) |
| `ClipHandoffPlugin` | `take()` → `{url?}`: a friendly's personal link left by the App Clip (or by an App Clip link that opened the installed app, `SceneDelegate`) in the app group `group.Com.randomedp.aipoweredtactics`, key `gaffer.link`; given once |
| `MatchVisionPlugin` | Experimental player tracking (Apple's Vision finds the people and reads shirt numbers; it was YOLOX-S on Microsoft's ONNX Runtime until that package was taken down in November 2026) |
| `LiveCamPlugin` | "Film with this iPhone": `start({url,title})`, `show()`, `stop()`, `state()`, event `state`. Streams the iPhone's camera over RTMPS to the camera link (HaishinKit 2.2.5, 720p ~2.5 Mbps, adaptive) and records 1080p HEVC to Photos at the same time (`CamRecorder`, its own AVAssetWriter, stamped with the start time). Native full-screen `CamScreen`, laid out for a phone on its side (the app stays portrait; the screen turns its contents by the accelerometer) |

**Identifiers:**
- Bundle ID: `com.randomedp.aipoweredtactics`. That is also the APNs topic.
- Supabase project ref: `kvefpqigpqprxfelesrb`.
- Clips: Cloudflare R2 bucket `gaffer-clips`, played from its public address (`config.js` `clipsUrl`, an r2.dev address).
  The old Supabase bucket `clips` (public read) only holds clips not yet moved across.

## 6. How the important parts work

### Data and sync between phones
- A team lives in Supabase. Each phone also keeps a local copy (`localStorage` `apt-app`, `apt-team-<code>`), so the app
  works offline at the pitch.
- **Gaffers write.** Changes go up a moment after each edit, and only the parts that changed (`save()` → `syncAll()`).
  The live game is upserted into `live_matches`.
- **Everyone else reads.**
  - A Supabase Realtime broadcast channel `team:<code>` carries only "something changed" signals: `changed`,
    `kickoff`, `goal`, `chat`. Clients then re-read through RPCs such as `get_team(code)`.
  - **Nothing is peer-to-peer.**
- **Followers logging goals:** they go through `queue_goal` into `goal_queue`, and the gaffer's app folds them in.
  The score locks on every phone for 8 s after a goal, so a goal is never counted twice.
- **A second gaffer's stale phone must never undo the game:**
  - Time-up (`etKey`) is not saved to the team.
  - On wake, `awake()` marks the phone `stale` and pulls before any save. `pullGoals` is skipped while stale.
  - Tests for this are in `sync.test.mjs` and `link.test.mjs`. Don't weaken them.

### Phone ↔ Apple Watch
- The watch's brain is `ios/App/Watch/MatchLogic.swift`: pure and persisted, so it survives restarts.
- **Phone → watch:** the phone's state carries `gid` (game id) and `acks` (watch presses the phone has dealt with).
- **Watch → phone (presses):** start, end, resume, subs, goal, hl. Each press carries `id`, `at`, `gid` and
  `to`/`from`.
  - The watch shows its own claim on top until the phone acks the press.
  - It resends every 30 s and gives up after 3 h.
- **On the phone:**
  - `WatchLinkPlugin` keeps every press on disk until the web app says it's been dealt with.
  - JS `watchKeep`/`watchDrain` apply presses in `at` order, never twice.
  - `watchFetch` runs on wake and every 5 s.
- **Action button / Siri:** `MarkHighlightIntent` (`HighlightIntent.swift`) runs `MatchModel.shared.highlightFromButton()`, which can
  run with the app closed: it waits up to 5 s for WatchConnectivity, presses through the same brain, and sends the press
  both by `sendMessage` and `transferUserInfo`; the phone deals with each press id once (`watchSeen`, kept across restarts).
  What it says back comes from `WatchBrain.highlightSaid` (tested in `tests/watch/main.swift`).
- **The iPhone has "Mark a highlight" too** (`ios/App/App/PhoneHighlightIntent.swift`, logic in `PhoneHighlight.swift`).
  The Action button's Shortcut list only offers shortcuts from the user's Shortcuts library, and those are made on the
  iPhone from iPhone apps' actions, so a watch-only intent never shows there (Ethan found this). Run from the watch, iOS
  runs it on the iPhone. It makes the same `hl` press from `watchlink.latest` (the last state sent to the watch) and posts
  `gaffer.phonePress`; `WatchLinkPlugin` takes it like a watch press, or, if the app was started just for the shortcut,
  it goes straight into `watchlink.inbox`. Tested in `tests/plugin/main.swift`.
  Setting it up: Shortcuts app → Gaffer → "Mark a highlight" → add it to My Shortcuts, with "Show on Apple Watch" on;
  then Watch app → Action Button → Shortcut → pick it.
- **Staying on screen during a game** (Ethan, October 2026: it kept going back to the watch face): from set-up to full time
  (`MatchState.staysOnScreen`) `MatchModel.stayInFront` runs a football `HKWorkoutSession` (HealthKit entitlement in
  `Watch/Watch.entitlements`, `workout-processing` background mode), which is the only thing that keeps a watch app in
  front when the wrist is raised again. Health is asked once (share workouts, nothing read) and nothing is saved. If Health
  is refused or the workout is ended by something else (another workout app), the old physical-therapy runtime session
  takes over for that game (it only runs in the background). Test: `watchscreen.test.mjs`, `tests/watch/main.swift`.
- The watch buzzes for subs by its own clock. Changes wait for the gaffer to confirm (the subs pop-up on the phone and
  the watch).
- **Match-day timing** (Ethan, after a real game where the ref called changes early and halves weren't exactly 15):
  - **The 30 seconds before a change** (`subSoon`, `SOON_MS`; watch `MatchState.changeSoon`): the change is picked out
    (`#swapCard.soon`, "Subs coming up at 5:00"; on the watch "Subs coming up") with Subs done, and a light tap, no alarm.
    Subs done then makes it early: `m.ok` is set to the coming block, and `curSeg` treats `m.ok > clockSeg` (same half) as
    the block being played, so nothing is asked at the minute. An early Subs done from the watch is taken the same way
    (the `subs` press when `subSoon` matches its change). The watch's `pressSubsDone` allows it in that window too.
    `takeOut` keeps an early change (`Math.max(m.ok, clockSeg)`).
  - **The bench at kick-off**: a sheet before kick-off (`#benchSheet`, `renderBench`, once a game, `m.benchSeen`) with who
    starts on the bench, who's in goal and the first change; Got it or Kick off closes it. It sits over the dock, clear of
    Kick off. The watch's glance shows "Bench: …" before kick-off (`MatchState.benchNames`).
  - **A goal is timed from the tap on Goal** (`pick.at` → `stampAt`/`addGoal(ev, at)`; followers' `ts`; the watch's
    `goalTapped()`/`pressGoal(at:)`, believed for two minutes), not from when the scorer was picked.
  - **Undo of a goal unlocks the score** straight away (`lockUntil = 0`), so the right goal can go in.
  - Tests: `matchday.test.mjs`, `tests/watch/main.swift` (27).
- **Changing who's on now: Change team** (Ethan, 27 October 2026: "edit who's playing mid game really easily and then
  quickly recalculate mins down below, while also showing mins currently playing"; then 10 November 2026: "a clearer change
  team button which brings up like a list of buttons of who's playing and highlight the 4 on field (keeper different
  button)"): under Right now the gaffer (or the runner) taps **Change team** (`#teamBtn`, `teamOpen`, sheet `#nowPick`,
  `renderNowPick`, state `np {gk, on, mode}`). The keeper is on a button of their own (`data-tgkopen`, `.gkp`; tapping it
  asks who goes in goal, `data-tgk`, and the old keeper takes the new one's place in the list); everyone else is a button
  with minutes played (`data-tp`), the ones on the pitch picked out in the kit colour (`.sel`). As many are picked out as
  the stretch has outfield players (`s.on.length`: the side less the keeper, one fewer during a sin bin; never a fixed 4),
  and Make the change (`#teamDone`) waits until the count is right (`#teamCount`: "Pick 1 more", "Take 1 off") and
  something changed. The names under Right now are plain chips (no more tap-a-name). `teamNow(m, G, want)` makes it all
  from this minute (`nowAt`: `splitAt` the stretch, `m.ok` moved on like an injury, so nothing waits for Subs done; before
  kick-off or at half time it changes who starts): a new keeper to the end of the game (`gkFrom`, shared with
  `keeperNow`), then each player brought on (fewest minutes first) keeps the place of one taken off (most minutes first)
  until that one was next due a rest (or half time), then one `rebalance` reworks the later stretches towards everyone's
  planned minutes (only where it's owed, never undoing a swap just made in the stretch straight after; `keep` takes a
  list). The notice says who's on for who (`teamSaid`) and who ends on what (`planMsg`), with Undo for two minutes
  (`swapUndo`, kept on the phone only). Not while a change is due (Subs done first; the button is greyed and `#nowHint`
  says so). The minutes table under the line-up (`#minsLive`, `renderMinsLive` from `renderClock`, so it ticks) shows each
  player's minutes played so far (`playedMins`: a change waiting for Subs done leaves the old line-up on) and by full
  time. Everyone sees the table; only the gaffer's phone has Change team. The watch gets the new line-up and changes
  through the usual push; it has no swap of its own. Test: `nowswap.test.mjs`.
- **Subs on a pitch, the default** (Ethan, 30 November 2026: "show a similar field to the one that shows who's playing
  when voting, with a bench at the bottom ... click who's coming off/on and tap with the opposite", with a bubble of minutes
  played on each player): under Right now, `#pitchLive` (`renderPitchLive`, also from `renderClock` so it ticks) draws the
  line-up on a pitch like the poll's (`pvSpots`: by position, we attack up, keeper at the bottom) with the bench as a band
  along the bottom. Each player has a bubble top right (`.mb`, `minsTone`: whole minutes from `playedMins`, green 5 or
  under, yellow 6 to 10, red over 10; Ethan only said red for 15 or over, so 11 to 14 being red is our reading). The gaffer
  (or the runner) taps one (`pvSel`), then someone on the other side of the line; `pvPair` makes the line-up and
  `teamApply(k)` makes it exactly as Change team does (from now, plan reworked, notice with Undo). The keeper swaps with
  anyone. Not while a change waits for Subs done (`teamOk`). A **Pitch / List** switch (`#subView`, `SUBV`, `apt-subview`
  per phone) brings back the old names with Change team; games among the squad and more than 11 on (`PITCH_DOTS`) keep
  the list. Followers see the pitch and bubbles with nothing to tap. Test: `pitchsubs.test.mjs` (`nowswap` uses List).
- **Players make the subs, the default** (Ethan, 30 November 2026: "get rid of the suggested subs, just have this and
  players will do it. All you need to do is do a small prompt every 5"): **Suggest the subs** on the new game screen
  (`#suggestSubs`, `A.suggest`, per phone, off to start; the tests' phones start with it on) brings back the planner. Off,
  Next: kick-off skips the minutes screen and the game has `m.own`: every stretch is the starting line-up, `rebalance` does
  nothing, a change made on the pitch (`teamNow`/`swapNow`) lasts to the end of the game, and the notice has no plan talk.
  Every `m.sub` minutes of a half there's a nudge for a minute (`ownNudge`, `NUDGE_MS`, Got it `#nudgeOk`, `nudgeOff`): a tap
  (`buzz`), the card says "Time for subs?" (`.soon`), the clock counts to it (`ownNext`, "Until the next subs") and the
  lock screen has it (`upcomingAlerts`). No rota or Edit upcoming subs. The watch gets no planned changes, so it doesn't
  buzz for subs; it has no nudge of its own yet. Test: `ownsubs.test.mjs`.
- **The sin bin** (Ethan, 10 November 2026: "a button for someone getting sin binned on our team. It's a 5 min sin bin where
  we only have 3 players"): Sin bin under Right now, beside Player injured or leaving (`#binBtn`, sheet `#binPick`, `binApply`) or on the watch (below the buttons
  page's grid, `SinBinList`, press `bin` with `p`) picks an outfield player on the pitch. `sinBin` takes them out of `on`
  and `bench` from this minute (`nowAt`) for five minutes of the game clock and puts nobody on: whoever would have come on in
  their place (they were due a rest) waits on the bench, and the time owed to them is given back later (`rebalance`). What's
  left at half time is served at the start of the second half. `m.bins` keeps `{p, h0, f0, h1, f1, eh, em}`: the stretch it
  starts, the stretch they come back in (the first whole minute after the five minutes; `h1` 9 means not before full time)
  and when the five minutes are up (`em` ms on half `eh`'s clock). Coming back is an ordinary change (`swapAt` counts someone
  back from the sin bin as coming on), which can be made with Subs done as soon as the five minutes are up (`binBack`; the
  watch gets `early` on the change). `binsIn` keeps an injury from refilling the gap. The countdown is `#binLine` under the
  clock and a Sin bin row under Right now (`renderBins`); the watch gets `bins` and shows it on the glance
  (`MatchState.binLine`), with a tap when the time's up (`binUp`). Undo (two minutes) puts it all back. Not for the keeper,
  not at half time, not while a change waits for Subs done. Tests: `sinbin.test.mjs`, `tests/watch/main.swift` (29).
- This is the most safety-critical code in the app. Any change needs `node tests/run.mjs watch link plugin match
  watchlink sync` to pass.

### Push notifications
- They are sent by the `team-notify` edge function using an APNs JWT. Secrets: `APNS_KEY_P8`, `APNS_KEY_ID`,
  `APPLE_TEAM_ID`.
- **Kinds:** kickoff, goal, poll, highlights, nudge (only to players who haven't answered the poll), claimed, chat,
  challenge, join, live, report (to Gaffer's moderators, see "Looking after what people share"), movedup (off a poll's waitlist).
  - The function writes the wording for claimed, chat, challenge, join, live and movedup itself; the others come from the caller.
- **Sound:** the payload uses `whistle.wav` (a synthesised referee's pea whistle bundled in the app) for everything
  except chat, which uses `default`. Phones on builds without the file fall back to the default sound.
  - Lock-screen game alerts (`syncAlerts`, LocalNotifications) also use `whistle.wav`.
  - The watch's own alerts are haptics.
- **Turning them on:** iOS only lists Gaffer under Settings → Notifications once the app has asked. Settings in Gaffer
  always has a Notifications section (`renderNotes`, `#ntfSec`) saying where things stand, with "Turn on notifications"
  that has iOS ask there and then, or, if they were refused, exactly where in iOS Settings to switch them on. Josh
  couldn't before (he'd said "Not now" to the pop-up). Test: `notify.test.mjs`.
- **When notifications are off:** `pushCheck`/`pushOff` unregister the phone (delete its `push_tokens` row) if
  notifications are switched off in iOS Settings, so the nudge count stays honest.
  - The nudge response returns `people` and `sent`, and the UI shows a red mark next to players with no phone.
- **Chat:** while a team's chat is open on screen, its chat pushes are silent (`ChatQuietPlugin`). The app still
  receives them and pulls the message in.
- **Tapping a notification** routes by kind: chat → chat, challenge → rivals, poll/nudge → games, highlights →
  highlights, join → home, live → the stream.

### Signing in and making an account (two pages; Ethan asked)
- The welcome screen's Account card has **Sign in** (`#acctBtn`) and **Create account** (`#acctNew`); Create a team when
  signed out opens Create account. Both are the one `v-account` view in a mode (`AM`, `acctOpen(mode)`, `renderAccount`):
  `in` (email, password, Sign in, Forgot your password?), `up` (email, password, username, the terms box, Create account),
  `forgot` (email, Send me a reset link: `resetPasswordForEmail`, back to the website) and `new` (choose a new password,
  `updateUser({password})`). Opening the reset link signs them in for it and Supabase says `PASSWORD_RECOVERY`, which
  opens `new`. After making an account (email still to confirm) it moves on to Sign in with the email kept.
- The reset email is Supabase's own template and goes out through Supabase's mail, which has a small hourly limit on the
  free plan (shared with confirmation emails). Tests: `signin.test.mjs`; the mock has `resetPasswordForEmail` and
  `window.__recover(email)` for the link being opened.
- **Signing back in** (Ethan: it asked him to make a team when he already had one): signing out leaves no teams on the
  phone, so until `my_teams` answers the welcome screen says "Getting your teams…" (`#wLoad`, `myTeamsBusy`) instead of
  showing Got a team code? and Start a team (`#wJoin`, `#wStart`); then the account's teams come first, under "Your
  teams" (`#wLead`). Test: `signback.test.mjs` (it holds `my_teams` back to see the screen in the meantime).

### Ask to join (`0016_join_requests.sql`)
- Someone with the team code whose name isn't in the squad still makes an account and fills in their details.
  `request_join` creates a pending request, and `team-notify` kind `join` tells the gaffers once per request.
- Gaffers see the requests on Home (`#askCard`, `renderAsks`) with or without the notification, and allow or deny them
  with `decide_join`. Allowing one adds a player that is already linked to that account.
- Someone who was denied can't ask again for 7 days.

### Highlights (cut on the phone)
- Every logged event is timestamped. Cutting is gaffer-only and needs the iPhone app.
- **The flow:**
  1. The gaffer marks on a pitch drawing where each camera stood (up to 4, draggable). The positions are remembered per
     team in `localStorage` `apt-cams:<code>`.
  2. They pick each camera's video, from Photos, with an optional separate second-half video.
  3. **Line up the video** (one camera at a time, tabs if several): the list has kick-off, the second-half kick-off and
     every moment. The gaffer picks one, drags the video (`#cutPrev`, through `convertFileSrc`) to it (a goal: when the
     ball hits the net) and taps "It happens here"; the next unmarked one is picked. `k.marks` ('ko', 'h2', 'e:<at>' →
     seconds in its video). `camAt` works out every moment: kick-off sets the first half's clock and the second-half
     kick-off the second's (they differ if the recording paused, or the second half is its own video); until marked, the
     recording's start time stands in (`sync`/`sync2`). Marked moments give how late moments were logged (the middle
     value, same half first), applied to every moment not marked; a marked moment is used exactly. A mark more than a
     minute from where the others put it is questioned; Clear removes one. Ethan asked for this after his first real
     cut came out late. `cuttiming.test.mjs` covers it.
     **No second-half footage** (Ethan forgot to press record for one): next to Add a second-half video, "No second-half
     footage" sets the camera's `k.no2`; `camNo2` keeps its second-half moments out of the line-up (`cutRows`) and gives
     them no clip from it (`camSeg` returns null, so another camera that filmed them is used). They still count in the
     stats. "There is second-half footage" takes it back. Test: `nosecondhalf.test.mjs`.
  4. The phone cuts. **It carries on while you use the rest of Gaffer** (Ethan, October 2026): "Use Gaffer while it cuts"
     (or Back) leaves it running, and a bar above the tab bar (`#cutBar`, `cutBarDraw`, fed by `cutSay`) says what's being
     cut and how far it's got on every screen but the cut's own and the game's; tapping it goes back. When it finishes or
     stops elsewhere the bar says so until the cut screen is seen (`CUT.seen`). One cut at a time (`cutBusy`: Cut from video
     opens the one running), and no switching team mid-cut (`openTeam` refuses; the cut saves and uploads to the open
     team). On iOS 26 the cut also carries on in other apps with **iOS's own progress card** (Ethan chose it; a Live Activity on the Lock Screen and at the top of the screen, from continued processing, no widget target or Apple setup): `ContinuedWork.swift` in the plugin, `bgStart({title, subtitle})` / `bgUpdate({subtitle, p})` / `bgEnd({ok})`, JS `cutBg`, `cutSay` keeps it up to date (`CUT.frac`); the identifier is `$(PRODUCT_BUNDLE_IDENTIFIER).work.*` in Info.plist `BGTaskSchedulerPermittedIdentifiers`, a new name each cut. The card going early never stops the cut (event `bg` `ended`, `cutBgSaid`; the cut carries on while Gaffer is open and the screen says so): iOS can't say whether its stop was pressed or it took the card back, and Ethan lost a finished cut to the second (November 2026). The card's progress moves on a little every 10 s even when the cut's doesn't (`ContinuedWork.nextUnits`, heartbeat; `tests/continued/main.swift`), as iOS takes back a card that stands still. Stop on the cut screen (two taps, `cutStop`, `#cutStop`) is the only stop: the plugin's `cancel({job: 'cut'})`, `CUT_STOPPED`. Older iOS: no card, and the screen says iOS pauses the cutting once Gaffer is put away (only the uploads carry on). Test: `cutaway.test.mjs`.
- **A camera's video from a GoPro share link** (Ethan, October 2026: his footage all goes to GoPro's cloud; an iPhone video
  still comes from Photos): "Add from a GoPro link" under the cameras, or "Paste a link" on a camera or for its second half
  (`gpOpen`, `gpBox`, `CUT.gp`). The `gopro-link` edge function (gaffers only) reads the share with GoPro's own public API
  (`api.gopro.com/collections/<id>/media` for the older short ids, `/media/items/<id>` (each video under `medium`) for the newer
  ids with dashes, which Ethan's links are, then `/media/<id>/download`; no GoPro sign-in, checked against a real link in
  October 2026) and returns each video's address, newest first; it picks GoPro's 1080p copy of a 4K/5.3K video (a half of
  5.3K is over 10 GB) and the original when that's 1080p or less. Several videos: the gaffer picks which. The phone then
  downloads it straight from GoPro (`fetchVideo`, iOS background transfer, `BackgroundDownloads.swift`; never through
  Supabase or R2, as the phone needs the file to cut anyway), keyed by video so a second go picks up the same file, and
  checks there's room first. GoPro's addresses last about an hour. `camTake` then treats it like a video from Photos; its
  start time is GoPro's `captured_at`, which is the camera's local clock written with a Z (`gpCreated` takes it as local
  time unless only UTC puts kick-off inside the video). Test: `gopro.test.mjs`.
- **Watch the full game** (Ethan, November 2026: "a button to view the full game. This would still be hosted on GoPro servers"; an iPhone video's link works too): a game keeps the link to its whole video in `games.full_video` (`0053`, `r.full`, written straight by gaffers like `reel`, given by `get_team`, never by `view_team`). A cut that downloads from a GoPro share link keeps that link by itself (`gpGet` → `fullSave`; a second link on the same game doesn't replace it). Gaffers paste one onto any game (Add a full-game link on a game without footage, or Edit footage → Add/Change the full-game link: `HLM.kind 'full'`, `fullSheet`, `fullApply`, `fullOk` finds the address in a shared message; Take the link off). Everyone in the team gets **Watch the full game** (`fullBtn`, `.mhbtn.fullbtn`, `data-full`, one document listener) under the whole-match button, on a game without footage, and on the cut screen; it only opens the link (`window.open`), so nothing is copied. Test: `fullgame.test.mjs`.
- **Highlights in 4K** (Gaffer tier, `hasGaffer()`; Ethan, October 2026): a switch on the cameras screen (`#cut4k`, `HD4K`,
  `sharp4k()`, `apt-4k` per phone). On, a GoPro link asks `gopro-link` for `res: '4k'` (`pickVersion`: the original up to
  3840×2160, a 5.3K one still the 1080p copy) and `cut` gets `quality: '4k'`: each clip is made 4K at about 16 Mbit/s from
  footage bigger than 1080p, else 1080p at about 6 Mbit/s (`ReelCutterPlugin.sharpness`), instead of the usual 960×540 at
  2 Mbit/s. The cut's reel, `joinReel` and `relabel` keep a sharp clip's size by themselves (from the first clip). A 4K clip
  is about 8 times the R2 storage of a usual one.
- **Which camera each moment comes from:**
  - our goals: nearest the opposition goal;
  - goals against: nearest our goal;
  - saves: nearest our goal;
  - other highlights: nearest the opposition goal;
  - with "Teams swapped ends at half time" ticked (the default), second-half moments flip ends;
  - a camera whose video doesn't cover the moment is passed over for the next nearest.
  - The code is `cutPlan`, `camOrder` and `camSeg` in `index.html`.
- **Slots:** camera `id` uses `pickVideo` slots `id*2+1` (main) and `id*2+2` (second half).
- **Output:** one clip per moment, uploaded to the `clips` bucket and the `clips` table, plus a joined reel with an
  outro card that stays on the phone for sharing. The reel is joined from the finished clips (their watermark, captions
  and commentary already in; `Segment.voiced`), not cut again from the game's video, which was slow enough to look stuck.
  An export that makes no progress for 3 minutes is stopped; if the reel fails the clips are still uploaded and the done
  screen says why (`reelError`).
- **Reading the video:** with full Photos access (asked once, before the picker) the picked video is used where it is in
  the library (`inPlace`, `PHImageManager`, the version as it looks in Photos, else the original), so nothing is copied;
  otherwise it's copied into the working folder as before.
  iOS only lets the app read such a file while Photos' own `AVURLAsset` for it is kept, so the plugin keeps it
  (`picked`, by path) and the cut uses that asset. Letting go of it gave Ethan "That file has no video in it" after the
  commentary had been recorded (build 128). Before cutting, JS asks `readable({paths})` and, if a video can't be opened,
  says to choose it again (Change video keeps the marks when it's the same video, `sameVideo`) without recording anything.
- **Timing:** each clip runs from `PRE` (8 s) before its moment to `POST` (6 s) after (Ethan cut it from 15 s before).
- **Size:** every clip is re-encoded to about 2 Mbps H.264 after export (`shrink`).
- **Where clips live: Cloudflare R2** (`0021_clips_in_r2.sql`, `clip-store`). The Supabase free plan's 1 GB of storage
  and 5 GB a month of downloads were filling up; R2 is free to 10 GB and free to watch. The cut asks `clip-store` for
  upload links (`upload {paths}`: presigned S3 PUTs, an hour each, only in the team's folder, gaffers only) and the phone
  PUTs each file straight to R2; rows get `store: 'r2'`, and `clipUrl` plays them from `CFG.clipsUrl`. If R2 isn't set up
  (`reason: 'not_configured'`) or refuses a file, that clip goes to the old Supabase bucket instead and the done screen
  says so. Clips cut before R2 are moved by the gaffer's app by itself (`clipsMove`, after a pull: `adopt {game_id, seq}`,
  one at a time, each once a session, and after a failure not again for 12 hours, `triedLately`/`markTried` in
  `apt-tried`): the function copies both files to R2, marks the row, and only then deletes the old files. Before any of
  it the function puts a tiny `<team>/.probe` file in R2 (`r2Ready`, kept 10 minutes); if R2 refuses, `adopt` and `check`
  answer 503 `r2_refused` with R2's own reason (also in the function logs) without fetching any video, and `upload`
  answers `not_configured` so every build goes straight to the old storage. An EU-jurisdiction bucket is found at
  `<account>.eu.r2.cloudflarestorage.com`; `R2_HOST` overrides the address. Secrets are trimmed. Deleting a game's highlights calls `remove`. Secrets: `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`
  (plus `CLOUDFLARE_ACCOUNT_ID`). The bucket's CORS allows GET/PUT/HEAD from anywhere (uploads come from the app's web
  view). Tests: `r2.test.mjs` (the real function; its signing is checked against Amazon's worked example), and
  `cuttiming`, `reels`, `house` for the app.
- **Commentary** (in the highlight maker for gaffers, `hasGaffer()`; no longer experimental): an iPhone won't play a
  second sound over a video, so a clip cut with commentary is kept twice: `path` without it and `vpath` (`<nn>v.mp4`,
  `0019_clip_commentary.sql`) with it. "Commentary on/off" (`sayOn`, `apt-say` per phone) swaps which copy plays
  (`clipSrc`). The phone never speaks over a clip itself.
- **Graphics, as on the telly** (`ReelGraphics.swift`, Core Animation layers drawn onto each clip): a score box top left
  (crest on the team colour, short names from `abbr`, the score, which changes as the ball goes in, and the match clock
  ticking a second at a time, carrying on through the second half), a bar along the bottom ("GOAL", the scorer, the minute
  and who set it up) that slides in just after the moment, Gaffer's mark top right, and the end card (kicker "FULL TIME",
  the result, the crest, then Gaffer's icon, the app's name (`outro.app`) and a "Download on the App Store" badge drawn
  with the phone's Apple logo symbol). JS works out each clip's `bug {clock, us, them, changes}` and `lower {at, tag, title,
  sub}` in `clipLook`; the clock comes from the video once kick-off is marked (`cutPlan` sets `c.clock`). The cut screen
  shows the same design in HTML ("How the clips look", `lookPreview`) with a switch for the score box (`CUT.bug`). The app
  icon is read from the bundled web files (`public/icons`). Only the per-clip export draws the score box and bar; reels
  are joined from finished clips, so nothing is drawn twice. The Swift can be type-checked off-Mac against stand-ins for
  UIKit (see section 10).
- **Whose highlight** (Ethan asked): "Mark a highlight" on the phone stamps the moment at the tap, then asks "Whose
  highlight?" with the outfield players on the pitch (in a game among the squad, everyone on it) and No one (`hlCands`,
  `pick.step 'hl'`). Closing it leaves the highlight under nobody; a highlight in the game's list can be tapped to change
  whose it is (`data-hlwho`), e.g. one marked on the watch. The watch does the same: Highlight → "Whose highlight?"
  (`HighlightList`), timed from the tap; the press carries `pick: true` and `p` (none for No one). The Action button can't
  ask, so it sends neither and the phone puts it under the wearer as before. Keeper save stays its own button.
  Tests: `hltag.test.mjs`, `watchlink.test.mjs`, `tests/watch/main.swift` (22c).
- **Remove from my highlights** (`0022_remove_from_my_highlights.sql`): on their own card (Highlights → By player), a
  claimed player can take the clip they're watching out from under their name (`hideClips`, RPC `hide_clip`). The clip
  stays in the game's highlights for everyone; `get_team` leaves them out of the clip's `pids` and lists them in `off`.
  Kept in `clip_hides` by game and moment (`clips.at`), so it lasts through a re-cut. "Put them back" undoes it.
  Tests: `hltag.test.mjs`, `db.test.mjs`.
- **The game's whole reel in Highlights** (`0025_game_reels.sql`, Ethan asked): the reel the cut joins (ending on the
  full-time card) is shrunk and uploaded with the clips (`<team>/<game folder>/reel.mp4`, and `reelv.mp4` with commentary;
  with commentary the plugin makes the reel twice, `reelCleanFile`). The plugin returns `marks` (where each clip starts in
  the reel); the game gets `games.reel {path, vpath?, store}` (written straight, not through the game row) and each clip
  `clips.reel_at`. By game then shows one video (`reelPlayer`, `.reelp`) with the moments underneath: tapping one skips
  the reel to it (`data-seek`), the one playing is picked out as it goes, and Commentary on/off swaps the reel. A game
  without a reel (cut before this, or the reel failed) plays its clips one by one as before (`clipPlayer`). Test: `reels`.
- **Watch the whole match highlights** (Ethan: "a big obvious button … with the time of them"): every cut game's card
  in By game starts with `.mhbtn` (`mhButton`: how many moments and how long, from the clips' `dur`), which opens a full
  screen player (`#mhPop`, `mhOpen`/`mhLoad`/`mhDraw`). It plays the uploaded reel when the game has one (moments skip
  to `reel_at`), and otherwise every clip back to back (`ended` loads the next), so games cut before reels were kept
  (SOP's 15–2 v Dog Squad) still get it. The inline reel or clips are folded under it (`details.allclips`, kept open
  across redraws in `HLOPEN`). Test: `reels.test.mjs`.
- **One video for games without one** (Ethan: "play the whole 6 mins in one video"): when a gaffer's iPhone opens the
  whole-match player on a game with no reel, it makes one (`mhMake`, `MK`): `joinReel` of the clips with the full-time
  card and `shrink: true` (the plugin shrinks it like the cut's reel), without commentary and with it if any clip has
  it, uploads both to the game's folder (`clip-store` upload links, or the old storage), writes `games.reel` and each
  clip's `reel_at`, and switches the player to it. Until then the clips play one after another (a follower is told the
  gaffer's phone will make it). **Save or share** in the player (`mhExport`, `EX`): the one video downloaded onto the phone
  as it is (the plugin's `saveVideo({url, file, job})`, on its own queue with "save" progress, shown as a percentage), or,
  with no one video, the clips joined (`joinReel`), then the share sheet; a second tap reuses it. It used to send the one
  video through `joinReel`, which exported all 7 minutes again and queued behind other joins (Ethan, November 2026).
  On the web it opens the reel's address. Test: `reels.test.mjs`.
- **It all carries on in the background** (Ethan: "really annoying to wait and just watch a progress bar"; his first try
  failed with "Load failed" when the 6-minute video went up from the web view). Opening Highlights on a gaffer's iPhone
  starts making a missing one video by itself (`MKTRIED`, newest game first; after a failed go, not again by itself for a day, `mk:<game id>` in `apt-tried`), with a line on the game's card
  (`[data-mkline]`, `mkShow`) instead of a screen to watch. Uploads go through iOS's background transfer service
  (`BackgroundUploads.swift`, plugin `upload({path, url})`, "upload" progress events; `upFile` in JS, and the cut's own
  `up`), which carries on with the app put away or closed. A made video is noted on the phone first (`apt-mk-pending`)
  and handed to the team (`mkFinish`) when its upload answers, or, if Gaffer was closed, the next time the team loads
  and its public address answers a HEAD (`mkResume`). `joinReel` asks iOS for background time like the cut; if iOS
  stops it anyway (put away too long), it says "Paused…" and starts again by itself when Gaffer is back
  (`visibilitychange`, `MK.again`), at most twice by itself (`MKPAUSED`), then it says to keep Gaffer on screen and leaves it for the day; opening the whole-match player starts it again. Not used: iOS 26's continued-processing tasks (reported not to fire on release).
  **Every join has its own folder** (`WorkFolders.swift`, `tests/folders/main.swift`): `joinReel` used to clear one shared `reel` folder, so the copy with commentary deleted the copy without it before it went up and the one video never finished (Ethan, build 248). Folders go after a day. `joinReel({job})` is said back with its progress, so the one video (`job: 'mk'`) and someone's reel waiting behind it on the plugin's one queue don't show each other's progress, and the one video isn't started by itself while another reel is being joined (`joinsBusy`).
- **Fix a goal** (Ethan: "pressed it wrong in the heat of the moment"; game card, gaffers, `fixOpen`/`renderFix`/`fixApply`,
  `#fixPop`): pick the goal (`fixGoals`: ours, or both sides among the squad), then who scored and set it up (`fixCands`:
  those in the game's `per`, on that side). It moves the goal and assist in `r.per` and the event, and `syncAll` rewrites
  `game_players`/`game_events`; the clip's `label` and `pids` follow. On the iPhone the clip that moment leads is made again
  by the plugin's `relabel({url, lower, look, voice, voiceAt, file})`: the clean copy is fetched and the new bar along the
  bottom drawn over the old one (`lower.over` is the old bar; `ReelGraphics.lowerThird` makes the new one at least as big
  and solid, with the same slide-in, so none of the old shows), with a new commentary line for the voiced copy (asks
  `aiAsk` first). Nothing is cut from the match video and no other clip is touched. The new copies go up under a new name
  (`01-<stamp>.mp4`, so no phone keeps the old one), the row points at them and the old files go. The game's one video is
  cleared and joined again from the clips (`mhMake` with `MKVER`, `reel-<stamp>.mp4`). On the web only the stats and
  caption change, and it says to fix it again on the iPhone. Making the clip again can take minutes (Ethan's took 20 with
  Gaffer put away) and coming back re-reads the team, so every change lands on whichever copy of the clip and game is
  current (`mark`, `gameNow`), the phone's saved clips are rewritten (`clipsKeep`) and an open whole-match player moves
  onto the new clip (`mhRebind`, also after every pull; a clip that won't load re-reads the team once). Before this the
  phone kept playing the old file it had just deleted. Test: `reels.test.mjs`.
- **A game's card in By game** (Ethan's rework, October 2026): with footage, under the whole-match button and the
  moments, **Make a highlight** (anyone on the iPhone app) and **Edit footage** (gaffers). Each opens an action sheet
  (`hlSheet`, `HLM {i, kind}`, drawn into `#hlSheet` at body level so it sits over the tab bar; `hlSheetShut`, closed by
  `go()`). Make a highlight: Highlight reel (`data-greel`, the reel maker for the game's clips, `rbOpen(null, gi)`) or
  Beat highlight (Experimental) (`data-beat`). **A player's card in By player has the same two buttons** (Ethan, October 2026; `hlPSheet`, `HLM.pid`, kinds `pmake`/`pedit`, and `pcut`/`premove`/`pstats`, which pick the game first when the player has clips in more than one). Edit footage: Delete all these highlights (red, first, two taps), Cut again
  from a video, Remove goals (`HLM.kind 'remove'`, `hlRemoveClip`: two taps on one clip deletes its row and files, clears
  the game's one video and joins it again from the rest under a new name, `MKVER`) and Change stats (Fix a goal). With no
  footage: Cut from video (gaffers, iPhone) and **Stats** (the game's moments and each player's minutes, goals and assists,
  with Change stats for gaffers). Tests: `reels`, `cuttiming`, `beat`, `hltag`.
- **Share one highlight** (Ethan, November 2026: "a way to share a specific highlight of a game easily and quickly"):
  under every clip list (`clipPlayer`: Highlights, By player, Just me, feed game cards, profiles' pins, a team's page) and
  every game's reel (`reelPlayer`, the moment skipped to) is **Share this clip**, and the whole-match player has **Share
  this moment** (the one playing). One tap: the plugin's `saveVideo` downloads that clip as it is (score box, bar and mark
  already on it; the commentary copy while Commentary is on), then the share sheet; a second tap reuses it. Nothing is made
  or uploaded. One document capture-phase listener (`[data-clipshare]`, `clipShare`, `CS`, `clipPicked`) handles every
  screen. Off the iPhone app it's **Save this clip** and opens the clip. Test: `shareclip.test.mjs`.
- **Vertical for Reels and TikTok** (Ethan, November 2026: "a way to one exporting highlights in vertical phone mode all on
  device"): beside every Share or save on the iPhone app (the clip lists' and a game's reel's Share this clip, the
  whole-match player's Save or share and Share this moment, the reel maker's Shape) is **Landscape / Vertical** (`shapeBox`,
  `.shapeseg`, `data-shape`, `SHAPE` in `apt-shape`), and with Vertical **Follow the play** or keep the frame on the left,
  middle or right (`.aimsel`, `data-aim`, `AIM` in `apt-aim`). Vertical hands the finished video to the plugin's
  `verticalVideo({url | path, spans, outro, outroAt, aim, file, job})` (`vertMake`, cached in `TALL`; progress through `VT`,
  `vtWord`): `VerticalVideo.swift` looks a few times a second (`VerticalLook.samples`: Apple's own people detector (Vision, built into
  iOS) finds the players (it no longer spots the ball, so `balls` is empty), `Spotter`; and the change since the last look, in 32 strips),
  `FollowPath.swift` (plain Foundation, `tests/follow/main.swift`) picks where the tall window sits (most play inside it,
  movement and the ball counting for more around each moment, a stray look ignored, smoothed both ways, never faster than
  0.45 widths a second, jumping at each clip's start), every frame is cut to it at full height (1080×1920, 720×1280 from
  960×540 clips) with the strips where the wide graphics were softly blurred (`bandMask`), then `export` draws the score box,
  the bar and Gaffer's mark again for a tall screen (clear of the apps' own top and bottom: `tall` in `export`; a
  `Segment` can carry its own `look`) and the end card tall over the wide one (`outroAt`). Each clip's graphics come from
  its game (`vSpans`, `vClipLook` → `clipLook`); a clip from a game this phone hasn't got just gets the blur. Sound and
  commentary are kept. Nothing is uploaded. The reel maker makes the reel as before and the vertical copy when it's shared
  (`rbShareNow`, `RB.made`). A player's reel kept on their card has **Share this reel** with the same choice (`playerReelPlayer`; `preelShape` matches its marks to the player's clips by title for their graphics and its end card, kept in `PRSH` by address for `clipShare`). Test: `vertical.test.mjs`.
- **No signal or a weak one** (Ethan, November 2026: "when no signal it shows the highlights as no footage"): the phone's
  saved clips only count as up to date once the team has been read this time (`NET`, `netStart`/`netGot`/`netFail`,
  `netNow()`: '' / `wait` / `weak` / `none`; no answer in 8 s is weak). Until then, or when a read fails, Highlights shows
  `#hlNet` ("No signal…" / "Weak signal…") over the saved clips, and a game or player with no clips says the signal is why
  (`NET_GAME`, `NET_PLAYER`, `NET_SHORT`) instead of "No footage for this game yet". A video that won't load then gets a
  `.vnet` line, and they're loaded again once the read gets through. Just me says the same, and after a failed `my_clips`
  waits 15 s before asking again (drawing the error used to ask again at once, for ever). Test: `nosignal.test.mjs`
  (`window.__slow` in the mock is a call that never answers).
- **Delete these highlights** (Edit footage, two taps) deletes the game's `clips` rows and files (both copies) and its
  reel, to cut again from scratch.
- **Re-cut one goal** (Edit footage, on a game's card or a player's; Ethan, November 2026: "just recut one goal if needed,
  not the whole thing"): lists the clips (`recutList`, `data-recut`); picking one opens the cut screen for just it
  (`recutOpen`, `CUT.only {seq, at, label}`): the line-up shows only kick-off(s) and that moment, `recutPick` finds its clip
  in `cutPlan`, and `recutRun` cuts that one clip (no reel, no ad), uploads it as `<nn>-<stamp>.mp4` (`cutUp`, shared with
  the full cut), updates its row, removes the old files, and the game's one video is joined again (`MKVER`, `mhMake`).
  Commentary is on if the old clip had it. Test: `recut.test.mjs`.
- **Reels for everyone** (iPhone app, anyone in the team): Make a highlight → Highlight reel on a game card and "Make a
  reel" on each player's card (Highlights → By player: untick clips, preview, Goals only; gaffers and claimed players can
  add an AI voice; a game cut with commentary offers its own, `#rbSaid`). Both are joined on that phone by
  `ReelCutter.joinReel({items:[{url,voice,voiceAt}], job, …})` from the clips' public links, then the share sheet, so
  nothing extra is stored. **Cancel** while it's made (not while an ad is up; Ethan asked): `rbCancel`/`beCancel` call
  the plugin's `cancel({job})` (`rb-<time>`, `be-<time>`), which stops it at its next clip or mid-export (`stopNow`,
  checked in `run`), and say "Stopped. Nothing was made." Code: `rbOpen`/`renderRB`/`rbMake`, `clipRole`,
  `gameClipRole`. Test: `reels.test.mjs`.
- **Your own commentary** (Ethan, October 2026: "a way to commentate over your own highlights"): the reel maker's
  Commentary is a segmented choice, None / AI voice / Your voice (`#rbCmNone`, `#rbVoice`, `#rbOwn`, `RB.own`; AI voice
  only where `canVoice()` and not Just me; Your voice wherever the `VoiceOver` plugin is). With Your voice, once `joinReel`
  has made the reel (after the ad, if one is playing) it opens `#micPop` (`micOpen(path, file)` resolves with the new
  video or null): Record asks for the microphone there and then (`prepare`), counts in 3, 2, 1 with taps, starts the
  recorder (`start` → `at`) and plays the reel muted from the start, so the speaker isn't recorded; `MIC.lead` is where the
  reel's start is in the recording. Stop, or the reel ending, keeps the take (`stop` → `{path, dur, spans}`); Play it back
  plays the voice (`#micAud`) with the muted picture; Record again as often as wanted; Cancel needs a second tap once there's
  a take. Use this take calls `mix` (`VoiceOverPlugin.swift`): the voice from `lead` laid over the reel, the game's sound
  down to a quarter while there's talking (`VoiceSpans.swift`, from the recorder's level every 50 ms; nothing heard: it dips
  under the whole take), at the reel's own size. That copy is the one shared and kept on a player's card. Refused
  microphone: Open Settings (`settings`). Put away mid-take: what was recorded is kept. Tests: `commentary.test.mjs`,
  `bigtext.test.mjs`, `tests/voice/main.swift`.
- **A player's reel on their card** (`0026_player_reels.sql`, Ethan asked): when the player themselves or a gaffer makes
  a player's reel (`canKeepReel`), it is also uploaded (`keepPlayerReel`: `<team>/players/<pid>/reel-<time>.mp4`, which
  `clip-store` lets that player write) and kept with `save_player_reel` (one per player, a new one replaces it and the
  old file goes; `p_path` null takes it off). `joinReel` returns `marks`, saved as `[{t, label}]`. By player then plays it
  (`playerReelPlayer`, the same `.reelp`/`data-seek` as a game's reel), with the clips one by one folded away underneath.
  Anyone else can still make and share one; it just isn't put on the card. `get_team` returns `reels`.
- **Beat edits** (Ethan: "a full Instagram edit to a specific song ... it needs to sync to the beat, have effects"; he
  chose royalty-free music in the video over chart songs added in Instagram): "Make a beat edit" on a game's card and on
  each player's card (iPhone app, anyone; `beOpen`/`renderBE`/`beMake`, `#beatPop`). Pick one of three tracks (▶ to hear
  it; kept per phone in `apt-beat`). `beatPlan(moments, track)` (pure; `window.gafferBeatPlan` for tests) lays it out on
  the track's beat grid: black-and-white two-beat glimpses in the build, the best moment's run-up slowing into the drop
  so the ball goes in on it, then one moment every couple of bars (goals first, goals against left out, a replay when
  there are too few), each landing on a bar with a flash, punch-in, shake and slow motion, the picture bouncing on every
  other beat; the end card over the last bars. The plugin's `beatEdit` fetches the clean clips, puts each stretch exactly
  where the plan says (`scaleTimeRange`), lays the track under it, draws every frame tall (720×1280: the clip across the
  width, zoomed, over a blurred copy) through Core Image (`beatDraw`, per frame from `BeatPlan.frame(at:)` in
  `BeatEdit.swift`), then a second pass puts the end card over the last bars (`export(..., outroOver:)`). Nothing is
  uploaded; it goes to the share sheet. The music is synthesised by `scripts/make-music.py` (numpy/scipy, then ffmpeg),
  so it's Gaffer's own and is never muted on Instagram; licensed tracks can be added later as more `BEATS` entries
  (bpm, bars, drop, end) with their `.m4a` in `music/`.
  **All of them** (Ethan: "why does the beat edit only support 4 clips"): a track's drop only has room for a moment every
  couple of bars (3 or 4), so with more moments the drop is played again (`beatFit`: as many times as they need, the edit
  kept to `BEAT_MAX` 90 s; the plan's `loop {from, to, times}`, and `beatPass` repeats those bars of the music). "All of
  them" (default) or "Just the best" (`BE.every`, `apt-beat-all`, `.bechoose`), shown when there are more moments than room.
  **When the ball goes in** (`0038_goal_moments.sql`; Ethan: "pretty much all of the goals are out of sync", then "an on device
  way of looking at the clips, deciding when the ball goes in"): the logged moment is often seconds out, so the sheet lists
  the moments it lands on the beat (`beStars`, `#beLuList`); tapping one shows its clean clip (`renderLU`, `#beVid`, ±1/0.2 s
  nudges) and "The ball goes in here" saves it (`luSet`): kept per phone (`apt-hits:<code>`) and for the team
  (`set_clip_hit`, gaffers and claimed players; `clip_hits(code)` reads them), by game and moment as seconds from the moment
  (`off`), so a re-cut keeps it. Unlined clips use `clipRel` (PRE in; a longer clip holding two moments was wrongly put
  6 s from its end). `beatPlan`'s run-ups keep their end on the moment and stars their start (`endsAt`/`startsAt`), even at
  a clip's edge. Not automatic yet (spotting the ball in the picture isn't reliable; the cheer in the sound could give a
  first guess). Tests: `beat.test.mjs` (the plan for every track and 1–9
  moments, the sheet, the plugin call, the music's lengths against `BEATS` and the script), `tests/beat/main.swift`.
- The old screens (the computer ffmpeg script, the season reels, watch-timecode import) are gone. A result's Highlights
  button opens Highlights with that game picked out (`hlShow`).

### Profiles and following (`0023_profiles_and_following.sql`; free for everyone)
- **Usernames:** every account has one (`profiles.username`, 3–20 letters, numbers or _, unique whatever the capitals).
  New accounts pick one on the sign-up form (`#aUser`, `#jUser`; checked first with `username_status`, which anon can
  call; kept as `A.wantName` and in the sign-up metadata, then claimed by `profileCheck` on first sign-in). Accounts from
  before get the pop-up (`#unamePop`, `unameOpen`) each time the app opens until they pick one ("Not now" puts it off).
- **Kept-back names** are in `reserved_usernames`: `edp`, `ethan`, `ethandp`, `e_d_p_1` belong to Ethan's account
  (the `user_id` is set in the live database only, never in a file); `gaffer`, `admin`, `support`, `official` nobody can have.
- **Profiles** (the Profile tab for your own, `openMe`; a name anywhere for someone else's; `v-profile`, `renderProfile`,
  RPCs `get_profile` and `user_posts`), laid out like Instagram's: a big letter avatar (`avatar`) with posts, followers
  and following, the name, their teams, a stats line (games, wins, goals, assists), Edit profile (yours) or Follow
  (theirs), then tabs: Posts (a 3-wide grid, `.pgrid`; a tile opens the post, `#postView`), Pinned (up to 3 clips they
  choose from all their teams, `my_clips`, `set_pins`, kept by game and moment like `clip_hides`) and Results (the last
  10). **Never upcoming games.** Public: anyone signed in sees it all. Private (`profiles.private`): only the name and
  counts until they accept you.
- **Following** (`follows`, `pending`/`accepted`): `follow` is straight away for public, a request for private;
  `answer_follow` accepts, declines or removes a follower; going public accepts everyone waiting. A gold badge on the heart at
  the top of Home (`#fdReq`, `.pplBadge`) shows requests waiting. No push for requests yet.
- **Find people** (`v-people`, `renderPeople`, the search icon on Home `#fdFind`): requests, search (`find_people`, by
  username or name, 2+ letters), following/followers lists, blocked list. Back goes to Home.
- **Game cards in the feed** (`my_feed`): games from the last 60 days played by people you follow, one card a game with
  their goals, assists and clips, mixed into Home with the posts. Teams you're in are left out on the server, and teams this phone follows are left out in the app
  (`A.teams` codes), because you've seen those. "New" marks games since you last looked (`apt-feed-seen`).
- **Block and report** (Apple needs both for anything between strangers): `block_user` hides you from each other
  everywhere and ends following both ways; `my_blocks` lists them to unblock. `report_user` stores one report per person
  with a reason in `profile_reports`, for Ethan to read in the dashboard.
- The team's own Highlights stay per team (Ethan: "when you're selected on a team only show that team's clips").
- **Finding teams** (`0024_finding_teams.sql`): the People search also finds teams (`search_teams`), and a team on a
  profile is a link while it's listed. Either opens `v-teamview` (`renderTeamView`, RPC `view_team(id)`): record, last
  20 results with scorers, the squad with totals (tap a player with a profile), the latest 12 clips. **Never the team's
  code** (Ethan: to join you still need it from the gaffer), nor upcoming games, chat, the live game or guests' names.
  `teams.listed` (default true) is the gaffer's switch in Options, "Let people find this team" (`#oFind`, `S.listed`,
  written with the team row); an unlisted team only opens for its own squad and gaffers.
- Tests: `people.test.mjs`, `posts.test.mjs`, `social.test.mjs` and `db.test.mjs`. The mock has all of it (`tests/mock-supabase.js`, `PEOPLE`).
- Applying it live: the Supabase MCP `apply_migration` times out (asking for a confirmation nobody sees) on anything
  containing `delete`, so `unfollow`, `answer_follow` and `block_user` went in through the SQL editor.

### The bottom bar, Home and posts (`0027_posts.sql`; like Instagram, Ethan asked)
- **The bar** (`#tabs`, `renderTabs`): Home (`feed`), Team (`home`, the team page, or the welcome screen with no team
  open), Highlights, Games, Profile. Games only shows with a team open. **Chat is a tile on the Team page** (`#mChat`, unread
  count on `#mChatBadge`; the chat screen's back, `#chatBack`, goes to Team), Ethan for 1.1. Android's bar keeps Chat.
- **The Highlights tab** (`v-highlights`, Ethan for 1.1; `HLS`, `hlScopeNow`, `renderMyHl`, `0042_my_highlights.sql`): **My teams**
  (`#hlScope`) is the open team's highlights as before, with the teams on the phone as chips to switch (`#hlTeams`,
  `openTeam(code, 'highlights')`), your friendlies team last as **Friendly games** (Ethan, October 2026), which starts with a
  list of each friendly game (`#frJump`, `data-hljump`, both sides' names) linking down to its card; **Just me** is every clip you're in from
  every team (`my_clips`, grouped by game, newest first) with **Include friendlies** (`#hlFr`, `apt-hl-fr`) off to start
  (`clips_of` returns `personal` and `friendly`). **Make a highlight reel of me** (`#hlMeMake`, `data-mereel`, iPhone app) opens the reel maker in `RB.me` mode (`rbMeList`): the clips shown, from every team, oldest first, no Goals only or AI voice (both belong to one team), not kept on any card. The tab remembers the last choice (`apt-hl-scope`); anything else that
  opens Highlights (the Team tile, a result, a notification) shows that team's (`HLS.here`). Works with no team open.
  Not on Android (its Highlights stays the team's). Test: `hltab.test.mjs`. Tactics board (`#mBoard`) and Team settings
  (`#mOptions`) are on the Team page now; Settings also opens from the gear on your own profile (`#prGear`), and its back
  button (`#optBack`) goes back to wherever it came from (`optFrom`). Without a team open, the gear opens Account.
- **Home** (`v-feed`, `fdLoad`, `renderFeed`): the brand and three icons at the top: + (new post, `#fdNew`), the heart
  (follow requests, `#fdReq`) and search (Find people, `#fdFind`). Underneath, posts from people you follow and your own
  (`get_feed`, 20 at a time, newest first, blocked people left out) mixed with the game cards above.
- **Following and All** (`0045_feed_all.sql`, Ethan, October 2026; `#fdTabs` in `#fdTabsBox`, `fdTab`, kept in `apt-feed-tab`):
  Following is the feed above. All is `public_feed(p_offset)`: posts from every public profile, most liked first, 40 at a
  time ("Show more"), and anon can read it. Posts this phone hasn't had on screen (`FDIO`, `apt-feed-all-seen`, last 500) come
  first, then "You're all caught up" (`#fdCaught`) and the seen ones, each most liked first; the split is made once a load.
  Signed out, All has a welcome card and likes, comments and ⋯ ask to sign in (the Account page's back returns Home). The
  default tab is Following for a signed-in phone with a team, else All. A new phone (first swipe-through, no team) opens on
  Home (`A.feedFirst`) until it's in a team. Test: `feedall.test.mjs`; `db.test.mjs`.
- **Posting** (`#postPop`, `postOpen`, `renderNP`): pick one of your own clips (Your clips: clips you're tagged in, from
  `my_clips`) or one of your player reels (Your reels, `my_reels`), add a caption (300 characters), Share
  (`create_post(p_kind, p_team, p_game, p_at, p_caption)`; `kind` clip or reel). The server checks it's yours
  (`not_yours`), you have a username (`no_profile`) and you haven't posted 30 in the last day (`too_many`). A post points at
  the clip or reel; nothing is copied (`private.post_json` builds the video link). A posted player reel isn't deleted
  when a new one replaces it (`save_player_reel` leaves the file).
- **Your own short clips** (`0049_own_clips.sql`; Ethan, October 2026: "upload custom short clips, max 30 seconds, and post
  them to your profile / feed"): the new post's third choice, **Upload** (`#npKind [data-k="own"]`, `renderOwn`, `NP.own`).
  On the iPhone app the video comes from Photos (`pickVideo({slot: 9})`, its own slot so a cut's videos are left alone); a
  longer one gets a slider for which 30 seconds (`#npStart`, the preview loops that stretch) and `trimVideo` makes it
  (`OWN_MAX`). On the website it must already be 30 seconds or less (`#npFile`, under 80 MB) and goes as it is. The file
  goes straight to R2 in the poster's own folder, `users/<account>/<name>.mp4` (`ownCall` → `clip-store` with `own: true`,
  upload/remove only, two files at most; never the old Supabase storage: if R2 is refused, nothing is posted and it says
  so), then `create_own_post(p_path, p_dur, p_caption)` makes a post of kind `own` with no team (`posts.team_id` may be
  null only for that kind; `posts.dur`). `post_json` labels it "Own clip". Everything else is as any post: Following,
  All, the profile grid, likes, comments, tags, report. Deleting the post (or the account, `deleteMe`) also removes the
  file. A presigned upload can't cap the size, so a big file sent outside the app isn't stopped; the post still needs a
  file in your own folder and 30 seconds or less said. Tests: `ownclips.test.mjs`, `owndb.test.mjs`, `r2.test.mjs`.
- **Share to social media** (Ethan, October 2026: "a post to social media share button after posting something in the main
  feed ... a video in portrait including a gaffer logo and download App Store thing"): on the iPhone app, straight after a
  post is shared, and from ⋯ on your own posts (`data-psoc`), `#socPop` (`SO`, `socialOpen`, `socMake`) offers Make the
  video: the plugin's `socialVideo({url, outro, file, job})` makes it 1080×1920 (the video across the width over a blurred
  copy, `tallDraw`, shared with the beat edit), Gaffer's mark top right from the first frame (no intro: ads that start
  slowly get skipped) and the end card (`socOutro`: "Posted on Gaffer", the post, @username · gaffermanager.app, the App
  Store badge), then the share sheet. Nothing is uploaded; Stop cancels it. Test: `socialshare.test.mjs`.
- **Videos in the feed play like Instagram** (`AUTO`, `autoScan`, `feedPick`): each shows its first frame (`#t=0.1` on
  the address), muted and looping with no controls; an IntersectionObserver plays the top one at least 60% on screen and
  pauses the rest, so scrolling hands over to the next; leaving Home or the app stops it. One tap on the video that's
  playing pauses it (▶ over it, `.held`) and it stays paused until tapped again or scrolled away (`AUTO.held`); a tap on
  another video plays that one and stops the first (`AUTO.chosen`), both kept by post id as the feed can be redrawn.
  Sound is only the "Sound off" pill (`data-snd`), for that video and the ones after. Liking redraws only the heart (`likeDraw`) so
  a playing video carries on. Test: `posts.test.mjs`.
- **Every video stops once it's off screen** (Ethan): any video that starts playing is watched by `OFFIO` (an
  IntersectionObserver) and paused when under 20% is on screen, which includes its screen being hidden; `go()` to a
  different screen also closes the full-screen highlights and an open post and pauses everything (`vidsStop`), and so
  does putting the app away. The feed's own autoplay videos are handled by `feedPick`. Test: `posts.test.mjs`.
- Watch out for function names: index.html is one scope, so a second `function x()` silently replaces the first (a new
  `autoPick` once replaced the bench picker's, and a new `mmss` was replaced by the clock's). Grep before naming.
- **Post cards** (`postCard`): name (opens their profile), the video, like (`like_post`, a `liked` flag rather than
  deleting a row), the caption, and ⋯: Delete for your own (two taps, `remove_post`, which sets `removed_at`) or Report
  with a reason (`report_post`, `post_reports`). Who can see a post follows who can see the profile (`can_see`).
- **Comments** (`0039_post_comments.sql`, Ethan for 1.1): the bubble in a post's bar (`data-pcm`, the count from `post_json`
  `comments`) opens them under the post (`CM`, `cmHtml`, `cmLoad`; `post_comments(p_id)`, oldest first), with a box
  (`data-cform`, `add_comment`, 300 characters, `rude(…, true)`, 200 a day). ⋯ on a comment (`data-cmore`): Delete for your
  own or any on your own post (two taps, `remove_comment`, sets `removed_at`), or Report (`report_comment`,
  `comment_reports`, `reported('comment')`) and Block (`block_user`). Blocked pairs never see each other's comments; you
  need to see the post to read or write them. Only the comments are redrawn (`cmDraw`), so a playing video carries on.
  Tests: `comments.test.mjs`, `commentsdb.test.mjs`, `stream.test.mjs` (kind `report`). No notification to the post's author yet.
- No photo avatars yet (letters on the team colour instead).
- **Teammates follow each other** (`0028_teammates_and_tags.sql`, Ethan asked): a trigger on `players` (insert, or
  `user_id` changing) and `team_members` (insert) runs `private.follow_teammates`, so whoever joins or claims their player
  follows everyone on the team and they follow them, accepted even for a private profile; the migration did it once for
  everyone already on a team. Unfollowing a teammate sticks (only a new join re-runs it). Blocked pairs are left alone.
- **Names open profiles** (Ethan: "pretty much anywhere that makes sense"): `team_people(code)` gives the squad's
  usernames (signed in only, never anyone blocked with you), loaded after each pull (`tpLoad`, `TP`, at most once a
  minute). `plink(pid, html)` turns a name into a `.plink` button (`data-plink`, looks like plain text), handled by one
  capture-phase listener that opens the profile with Back returning to where you were. Used on the Team page squad list,
  polls, Stats, Insights, Highlights by player, and chat senders. Not in the live game, pickers or the subs screens.
- **Tags** (`post_tags`): the composer's "Tag people" (`#npTagQ`, `renderTags`) suggests everyone you follow (teammates
  among them) and finds anyone else with `find_people`; up to 10. Share calls `create_post`, then `tag_post(id, usernames)`
  (author only; not yourself, not anyone blocked; unknown names skipped). Post cards show "With @…" (`.ptags`, each a
  `.plink`); `post_json` returns `tags` and `tagged_me`. Profiles have a Tagged tab (`user_tagged`). Someone tagged can
  take themselves off (⋯ → Remove me from this post, `untag_post`, sets `removed`). `create_post` was left as it was:
  changing its arguments needs a `drop function`, which the MCP won't run. Tests: `social.test.mjs`, `db.test.mjs`.
- Applying 0028 live: `drop trigger` also waits for the confirmation nobody sees, so it uses `create or replace trigger`.
- Applying it live: soft-delete and the `liked` flag keep `delete` out of the SQL, so it all went through the MCP (in
  three parts).

### Looking after what people share (Apple's 1.2) and asking before AI (5.1.2) (`0029_moderation.sql`, `terms.html`)
- Apple turns down apps with posts, chat or streams between people unless they have: terms everyone agrees to with zero
  tolerance for abuse, a filter, reporting, blocking, and the developer acting on reports quickly. Gaffer has all five.
- **Terms of use** (`terms.html`, bundled and on the website; linked from the Account page, Settings and the pages): a
  new account needs the box ticked (`#aTerms` on the Account page, `#jTerms` when joining a team, `termsBox`); the
  agreement goes in the sign-up metadata (`terms: TERMS_V`). An account from before gets `#termsPop` on sign-in
  (`termsCheck`, `termsMine`) until it agrees (`updateUser`, also remembered on the phone in `apt-terms`) or signs out.
  Raise `TERMS_V` to ask everyone again after a real change.
- **The word filter** (`rude(text, strict)`, lists in `RUDE`, ROT13'd so the source isn't a page of slurs; tests call
  `window.gafferRude`): hate, slurs, sexual words and threats are stopped everywhere, chat included; with `strict` the
  strongest swearing is also stopped (usernames, profile names, captions, team and short names, join-request names). The
  squad chat can still swear about the football. It matches through accents, l33t, spaced letters and stretching, and
  whole words or prefixes so real names pass (Scunthorpe, Cockney, Nazir, Greg Dyke, Hancock are tested). It runs in the
  app only; the server doesn't check it.
- **Reporting:** posts, profiles, chat messages and now live streams (Report this stream under the stream, two taps,
  `report_stream`, `stream_reports`). Every report calls `reported(what)` → `team-notify` kind `report`, which checks the
  caller really reported something in the last 10 minutes and pushes "Something was reported in Gaffer" to everyone in
  `moderators` (Ethan's account; the row was added in the live database by his kept-back username, never an id in a
  file). Reports are read in the dashboard tables (`post_reports`, `profile_reports`, `message_reports`,
  `stream_reports`); act within 24 hours (the terms promise it): remove the content and, if needed, the account.
- **Blocking:** from a profile (as before), and now from any chat message: Block hides their messages on this phone
  (the old Mute) and, if they have a profile, calls `block_user` (`chUser` asks `team_people` for the username if the
  phone doesn't know it; it's kept in `chatMutedU` because the server won't say who a blocked person is). Unblock undoes both.
- **AI commentary asks first** (`aiAsk`, `#aiPop`, `apt-ai` per phone): before any line goes to `reel-voice` (cutting
  with commentary, a reel with a voice), saying what is sent (first names, team names, score, minute),
  to Google, and that it isn't used for training. Not now: nothing is sent and it's made without commentary (`AI_NO`).
  Settings → AI commentary (`#optAI`) shows where it stands and allows or stops it. The privacy page covers Google.
- Tests: `safety.test.mjs`, `reels.test.mjs` (the ask), `live.test.mjs` (stream reports), `stream.test.mjs` (kind
  `report`), `db.test.mjs` (`report_stream`), `people.test.mjs` (an older account agreeing).

### The Android app (players only; Ethan: "ignore anything gaffer related, just have it have the chat feature, respond to polls, watch highlights")
- The same `index.html` in Capacitor's Android shell (`android/`). `DROID` (`Capacitor.getPlatform() === 'android'`, set
  near the top of the script) puts `droid` on `<html>`; the CSS hides everything else with `html.droid …` and `go()` only
  allows `DROID_VIEWS` (welcome, join, account, home, games, chat, highlights), so a link or a saved screen can't reach
  the rest.
- **It never runs the team:** `setRole` always makes it a `viewer`, and `pull`/`openTeam` treat a gaffer's own account as
  a follower (`!DROID && d.is_organiser`), so an Android phone never writes the team, its games or polls, even signed in
  as a gaffer. Followers can't log goals from it either, and there's no game screen, kick-off pop-up or live stream.
- **The bar** is Team, Highlights (`.droidtab`, only shown on Android), Games, Chat and Account (the Profile tab opens the
  Account page there: sign out, delete my account). No feed, profiles, usernames pop-up (`plink` gives plain names) or
  intro swipe-through.
- **Plugins:** Haptics, PushNotifications and the app's own `GafferAndroid` (`DROID_PLUGINS` in `plugin()`, and
  `capacitor.config.json` `android.includePlugins`), so the iPhone-only parts (watch, cutting, filming, calendar sheet)
  fall back to what the website does. Add to calendar opens
  Google Calendar with the game filled in (Android's web view can't save an `.ics`).
- **The back button:** `MainActivity` asks `window.gafferBack()` first (closes the whole-match player or a pop-up, else the
  screen's Back, else the team page); false puts the app away.
- The app is served from `https://localhost`, so confirmation and reset emails use `CFG.siteUrl` (`NATIVE_SITE`), pages
  open on the website (`siteHref`), and the service worker isn't registered in the apps.
- **Notifications** (`0030_android_push.sql`): through Google's Firebase Cloud Messaging. A build only has them if it was
  made with the team's Firebase file (`android.yml` writes the `GOOGLE_SERVICES_JSON` secret to
  `android/app/google-services.json`, git-ignored). The app asks `GafferAndroid.pushReady()` (true when the build has the
  `google_app_id` resource) before using `PushNotifications`, because asking Firebase for an address without it crashes
  the app; without it there's no Notifications section and no pop-up. When ready it makes two channels (`game` with
  `res/raw/whistle.wav`, `chat` with the phone's usual sound), then the usual `pushSetup`; `register_push(p_token,
  p_platform: 'android')` marks the phone (the iPhone still calls the one-argument version, which means `ios`). Settings
  isn't on Android, so `#ntfSec` is moved onto the Account page (`renderNotes`, worded for a phone). `team-notify` sends
  Android phones only the players' kinds (`DROID_KINDS`: kickoff, goal, poll, nudge, highlights, chat), signed in to Google
  as `GOOGLE_SERVICE_ACCOUNT` (or `FCM_SERVICE_ACCOUNT`) with the `firebase.messaging` scope, to that account's
  `project_id`; addresses Google says are gone are deleted like Apple's. The status-bar icon is
  `res/drawable/ic_stat_gaffer.xml`. Tests: `android.test.mjs` (`firebase: true` in `tests/lib.mjs`), `stream.test.mjs`
  (the real function against a stand-in Google), `db.test.mjs`.
- **Setting up Firebase (Ethan's, once):** Firebase console, Add project, pick the existing Google Cloud project the voice
  uses; add an Android app `com.randomedp.aipoweredtactics`; download `google-services.json` and paste it whole into the
  GitHub secret `GOOGLE_SERVICES_JSON`; in Google Cloud, IAM, give the voice's service account the role "Firebase Cloud
  Messaging API Admin". The next Android build then has notifications.
- **Not yet:** Google Play (see section 11).
- Version: `package.json` `version`; build number: the Android workflow's run number.
- Test: `android.test.mjs` (a gaffer on the iPhone and a player on Android through a week: join, poll, chat, highlights,
  the back button; a gaffer's account on Android writes nothing; no iPhone plugin is asked for). `tests/lib.mjs`
  `android: true` stands in for Capacitor's Android bridge.

### Playing another team on Gaffer (`0031_linked_games.sql`; Ethan asked)
- New game → the opponent's name also searches Gaffer's teams (`oppFind`, `search_teams`, `#oppFind`); picking one sets
  `D.link` (`#oppLink` says so; changing the name unlinks). Setting the game up puts `m.linkTo` on the match and
  `linkSend` calls `link_game` (`game_links`, status `proposed`), sets `m.link`/`m.linkTeam` and calls `team-notify` kind
  `link` (the other team's gaffers; again on accepting, to the asking team's). No signal: it's sent on the next pull.
- **Nothing is shared until the team asked accepts** (`#linkCard` on their Home, `link_answer` accept/decline; either
  side can `cancel`, "Unlink" on the game screen; scrapping a game takes back an unanswered request, `linkDrop`).
  Accepting attaches a game against them already going, puts their finished game straight into the results, or opens
  New game already linked (`D.linked`). Picking a team that has an accepted, unused link uses it.
- `team_links(code)` (anyone with the code, like `get_team`; requests to the team only for its gaffers) gives each
  accepted link's other side (`private.link_side`): its own goals (scorers' names), goals it logged against itself, its
  squad's names, and its clips once finished. From its live game while on (`state.link`), else its game with `games.link`.
  Goals a side only took from the other (`lk` / `game_events.from_link`) are never sent back.
- **One score** (`linkView`, inside `tally`, so the watch and followers agree): each side's own goals, plus the other side's
  that it didn't log itself, matched one to one by time within `LINK_WIN` (90 s). Both teams' phones work it out the same
  way. The game screen lists their goals with their scorer (`linkLine` says where the link stands and their squad).
  Updates: a broadcast `changed` on `link:<id>` after each save of the live game (`linkPing`), and every 20 s.
- **Full time** (`linkFinal`): the other side's extra goals go into the result as `lk` events (minute by our clock, who was
  on), `r.link` kept. `linkRefold` (gaffers, after each `team_links`) redoes them when theirs change (their game finishing
  later, a goal fixed); not while their side shows `phase: 'none'`. Fix a goal skips `lk` goals.
- Their clips show under the game in Highlights ("From <team>'s video", `linkClipsHtml`); our own clips, cutting, reels
  and their writes never touch theirs.
- Tests: `linked.test.mjs` (two gaffers, a follower and the watch), `linkdb.test.mjs`, `stream.test.mjs` (kind `link`).

### Goal of the Week, across every team (`0036_goal_of_the_week.sql`; Ethan asked)
- Weeks run Monday to Sunday, UK time (`private.gotw_week`). A gaffer, with their team open, puts up one of its goals a
  week (`gotw_nominate`; a clip from the last 14 days with a goal in it; picking another swaps it, `gotw_withdraw` takes it
  down; a goal that's been up in an earlier week, or was pulled by a moderator, can't go up again). Only nominated clips are
  ever shown outside their team, and never the team's code or squad.
- Anyone signed in watches them and votes (`gotw_vote`, one a week, changeable; never for a team they play for or run).
  Counts stay hidden until the week is over. Screen: `v-gotw` (`renderGotw`, `GW`, `gwLoad`), reached from the strip at
  the top of Home and of Highlights (`gwStrip`, both platforms; Android's players vote too), the Team page's own tile
  (`#mGotw`; never behind Experimental, Ethan before 1.1) and from the notification.
- `gotw_board` settles ended weeks first (`private.gotw_settle`: most votes, a tie to the earliest nominated, at least one
  vote) and returns this week's entries, your vote and the latest winner. The first phone to see a winner not yet
  announced calls `team-notify` kind `gotw` (once a week, checked on the server: the winning team's people, the other
  nominated teams' people and every voter; skipped as old news after 3 days).
- The winning team's gaffer makes the winner's reel on their iPhone (`gwMake`: the goal's clip, optional AI commentary,
  `joinReel` with an end card: kicker "Goal of the Week", the team's name and `outro.sponsor`), uploaded to
  `<team>/gotw/` and kept with `gotw_save_reel`. A sponsor ("presented by") for a week goes in `gotw_sponsors` in the
  dashboard; empty for now. `ReelGraphics.endCard` draws "PRESENTED BY …" under the kicker when it's set.
- Reports: `gotw_report` → `gotw_reports`, `reported('gotw')`. A moderator takes a goal down by setting `pulled = true`
  and `removed_at = now()` on its `gotw_noms` row.
- **The prize** (`0044_gotw_prize.sql`): a week's amount goes in `gotw_prizes` (week, pence) in the dashboard, like the sponsor; no row, nothing shown. `gotw_board` returns `prize`, copied onto the winner row when the week is decided (`gotw_winners.prize_pence`), and the strip, the week's header, the winner card and the reel's end card (`gwPrize`) say it.
- Tests: `gotwdb.test.mjs`, `gotw.test.mjs`, `stream.test.mjs` (kind `gotw`).

### Anyone in the squad starts a game; only the gaffers delete one (`0046_players_run_games.sql`; Ethan, 18 October 2026)
- A player who has claimed their place (signed in, `myPid`) can tap New game when no game is going (`canStart()`; not on
  Android, not in a friendlies team). Setting it up (`kick`, `houseKick`) calls `runBegin()`: the phone becomes the
  game's runner (`RUNNER`, role `'owner'`, body class `runner`; `TKEY + code + ':run'` remembers it across restarts and no
  signal) and the match gets `m.by` (their account). It runs the game exactly as a gaffer's phone does (the watch, subs,
  folding in followers' goals, full time), but `syncAll` sends only the live game and games with `runBy` (`games.run_by`),
  never the team, the squad, deleted games or anything else. Once the result is up (or the game is abandoned, or a gaffer
  ends or takes it over) it goes back to following (`runEnd`). `gafferHere()` is the check for everything else a gaffer
  does (settings, polls, Remove a result, cutting, linking); `role === 'owner'` stays the check for running the game.
- The database: players may write `live_matches` only while `state->>'by'` is them, read and clear `goal_queue` for it, and
  insert/update `games` (and rewrite `game_players`/`game_events`) where `run_by` is them. No delete policy on `games` for
  players. `team-notify` lets the runner send kickoff and goal.
- **Abandon game** (`#abandonBtn` under Finish game, and New game with a game going): `#abandonPop` warns that everything
  from the game is deleted, nothing goes to stats and no highlights can be made; Abandon and delete it (`abandonGame`)
  clears the live game. Gaffers, or the player running the game they started (`canAbandon()`). Not on the watch.
- **From a poll** (`0052_players_start_from_polls.sql`; Ethan, 8 November 2026: "make sure everyone can start a game not just
  the gaffer"): the Games screen's poll card has Start this game for anyone who `canStart()` (Edit poll, Answer for a player
  and Nudge stay the gaffers'). At full time the poll is closed through `poll_played(code, id)` and a challenge's score sent
  with `challenge_result`; both let the gaffers or the player whose live game (`by`) was started from that poll (`fx`,
  `private.runs_fixture`). Before, a player's game left its poll open.
- Not on Android (players' app, no game screen) and not for someone who hasn't picked their name in the squad (the locked
  New game says so).
- Tests: `runner.test.mjs` (a player runs a whole game, the gaffer deletes it, abandoning, starting from a poll), `rundb.test.mjs`, `stream.test.mjs`.

### Any number a side, at most 99 from a team (`0048_any_team_size.sql`; Ethan, 21 October 2026)
- The format card (new game, polls; `fmtCard`) has 5, 7 and 11-a-side to tap (`SIDE_QUICK`) and "Players a side" (`#gSide`,
  `#pSide`) for anything from 2 to 99 (`sideOk`, `TEAM_MAX`, `SIDE_MIN`); a challenge has the same (`#rvSide`, subs up to
  99 less the side). A new game still picks the side + 3 to start (`PICKP`, `sideLim().pick`), but up to 99 can be put in
  (`MAXP`). A poll's outfield slider starts at the side + 2 and its + (`#pMore`) goes on to 98. Results keep any side but
  5 (`sideKept`; none for games among the squad). A poll with more than 11 starting (`PITCH_DOTS`) lists them instead of
  the pitch drawing (tap one to bench them, `data-bench`). Games among the squad and friendlies take up to 99 a side
  (`friendly_people` up to 198 people); creating a team takes up to 200 names. The watch's message is kept under
  `WATCH_BYTES` (48,000 characters) by dropping the furthest-off changes (its limit is about 64 KB). The tactics board
  stays 5 or 7-a-side. Tests: `teamsize.test.mjs`, `teamsizedb.test.mjs`.

### A full poll's waitlist (`0051_poll_waitlist.sql`; Ethan, 29 October 2026: "if the squad is full you should be able to join the waitlist")
- Once a poll's outfield spots are all taken, a player who hasn't said they're in gets **Join the waitlist** (`data-vote="wait"`)
  instead of a greyed-out I'm in; the answer is `fixture_votes.choice = 'wait'` and `vote_fixture` says `waiting`. The poll
  shows "full, N on the waitlist" (`fxLeft`), "Waitlist: 1. …" in order (`fxSides` `.wait`, by `voted_at`) and the player
  their place (`waitText`). The gaffer's Answer for a player has Wait while it's full.
- **Moving up is the database's job:** triggers on `fixture_votes` (an `in` changing to anything else) and `fixtures`
  (`max_outfield` raised, or opened again) run `private.fixture_fill`, which turns the first waiting into `in` (to the end of
  who's in, so the starters don't change) and sets `moved_at`. Someone new asking for a spot that's free while others wait
  joins the end of the waitlist. `in` on a full poll is still `full` (older apps), `wait` with a spot free is `in`.
- After any answer (or a gaffer's poll edit) the app calls `team-notify` kind `movedup` (`movedUp`), from any team member;
  the server tells whoever moved up in the last 10 minutes and isn't `told_at` yet, "You're in: …", sent as kind `poll`.
- **A player taken out of the squad** (`0055_poll_removed_players.sql`; Ethan, 13 December 2026: "it says full when not, I deleted a
  player who had responded"): their answer stays in `fixture_votes` (pids are never reused), but only answers from players still in
  the squad count (`private.fixture_vote_live`) for full, the keeper and the waitlist, as the app's `fxSides` already did; removing
  a player fills their spot from the waitlist (trigger `players_gone_fill`).
- **One game lined up on a wide screen** (an iPad on its side): its card takes the whole width, answers on the left and the line-up
  on the right (`.fxc:only-of-type`).
- Tests: `waitlist.test.mjs` (a gaffer on the iPhone, a player on Android), `waitlistdb.test.mjs`, `pollremoved.test.mjs`,
  `pollremovedphone.test.mjs` (the iPad), `stream.test.mjs` (kind `movedup`).

### Games among the squad, with guests (`0020_games_among_the_squad.sql`)
- New game → "Among ourselves" (`#gKind`, `D.kind = 'house'`, `renderHouse`): two named sides (Bibs and Shirts to start),
  any size, at least 2 a side, no fixed keeper and no subs plan. Squad players are set to a side or Out; guests are added
  by name to either side (ids from 1001 up, `guestId`; names through `guestName`, which `nm` falls back to).
- The game is an ordinary match with `m.house = {a, b, side: {id: 'a'|'b'}, guests: [{id, name}]}`: "us" is side a and
  `opp` is side b's name, one segment per half, everyone on (`sideOf`, `usOf`, `vs`, `scoreLine`). A goal for either side
  only offers that side's players (`pickOrder(m, assist, side)`), scorers are kept for both sides (an `against` event with a
  `pid`), and followers can log for either side. It's `friendly: true` and never counts in the team's record. The watch
  gets the sides' names and side a's players.
- Finishing it keeps `house` with the result (`games.house` jsonb, returned by `get_team`), gives squad players goals for
  and against by side, and, if there were guests, opens the game's highlights with **Send the guests a link**
  (`shareGuests`, native `shareText`): `<siteUrl>?team=<follow code>&game=<id>`. Opening that link follows the team and
  shows the game's highlights with a welcome (`guestCard`): get the app (`config.js` `appStore`, empty until the App Store
  page is live), make an account, join or start a team. The link uses the 6-character follow code, never the organiser code.
- Test: `house.test.mjs`. Guests' names are covered on the privacy page.
- **Players a side, with subs** (Ethan, 28 October 2026: "it auto maxes out the team size, it doesn't allow subs"): the
  house setup and the friendly screen have "Players a side" (blank: everyone on all game, as before) and "Subs every
  (min)" (`sideFields`, `h.per`/`h.sub`, `FR.d.per`/`.sub`). With a number, `sideSegs`/`sideSched` give each side its own
  bench, taking turns round the side (the last added sit first), and the game runs on the usual changes and Subs done
  (`m.sub`, `m.pitch` = those on at once). Nobody changes sides: the quick swap, an injury (`subCands`, `applyOut`) and the
  rota keep to one side; Edit upcoming subs and the tap-to-change on Right now stay off in these games. Goals for/against
  count only for who was on. Test: `sidesubs.test.mjs`.

### Scorers for both sides in a friendly (`0050_friendly_scorers.sql`; Ethan, 21 October 2026)
- "When playing a friendly game you should be able to select who scored for both teams." In a game among the squad and a
  friendly outside any team, a goal for side B already offered side B's players on the phone; now the **watch** does too
  (`oppPlayers` in the watch state, `MatchState.asksOppScorer`/`scorers(us:)`, Step `.oppScorer`/`.oppAssist`), and the
  phone takes the scorer of a side-B goal from it (checked against the side).
- **A side with nobody from Gaffer on it** (`canType`): a friendly against another team (the Friendly switch, not linked),
  or a friendly whose opponents are only a name. Goal against asks "Who scored for <them>?" with a box for a name
  (`typeBox`, `#pkName`, `.pktype`), then who set it up the same way. Each name is a guest of the game (`typedAdd`, ids
  from `guestId`, which now also stays above the squad's pids): on `m.house.guests` with `house.side[id] = 'b'` in a game
  among the squad, else on `m.guests`, kept with the result as `games.guests` (0050, returned by `get_team`). The same
  name typed again is the same guest (`typedIds`). They show everywhere `nm()` does (`guestName` also reads `.guests`),
  never in anyone's stats. A teammate's phone sends a typed name as `pn`/`an` (`queue_goal` keeps them, 30 letters) and
  the gaffer's phone adds it. League games still log Goal against straight away. Test: `friendlyscorers.test.mjs`,
  `db.test.mjs`, `tests/watch/main.swift` (28).

### Friendly games, outside any team (`0040_friendly_games.sql`; Ethan asked for 1.1, replacing "Just me")
- Started from **Play a friendly** on Home (`#fdFriendly`), the welcome screen (`#wFriendly`) or the link under New game's
  kinds (`#frFromSetup`); never on Android. Screen `v-friendly` (`renderFriendly`, `FR`, draft kept per phone in
  `apt-friendly`): two named sides, then players from one of your teams (`#frTeam`: its squad, `team_people` says who's on
  Gaffer), anyone on Gaffer (`find_people`), guests by name, and "Played with before". You're always in. Side B may be
  empty (the opponents are just a name: their goals log straight away).
- Each account has one hidden **friendlies team** (`teams.personal`, never listed, made by `friendly_people` the first
  time; `A.friendly`, and `fr: true` on its `A.teams` entry). `friendly_people` adds everyone as its players: someone on
  Gaffer is linked to their account at once (same player every time), a guest is a name (reused by name until claimed).
  The game is a game among the squad there (`m.house.fr = true`, `quietGame`: no kick-off or goal notifications), so the
  watch, highlights, cutting and reels all work as usual. It counts in each player's own profile stats (`game_players`),
  never in a real team's record. Friendlies teams are left out of Your teams, profiles' team lists and following
  (`private.on_teammate` skips them); their Team page (`html.frteam`) hides the tactics board, settings, chat and games.
- **Personal links** after the game (`frLinksHtml`, `frSend`: "Send everyone their link" on the game's highlights):
  `friendly_invite(code, pid)` gives a token; the link is the guest link plus `&me=<token>`. Opening it keeps the token
  (`A.frClaim`) and shows the highlights; once signed in, `friendly_claim(token)` links that player to the account (statuses
  ok, taken, already, missing). In the app a link can also be pasted on the friendly screen.
- The old "Just me" setup is gone; `m.solo` is still understood for a game already going, and the watch's solo handling
  stays (`tests/watch/main.swift` 25).
- **The App Clip** (`ios/App/Clip`, `0041_friendly_preview.sql`; Ethan: guests see "just their highlights" in an App Clip and
  download the full app for more): opened from a personal link on an iPhone, no sign-in. It calls `friendly_preview(token)`
  (anon allowed; the token is the link) for that one player's games, scored from their side, and the clips they're in
  (`clip_hides` respected; never the team's codes or anyone else), plays them (`VideoPlayer`), and "Get Gaffer" shows the
  full app's App Store card (`appStoreOverlay`). It keeps the link in the shared app group; the full app takes it on start
  and each time it comes back (`clipTake`, `ClipHandoff`), opens that game's highlights (`guestOpen`, also used for the
  website's link) and claims the player once signed in (`frClaimPending`). An App Clip link that opens the installed app is
  kept the same way by `SceneDelegate`.
  **Links:** what's sent is still the website link. Once the App Clip is live, `config.js` `appClip` (the Default App Clip
  Link from App Store Connect) makes the website offer it on an iPhone (`clipLink`, `#guestClip`). For one link that opens
  the App Clip on iPhones and the website elsewhere, the website has to be on a domain with an
  `apple-app-site-association` file naming the App Clip, and the App Clip needs `appclips:<domain>` in its entitlements.
  Done for gaffermanager.app (16 October 2026, for 1.1): `.well-known/apple-app-site-association` names the App Clip
  (`appclips`) and hands only personal links (`?me=`) to the full app (`applinks`); the App Clip has `appclips:gaffermanager.app`
  and the full app `appclips:` and `applinks:gaffermanager.app`. Still Ethan's: an Advanced App Clip Experience for
  `https://gaffermanager.app/` in App Store Connect. App Store Connect needs the App Clip card (a 3000×2000 picture, subtitle, "View").
  Signing: CI's automatic signing registers the App Clip's bundle id, but it can't create an app group (build 246 failed on `com.apple.security.application-groups`). Ethan registered `group.Com.randomedp.aipoweredtactics` on Apple's developer site (16 October 2026), but build 266 still failed on it: the group also has to be ticked under App Groups, Configure, on both bundle ids, which Ethan did on 17 October 2026. Build 274 still failed: the group was registered as `group.Com.randomedp.aipoweredtactics` (capital C) and group names are case-sensitive, so everything now uses that spelling (build 268 went out without the group). The "Apple signing profiles" workflow (`scripts/asc-profiles.mjs`, run by hand) shows each bundle id's capabilities and the groups each profile grants. Any new capability needing an identifier made in the portal has to be registered there first.
- Tests: `friendly.test.mjs` (four phones: setup, the game, what counts where, links, a guest claiming, the App Clip's
  handover), `friendlydb.test.mjs` (with `friendly_preview`), `clip.test.mjs` (the project files), `tests/clip/main.swift`.

### The team pass: the Gaffer tier per team, from a team pot (`0032_team_pass.sql`, `team-pass`; Ethan asked, October 2026)
- Anyone on the team chips into the team's pot in the iPhone app: 99p, £1.99, £2.99, or the whole £4.99 (Ethan: "chip in
  however much you want until the team gets £4.99"). When the pot reaches 499 pence the whole team gets 30 days at once
  (added on to any time left) and anything over stays in the pot (`team_pass.pot`). Apple **consumables**, ids
  `com.randomedp.aipoweredtactics.team.chip099` / `.chip199` / `.chip299` / `.month`; credit is by product, the same in any
  country. Gifting to others is allowed by guideline 3.1.1; taking money outside the App Store isn't (outside the US).
- **Flow:** `TeamPassPlugin` (StoreKit 2) `buy({id, account})` puts the account's id on the purchase as `appAccountToken`;
  JS keeps it in `apt-pass-pending` and calls `team-pass` `claim {code, transaction_id}`, which asks Apple's App Store
  Server API (ES256 token from the In-App Purchase key; live, then sandbox), checks bundle, product, buyer and refunds, and
  calls `pass_credit` (service role only; once per transaction; fills the pot, turns each full 499 into 30 days). Only then
  does JS call `finish`. Unfinished ones are claimed again on every `passLoad` (after each pull) and from the plugin's
  `transaction` event (Ask to Buy).
- **`teamPaid(code?)` / `window.gafferTeamPaid`** is the one "this team has paid" check (the ads use it); it reads
  `team_pass(code)` (anon allowed: paid, until, pot, who chipped in, never what each paid), kept per team in `apt-pass` for
  no signal. SQL has `private.team_is_paid(team_id)`. `hasGaffer()` still returns true (early access).
- **Card:** `#passCard` on the Team page (`renderPass`, `.passbar`), behind the Experimental switch until the products are
  live (a paid team shows it to everyone). It says before anyone pays that a chip-in unlocks nothing until the pot is full.
  "Runs out in N days" within 5. No buttons on the web or Android (no Google Play yet).
- Live: migration 0032 applied and `team-pass` v4 deployed (15 October 2026; chip-ins 99p, £1.99, £2.99). It says "not set up yet" until Ethan adds the
  secrets `IAP_KEY_ID`, `IAP_ISSUER_ID`, `IAP_KEY_P8` (README "Team pass"); purchases wait on the phone till then. Refunds made after a purchase is counted aren't taken back yet (needs App Store Server
  Notifications). Test: `teampass.test.mjs`.

### Live streaming (Gaffer tier; behind the experimental switch for gaffers) (`0017_live_streams.sql`, `live-stream`)
- The GoPro (through GoPro Quik) or an iPhone (through a streaming app such as Larix Broadcaster) streams over RTMPS
  straight to **Cloudflare Stream**. The app never handles the video
  going up; it only plays it.
- Each team has one Cloudflare live input (its "camera link"), made the first time a gaffer asks for it and kept, so it's
  pasted into Quik once. It is **switched off except while the team is live**, so a leaked link can't put anything in front
  of the team. "Make a new link" replaces it.
- **Opening "Stream this game" gets the link ready** (calls `start` for the game) — there's no separate Go live to
  remember before starting the camera (Ethan's first try failed because the camera was started first).
- `live-stream` actions (gaffers only): `link`, `start {gid}`, `status`, `stop`, `renew`. It writes `team_streams`
  (service role); the stream key is never stored in the database. Everyone reads `team_stream(code)` (anon allowed):
  `{hls, gid, started, on_air}` or null. A stream nobody ended counts as over after 4 hours.
- **Every phone checks** whether the picture has got through (5 s until it has, then 30 s): gaffers through `status`,
  everyone else straight from Cloudflare's public `<hls>/lifecycle` (CORS open). The gaffer's phone is often away in
  GoPro Quik or an iPhone streaming app, so it can't be the only one. The first team member's phone to see it calls
  `team-notify` kind `live`; the server checks the lifecycle itself, words it and sends it once per stream
  (`team_streams.notified_at`, `0018`). Followers see the card only once the picture is through (`liveSeen`); gaffers
  from the moment it's ready (`liveShown`).
- **Film with this iPhone** (`LiveCamPlugin`, only on the iPhone app): the sheet's first option. It gets the link ready, then
  `LiveCam.start({url})` opens the native camera screen, which streams through the same link and records to Photos. The
  recording doesn't depend on the stream (no signal, still recorded), and a file left by an app closed mid-game goes to
  Photos on the next launch. Back to Gaffer leaves it filming (`filming()`, "Show the camera" on the game screen and
  Home card). End on the camera screen sends `{state:'ended', by:'user'}` and JS calls `liveEnd()`; ending in Gaffer
  (or finishing the game) calls `LiveCam.stop()` first. Tests: `livecam.test.mjs` (with a stand-in camera). The native
  code can only be compiled on CI ("Check it builds").
- If Quik says "We're having trouble connecting to your GoPro", that's Quik failing to reach the camera (pairing, Bluetooth,
  or the hotspot: Maximise Compatibility). The sheet says so. Test the link with Larix Broadcaster on an iPhone to tell
  a GoPro problem from a Gaffer one.
- Viewers: Home card (`#liveCard`) and the `live` view. On the iPhone the HLS plays in the app's `<video>`; elsewhere in
  Cloudflare's iframe player. **The score overlay is held back** by the picture's delay (from the stream's own clock when
  the player knows it, else 15 s; `seenGame`), and goal banners are quiet while watching (`ChatQuietPlugin`).
- Finishing or scrapping the game ends its stream. Recordings are kept 30 days (`deleteRecordingAfterDays`).
- `hasGaffer()` is the one check for the paid tier; it returns true during early access.
- Secrets (Ethan sets them): `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_STREAM_TOKEN` (API token with Stream: Edit).
  Until they're set the app says "Live streaming isn't set up on Gaffer's server yet."

### AI commentary (Gaffer tier, in the highlight maker and the reel builder)
- `reel-voice` edge function, for the team's gaffers and claimed players. Each team has a monthly character allowance in `voice_usage` (40,000).
- **Engines:**
  - "Live commentator" uses Gemini TTS (`gemini-2.5-flash-tts`). It needs the `GOOGLE_SERVICE_ACCOUNT` secret: the
    whole JSON key of a service account with the **Vertex AI User** role. Plain API keys are refused for this model.
  - "Read it straight" uses Chirp 3 HD with `GOOGLE_TTS_KEY`.
  - **"Sweary, 18+"** (Ethan asked for it, after a sweary meme reel): the app writes the lines with swearing in
    (`swearyLine`, the sweary intro and sign-off; swearing at the football, never at anyone for who they are), and the
    function performs them with its `SWEARY` prompt (a foul-mouthed pub commentator in a broad East London Cockney
    accent, spelt out because it first came out Australian; the lines have some Cockney in too: "my son", "Blimey", "Leave it out"). Off unless chosen; the choice is
    kept per phone (`apt-voice`). The App Store age rating has to allow for it (Ethan's to set in App Store Connect).
  - If the performed line fails, the function falls back to Chirp and returns a plain-English `note` saying why.
  - Google's project has a small per-minute limit for `gemini-2.5-flash-tts` ("Quota exceeded ... per_minute_per_project_per_base_model",
    seen in the function logs). The function asks one line at a time and, when told to slow down, waits and retries
    (about 90 s in all; the rest are read straight). Ethan can raise the limit: Google Cloud, IAM & Admin, Quotas,
    gemini-2.5-flash-tts.
- Ethan funds the Google usage himself.
- **Two voices, one picker** (`0034_voice_unlocks.sql`; Ethan, October 2026: "remove all the voices for now apart from
  the base free one … and the sweary one, lets call it East London Steve 18+ … we only need to select the voice").
  **Read it straight** is the free voice (Fenrir on Chirp 3 HD, `FREE_STYLE = 'plain'` in `reel-voice`,
  `VOICE_FREE_STYLE` in JS; Chirp's first million characters a month are free). **East London Steve 18+** is the
  Sweary delivery (key `steve`, style `sweary`), a £3.99 Apple **non-consumable** `com.randomedp.aipoweredtactics.voice.steve`,
  kept on the Gaffer account that bought it (`voice_unlocks`), so any phone signed in to it has him. There's no separate
  delivery choice any more: `voiceKey()`/`voiceSet()` keep `apt-voice` `{v}` (an old `style: 'sweary'` reads as Steve),
  `voicePick()` turns the key into voice and style. Same plumbing as the team pass: `TeamPassPlugin` `buy`, then
  `team-pass` `{action: 'voice', transaction_id}` checks it with Apple (`VOICE_PRODUCTS`) and calls `voice_credit`
  (service role only; one purchase, one account), then `finish`. `owned({sync})` (StoreKit `currentEntitlements`, after
  `AppStore.sync()` when asked) is Restore purchases. `reel-voice` refuses the sweary style to anyone who hasn't bought
  Steve (`reason: 'locked'`, `locked: ['steve']`). More voices can be sold the same way later.
  - **The on-sale switch:** `voice_settings.on_sale` (one row, off to start). While it's off `my_voices()` returns null (the
    app keeps Steve open, `VO.open`) and `reel-voice` doesn't check, so nobody pays until Ethan turns it on after the
    product is approved (`update public.voice_settings set on_sale = true`). 0034 and both functions are live (October 2026).
  - JS: `voiceBox(pre)` is the picker in the cut and the reel builder (prices from Apple, Unlock, Restore, Hear a sample);
    `voOwns`, `voLocked`, `voUse` (the voice actually asked for; never a locked one); the cut and `rbMake` stop with
    `voLockMsg` before anything is recorded. Owned voices are kept per account in `apt-voices:<user id>`. Until 0034 is
    live (`my_voices` missing) every voice stays open (`VO.open`), so shipping the app first changes nothing.
  - **Samples:** `reel-voice` `{action: 'sample', style}` returns a public address in the `voice-samples` bucket,
    making the MP3 the first time (one fixed line per delivery, naming nobody, so no AI ask and no team allowance).
  - Cost (October 2026): a typical Steve reel is about a minute of Gemini TTS, about 1.5p; £3.99 leaves about £2.83
    after VAT and Apple's 15%, so about 190 reels. The team allowance (40,000 characters, about 50p a month) caps the worst case.
  - Tests: `voices.test.mjs` (database, both functions, the app on two iPhones), `stream.test.mjs` (Steve locked), `reels.test.mjs` (the picker).

### The look (the redesign, October 2026; Ethan asked for it after a review against Apple's design guidelines)
- **Text follows the iPhone's text size.** Every `font-size` is a token on one scale (`--t-large` 1.75rem, `--t-title`,
  `--t-head`, `--t-body` 1rem, `--t-sub`, `--t-foot`, `--t-cap` .75rem) or a rem value; never px (the clip preview
  `.lk-*` is the one exception: it's a drawing of a video frame). `textSize()` (top of the script, `window.gafferTextSize`)
  sets the root from WebKit's `-apple-system-body` on an iPhone (17px standard), kept between 15 and 26px; 17px elsewhere.
  From 21px up (Larger Text; Ethan's mum's phone had things overlapping) it also puts `bigtext` on `<html>`, and the CSS
  makes room under `html.bigtext`: Start/Bench/Out under the name, picker notes under the name, the profile's counts under
  the picture, the stats tiles two across, the polls' Date and Kick-off one above the other, no icons on Highlight and Keeper
  save. The tab bar's labels stay the standard size, as in iOS. Pop-ups that are taller than the screen scroll instead of
  squashing what's in them (`flex-shrink: 0`), and the game screen leaves the dock's measured height under it (`--dock-h`).
  `bigtext.test.mjs` walks 46 screens at 26px on a 375-point iPhone and fails on writing that overlaps, runs off the screen,
  is cut off or has a word broken in two; add new screens to it.
- **Colours mean one thing each:** the kit colour (`--on`) for the main action and what's selected; orange (`--bib`,
  #b03f08, 5.2:1) only for bibs: the bench, coming off, side B in a game among the squad; red (`--danger`, = `--agg`) for
  errors and anything that deletes or can't be undone; goals against are plain ink.
- **Buttons:** `.plain.primary` (one per screen), `.plain.tint` (secondary), `.plain` (a set of choices), `.plain.quiet`
  (text only), `.danger` (red text). All 44 points tall at least.
- **Match mode** (the game screen): the score is in the clock panel (`.pscore`, `#usN`/`#themN`); Goal for us, Goal
  against, Highlight, Keeper save and Undo are in `#dock`, fixed along the bottom (frosted; solid with Reduce
  Transparency), with the lock note (`#goalMsg`) and the 8-second lock drawn as a sweep (`.dock.locked`). The rota is
  folded (`details.fold`). The tab bar doesn't show on the game screen, so the dock sits at the very bottom.
- **Pickers are sheets** (`.pickpop .picker`): from the bottom, a grabber, two even columns, Cancel at the top, and a
  pull down closes them.
- **Navigation:** `.back` is the kit-coloured chevron and the previous screen's name; the `h1` under it is a large title.
  `#topbar` (`topbarWatch`/`topbarShow`, state in `NAVB`) shows the title small once it scrolls away, with the same back.
  A swipe in from the left edge (within 24px, more than 80px across) taps the screen's back button. The tab bar floats.
- **Team page:** Team settings is the gear in the header (`#mOptions`, `.herogear`); the header has the form guide
  (`#homeForm`, last five league results, oldest first); each tile has a fact (`#mStatsSub`, `#mHlSub`, `#mInsSub`).
- **The score box** (`scoreBug(x)`, `.sbug`), like the reels' graphics, on feed game cards and Highlights game cards. Its
  text reads like `scoreText` ("SOP FC 1–0 Dog Squad").
- **Settings:** grouped cards; on/off settings are switches (`.check.tgl`, `role="switch"`); the crest has a "Choose a
  picture" button (the file input is visually hidden, `.vh`); Experimental comes last. Report and Block on someone's
  profile are under ⋯ in the bar (`#prMore`, `PF.more`). Games is a list. The chat box is fixed above the tab bar.
- **The watch** (watchOS 10+; the old single scroll stays for watchOS 9): three pages turned with the crown
  (`MatchPages`: the clock, score and Highlight; the 2 × 2 buttons, `LogButtons`; the changes to come). A goal turns
  back to the score. Double tap marks a highlight (`DoubleTapPrimary`, `handGestureShortcut(.primaryAction)`, watchOS 11,
  Series 9 / Ultra 2 and later). Goal for us wears the kit: the phone sends `color` in the watch state, `MatchState.kit`
  and `kitIsLight` (tested in `tests/watch/main.swift`, 26). The clock is `@ScaledMetric`.
- Test: `design.test.mjs` (and the ⋯ menu in `people.test.mjs`).
- **iPhone Duo** (Ethan, 31 October 2026: "optimise it for iPhone Duo"; Apple's guide is `designing-for-iphone-duo.md` in the
  apple-design skill). Laid out by the screen's size, never the phone's name (`duoLayout`, `window.gafferLayout`, on every
  resize). `html.rail`: a screen short for its width (Duo's outer screen, about 466×678, or anything on its side) puts the tab bar
  down the side, as iOS does there, on the side with the bigger safe-area inset (the camera's; `html.railL` for the left), and
  the chat box, the cut's bar and the small title bar move clear of it. `html.wide`: room for two columns of 300 points (Duo's
  inner screen) puts Home's posts, Highlights' game cards and Games two across (a grid) and the Team page's cards in two
  newspaper columns (`columns: 2`), with the gap down the middle of the screen where the fold is (`--gut`, wider from
  `viewport-segment` where WebKit gives it); never with `bigtext`. Other screens stay one 520-point column, except Cut highlights' line-up (Ethan, 3 November 2026: "the biggest possible view window"): on a wide or rail screen the video runs the full width, as tall as fits with It happens here under it (`.cutsplit`), and picking a moment brings it back into view (`cutShow`). The game screen on a wide screen (Ethan, 4 November 2026: "use all the screen space ... two side phones") is two halves: `.gpane` (the clock, the score and the dock, which stops being fixed there) on the left, kept in view (sticky), and the next change, what's happened, Right now, the rota and Finish game on the right; `#v-game`'s gaps go on each item (`row-gap: 0`), as a row gap would be added under every row the left half spans. Narrow screens, the outer screen and `bigtext` keep the dock along the bottom. Left and right safe
  areas are always padded separately. The app is still portrait-only (Duo's inner screen ignores that anyway); no native
  Duo APIs yet. **It needs the iOS 27.1 SDK**: build 355 (Xcode 26.3) ran on Ethan's Duo as an iPhone-sized window in
  the middle of a black screen (compatibility mode), so the iPhone builds in `ios.yml` run on GitHub's `xcode-27` image
  with `/Applications/Xcode_27.1.app` and stop on an older SDK. Tests: `duo.test.mjs`, `duocut.test.mjs`, `duogame.test.mjs` (pictures with an output folder).

### Rewarded ads (the free tier; `0035_rewarded_ads.sql`, `ad-reward`; Ethan: "just a 30 second ad to see your own highlight reel")
- **One banner** (Ethan: "have ads showing below while it's creating"): on the free tier, a banner ad (`banSync`,
  `showBanner` ADAPTIVE_BANNER at the bottom) sits under the cut screen while highlights are cut, once the 30-second ad has
  closed; it goes when you leave the screen or the cut ends, and the screen makes room for it (`body.adbanned`, `--adban`
  from `bannerAdSizeChanged`). Gaffer's banner ad unit `ca-app-pub-2627873247729818/4003128992` is in `config.js` `ads.banner`
  (Ethan made it in AdMob, 19 October 2026; empty means no banner). Test: `cutaway.test.mjs`.
- No other banners. **Out of Experimental (Ethan, October 2026):** the ad plays while the phone makes something you'd be
  waiting for anyway: a reel (a player's or a game's Highlight reel), a beat highlight, or a game's highlights being cut.
  Pressing Make first shows `#adAskPop` (`adAsk`: "While your reel is made, watch a 30-second ad to unlock it. It takes
  about that long to make anyway.", Watch the ad / Not now; Not now makes nothing). Your own reel kept on your card is
  unlocked on the server (below). Anything else is only on the phone, so it's unlocked on the phone (`adRun(…, {local:
  true})`: no ticket, no `ssv`); closed early, it's made but locked with "Watch the ad to unlock it" (`rbUnlock`,
  `beUnlock`). The cut carries on whatever happens to its ad. Never for what Gaffer makes by itself (`mhMake`).
  Your kept player reel (0026) is also behind "Watch a 30-second ad" on your card (Google AdMob rewarded,
  `@capacitor-community/admob` 8.2.1, iPhone app only); a new reel needs a new ad.
- **Ad-free teams** (`0054_ad_free_teams.sql`; Ethan, 14 November 2026: "disable ads for all SOP members"): a team in `ad_free_teams` (dashboard only, RLS with no policies; Sons of Pitches FC is in it) makes every linked squad player and gaffer of it ad-free on whichever team they have open, joiners included. The app asks `my_ad_free()` after each pull (`afmLoad`, kept per account in `apt-adfree`) and `adFree()` is `teamPaid() || adFreeMe()`; `ad_ticket` says `not_needed` for them, and `my_unlocks` lists their own reels so older builds play them too. Delete the row to bring ads back. Test: `ads.test.mjs`.
- **Never during a game** (`adWatch` refuses while `S.match` is set; `adWanted()` is false) and **never for a paid team**:
  `adFree()` is the one check (`teamPaid()` from the team pass). `freeTier()` = not ad-free and an ad can be shown here;
  on the web and Android nothing is locked (no ad to lift it). `AD.on` is true while an ad is up (Cancel hides).
- **Server-side grant:** `ad_ticket('reel', path)` (only the player themselves, only their current reel) makes a ticket;
  the ad is loaded with `ssv {userId, customData: ticket}`; AdMob calls `ad-reward` (deployed `--no-verify-jwt`; Google's
  ECDSA signature checked against its published keys), which calls `ad_grant` (service role only). The app polls
  `ad_claim`; `my_unlocks` lists the unlocked reels (`reelLocked`). Google's test ads never call the server, so while
  `ad_settings.trust_app` is true `ad_claim(p_app_says)` takes the app's word. Table `ad_unlocks` (RLS, no policies).
- **Your own reel is made while the ad plays** (`0037_ad_reel_ahead.sql`; Ethan asked): on the free tier, Make the reel for
  yourself (`rbAd()`) picks the new reel's file name first (`aheadStart`), starts the ad for that name (`adRun`; `ad_ticket`
  takes a name in your own folder picked in the last week) and the reel together, puts the reel on your card with that
  name, and shares it only once the ad was watched. Closed early: it's on your card, locked. The name, ticket and whether
  the ad was watched are kept on the phone (`apt-ad-ahead`) until the reel is on the card, so if Gaffer is closed after
  the ad, the next go uses the same name and needs no second ad.
- **No ad from Google unlocks it anyway** (`0043_ad_no_fill.sql`; Ethan chose this, 17 October 2026, as a new AdMob app gets few real ads before it's live): when the ad won't load or never comes, `adNoFill` calls `ad_nofill(ticket)`, which grants the caller's own ticket on the app's word (marked `no_fill`, at most 10 a day per account; `ad_settings.no_fill_unlock` turns it off) and the pop-up (`#noAdPop`, `NOFILL_POP`) says there's no ad this time and the reel's unlocked. If the server says no, the reel stays locked as before.
- **Watched to the end unlocks straight away** (`0047_ad_watched.sql`; Ethan, 20 October 2026, was left on "Google hasn't confirmed it yet": Google's signed call had never once reached `ad-reward`, as a test device's ads never make it): once Google's reward event fires, `adClaim` calls `ad_watched(ticket)`, which grants the caller's own ticket on the app's word (marked `app_said`, at most 20 a day per account; `ad_settings.watched_unlock` turns it off, and then it waits for Google's call as before). Google's call still marks it `by_google` when it comes.
- **Every step of Google's has a time limit** (`adStep`, `AD_MS`; Ethan's phone sat on "Getting the ad…" for good): starting, the consent check (no answer: carry on), loading (30 s: "Google didn't send an ad in time") and the ad opening (20 s after show with no `onRewardedVideoAdShowed`). Each step says what it's doing ("Checking your ad choices…", "Loading the ad…"), so a screenshot shows where it stopped. A brand-new AdMob app gets few or no real ads until it's live on the App Store and linked in AdMob; a test device gets test ads.
- First ad of a session: `initialize`, Google's consent form where the law needs it (UK/EU; Settings → Ads → Ad choices
  reopens it), then Apple's tracking question (`NSUserTrackingUsageDescription`). Either answer still unlocks.
- **Apple's tracking question is asked at launch** (`SceneDelegate.sceneDidBecomeActive`, a second after Gaffer is on screen,
  only while never answered): App Review turned 1.1 down twice (to build 290) because a reviewer never reaches an ad, so
  never saw it. The ask before an ad (`adSetup`) is only the back-up. Test: `tracking.test.mjs`.
- **Real ads are on (15 October 2026):** Gaffer's app id `ca-app-pub-2627873247729818~2068368869` is in `Info.plist`
  (`GADApplicationIdentifier`) and its rewarded unit `ca-app-pub-2627873247729818/1194270899` in `config.js` `ads`
  (`test: false`). Server-side verification is on in AdMob (its Verify URL call reached `ad-reward` and got a 200), and
  `ad_settings.trust_app` is false, so only Google's signed call unlocks a reel. Ethan set up the UK/EU consent message,
  the App Privacy labels and the review notes. To test without real ads, add the iPhone as a test device in AdMob
  (Settings, Test devices); never tap real ads on your own phone (AdMob flags it). For Google's test ads in a build
  instead, set `test: true` and `trust_app = true` together (test ads never call the server).
- Not done: `SKAdNetworkItems` has Google's own id only (Google's full list couldn't be fetched from a cloud session; add
  it from developers.google.com/admob/ios/3p-skadnetworks for better ad matching on iOS). `ADMOB_AD_UNITS` isn't set
  (optional; the ticket check already ties a grant to one person and one reel).
- Tests: `ads.test.mjs` (the database, the real function with a stand-in Google key, and the phones).

### The shop (`0033_shop.sql`, `shop`, `shop-webhook`; behind the experimental switch; Ethan asked, October 2026)
- Sells the **cage phone mount** (£12.99: grips the iPhone, hangs off the cage on a rope with a carabiner) and **team kits**
  (£14.99 a shirt, £9.99 with GAFFER as the chest sponsor; at least 8 shirts an order, at most 30; £3.99 postage). The kit
  designer (`v-shop`, `renderShop`, `SK`/`shopKit`) has two colours (`swatches`), a pattern (plain, stripes, hoops, halves,
  sash), a badge (the team crest, a picture through `readCrest`, or none), the sponsor switch, and a row a shirt (name in
  capitals up to 12 letters, number 0–99, size), started from the squad; `kitSvg` draws the front and the chosen
  player's back live. Names go through `rude(…, true)`.
- **Physical goods can't use Apple's in-app purchase** (3.1.3(e)), so it's Stripe Checkout (Apple Pay or card) opened in
  Safari (`window.open`), never StoreKit. Temu was ruled out (no dropshipping, no custom printing). Kits only pay at
  squad sizes from a sublimation teamwear maker (roughly £6–9 a shirt); single shirts through Printful cost more than £14.99.
- The `shop` function prices everything itself from `CATALOGUE` (keep `SHOP` in `index.html` in step; the test checks),
  saves `shop_orders` (service role only, RLS with no policies) as `awaiting_payment`, and returns Stripe's page. `orders`
  lists the account's own and asks Stripe about any still waiting. `shop-webhook` (**verify_jwt = false**, checks Stripe's
  signature with `STRIPE_WEBHOOK_SECRET`, 5-minute window) marks them paid with the address; its GET is the plain-text
  "go back to Gaffer" page Stripe returns to (never the github.io site). Secrets: `STRIPE_SECRET_KEY`,
  `STRIPE_WEBHOOK_SECRET`, optional `SHOP_RETURN_URL`; a `sk_live_` key is refused unless `SHOP_LIVE` is `yes`, and
  `config.js` `shopLive` drops the test-mode line. Ethan ships orders from the `shop_orders` table.
- **Fulfilment** (Ethan: kits from a supplier at about £7 each with free postage; mounts he 3D prints and fits with rope
  and a carabiner himself): once paid, `shop-webhook` emails the order through Resend, once (`emailed_at`; a failed send
  answers 500 so Stripe retries). A kit goes to `SUPPLIER_EMAIL` (every shirt's name, number and size, the colours,
  pattern and chest, the mock-up as SVGs from `kitSvg`, the badge, and the customer's address; never the price or the
  customer's email), copied to `ORDERS_EMAIL` with what was paid; a mount goes only to `ORDERS_EMAIL` to print and post.
  Secrets: `RESEND_API_KEY`, `SHOP_FROM` (a sender on a domain verified in Resend). Without them orders aren't emailed.
- Not on Android. Test: `shop.test.mjs` (the real functions under Node with stand-ins for Stripe and Resend, then the screen).

### Reviews on the App Store (Ethan asked, October 2026)
- Settings has **Rate Gaffer on the App Store** (`#optRate`, `rateWrite`; the iPhone app, or the website once `config.js`
  `appStore` is set). It opens Gaffer's page on Write a Review (`AppReviewPlugin.write`; the id comes from `CFG.appStore`
  if set, else the phone looks it up).
- Apple's own stars (`rateAsk`) are asked for **once a phone** (`apt-rate`), just after someone shares a reel or
  highlights video and doesn't cancel the share sheet (`rateAfter` wraps every reel `share`; the cut's checks
  `completed`), never during a game (`S.match`). iOS decides whether they show and never shows them in TestFlight.
- Test: `rate.test.mjs`.

### Other features (all in `index.html`)
- Polls, the Games screen, game modes and tournaments, and the minutes planner (Aggressive ↔ Fairness).
- Injuries and leaving, insights (ratings, MOTM, chemistry), and squad chat.
- Rivals: home grounds, nearby teams, challenges and Elo.
- Tactics board (self-contained, phone-only).
- Player tracking (experimental, phone-only results), shirt numbers, and the intro swipe-through.

## 7. Supabase (live project `kvefpqigpqprxfelesrb`)

- **Migrations:** `0001`–`0031` are applied live (and later ones up to `0039_post_comments.sql`) (0031 went in as two parts, `0031a`/`0031b`, through the MCP). `0036_goal_of_the_week.sql` is live (as two parts, `0036a` tables and `0036b` functions, through the MCP). `0032`–`0035` were taken by other work at the same time. Add new ones as `supabase/migrations/0037_<name>.sql` and apply them to
  the live project in the same piece of work. Use the Supabase MCP server's `apply_migration` if it's connected, or the
  dashboard SQL editor, or `supabase db push` with the CLI linked to the project.
  - Every new table gets RLS.
  - Functions are `security definer` with `set search_path = ''`, and their grants are revoked from public and anon.
    Follow the patterns in the existing files.
- **Edge functions:** all are deployed with **verify_jwt = true**, except `ad-reward` (false, see below). Deploy with the Supabase MCP
  `deploy_edge_function`, or with the CLI:
  `supabase functions deploy team-notify --project-ref kvefpqigpqprxfelesrb`.
  - Deployed now: `team-notify` v30 (kind `movedup` tells a player who moved up off a poll's waitlist; a player running the game they started sends kickoff and goal; kind `live` from any team member, sent once; kind `report` tells the moderators, comments included; kind `link` for linked games; kind `gotw` for Goal of the Week; Android phones through Firebase; same as the repo), `live-stream` v5,
    `reel-voice` v18 (two voices: the free one read straight, East London Steve locked once on sale; samples), `team-pass` v4 (team pot and voices), `clip-store` v7 (players may upload/remove in their own `players/<pid>/` folder, and anyone their own short clips in `users/<account>/`; puts a tiny test file in R2 first and says R2's own reason if it refuses), `ad-reward` v1 (verify_jwt = false: Google calls it, and it checks Google's signature itself), `gopro-link` v3 (what's in a GoPro share link, both kinds of id, 4K for the Gaffer tier; an iPhone video comes from Photos), `game-started` v9 (old). Setting secrets bumps every version number without changing the code.
  - Keep the repo copy identical to what's deployed. If you change one locally, deploy it, and don't leave local edits
    you haven't deployed.
- **The shop** (October 2026): `0033_shop.sql` is applied live, and `shop` v1 (verify_jwt = true) and `shop-webhook` v1
  (**verify_jwt = false**, it checks Stripe's signature itself) are deployed, same as the repo. Its secrets (Stripe,
  Resend, the supplier's and Ethan's email) are Ethan's to set; until then the Shop says paying isn't set up.
- **Edge Function secrets (names only):** `APNS_KEY_P8`, `APNS_KEY_ID`, `APPLE_TEAM_ID`, `GOOGLE_TTS_KEY`,
  `GOOGLE_SERVICE_ACCOUNT`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_STREAM_TOKEN`, `R2_ACCESS_KEY_ID`,
  `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` (all set by Ethan), and `ADMOB_AD_UNITS` (optional, once real ads are on).
- **GitHub repository secrets:** `APPLE_TEAM_ID`, `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8`. For the database backup: `SUPABASE_DB_URL`, `BACKUP_R2_ENDPOINT`, `BACKUP_R2_ACCESS_KEY_ID`, `BACKUP_R2_SECRET_ACCESS_KEY`, `BACKUP_PASSPHRASE` (Ethan's to add; `RESTORE_DB_URL` only during a restore). For Android notifications:
  `GOOGLE_SERVICES_JSON` (the Firebase file; Ethan's to add). For Google Play (not set yet; Ethan's to make): `ANDROID_KEYSTORE_B64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`,
  `PLAY_SERVICE_ACCOUNT_JSON`.
- **Backups:** Supabase Pro's own (daily, kept 7 days, Database → Backups), plus Gaffer's own nightly copy in R2
  (`supabase/BACKUPS.md`). A new schema needs adding to `SCHEMAS` in `scripts/db-backup.sh` (the backup stops and says
  so). Restoring a dump as it is into a new project would let anon call server-only functions (the project's default
  privileges); `restore` puts them aside while it runs, and `backup.test.mjs` checks every grant comes back exactly.
- **Auth:** email and password. Site URL and redirect go to the GitHub Pages address.
- **Any Google API key used by `reel-voice`** is server-side. Don't give it an iOS-app restriction (requests come from
  Supabase, not the phone). Restrict it by API instead.

## 8. Apple / App Store

- **App Store review:**
  - The name is "Gaffer: 5-a-Side Team Manager" in App Store Connect until Ethan changes it there; the repo now says
    "Gaffer: Small-Sided Football" (28 of the 30 characters allowed).
  - **The store text lives in `store/text/`** and goes to App Store Connect with the "Update App Store text and pictures" workflow,
    never by hand from chat. Apple only takes the name, subtitle, description and keywords on a version that can still be
    edited; while one waits for review or is live, only the promotional text changes (the log says which). Subtitle
    "Your team, sorted" (the tagline isn't final; the watch is a feature, never the headline).
  - Apple asked for information under Guideline 2.1; a reply was drafted and Ethan has dealt with it.
  - The reviewer demo account is his.
  - **Account deletion (Guideline 5.1.1(v)):** Apple turned a build down for having no way to delete an account. It
    existed (`delete_my_account`, `0003`) but only on the Account page, which only the welcome screen led to, so with a
    team open it couldn't be found. Settings (the gear on your profile, or Team settings) now starts with **Your account**
    (`#optAccount`: who you're signed in as, Sign out, Delete my account `#oDelete`, two taps, `deleteMe`), and the
    Account page keeps its own. After deleting, the phone is signed out and keeps nothing (`signOutAll`). Every table
    pointing at `auth.users` cascades or sets null (checked live). Test: `account.test.mjs`. Keep it easy to find.
  - Checked against the guidelines (October 2026) before resubmitting: user content (1.2) and AI data to Google (5.1.2(i))
    are handled (see "Looking after what people share"). Still open: Plans "£4.99 coming soon" and "What's being worked
    on" behind the Experimental switch (2.1/2.2/2.3.1 risk: hide them in the store build), the hand-drawn App Store badge
    with the Apple logo on the reel end card (use Apple's badge or drop the logo), and in App Store Connect the age rating
    (Sweary 18+, chat, posts, streams), the privacy labels (now including Google for the voice) and specific review notes.
- **Version and build:** the marketing version comes from `package.json` `version`. The build number is the GitHub
  Actions run number.
- **Builds:**
  - 86/87: match-day sync fixes and the notifications-off nudge fix.
  - 88: ask to join.
  - 95: whistle and quiet chat.
  - 97: multi-camera highlights.
  - 112: live streaming, with "Film with this iPhone" (streams and records to Photos).
  - All recent runs passed.
- **Watch app install problems:** the TestFlight job prints the watch app's Info.plist and architectures from the
  archive. Look there first.

## 9. Tests

```bash
cd tests && npm ci && npx playwright install chromium   # once
node tests/run.mjs                    # everything (about 15-20 min)
node tests/run.mjs --shard=2/4         # a quarter of everything, as one of CI's four machines runs it
node tests/run.mjs link sync          # only suites whose name contains these words
node tests/run.mjs video --update     # accept a walk-through's new output, then review the golden diff
```

- **Three kinds of test:**
  1. Swift checks:
     - `tests/watch/main.swift` plays whole games through the real `MatchLogic.swift`.
     - `tests/plugin/main.swift` runs the real `WatchLinkPlugin.swift`, built off-phone against stand-ins in
       `tests/plugin/stubs.swift`.
     - `tests/plugin/quiet/` does the same for `ChatQuietPlugin.swift`.
  2. `*.test.mjs` suites that check as they go:
     - `link` (phone + watch whole games over a bad link), `sync`, `db`, `contract`, `join`, `match`, `watchlink`,
       `live` (streaming on the phones), `stream` (the real `live-stream` and `team-notify` source run under Node with
       stand-ins for Deno, the database, Cloudflare and APNs; Node 22 runs the TypeScript directly).
     - `db.test.mjs` loads every migration into PGlite (real Postgres in memory) via `tests/pg.mjs`.
     - `contract.test.mjs` checks that every RPC and insert the app makes matches the real schema.
  3. Walk-throughs (`tests/*.mjs` without `.test`) print what they see and are compared with `tests/golden/*.txt`.
     - `tests/pinned.mjs` freezes the clock at 2026-10-10 17:00 London.
     - `run.mjs` masks times and ids before comparing.
- **Swift:** the Swift parts need `swiftc` (5.9+). On a machine without it they are skipped loudly; set
  `ALLOW_NO_SWIFT=1` to not fail the run. CI (ubuntu) always runs them. In a cloud session you can install it: download
  `swift-6.0.3-RELEASE-ubuntu24.04.tar.gz` from download.swift.org, unpack, and put its `usr/bin` on `PATH`.
- **Chromium:** the tests use `/opt/pw-browsers/chromium` if it exists, otherwise Playwright's own Chromium, or the
  `CHROMIUM` env var.
- **Supabase mock:** `tests/mock-supabase.js` stands in for supabase-js in the walk-throughs. When you add an RPC, add it
  there too (`contract.test.mjs` will tell you).
- **Screenshots:** `node tests/shots.mjs <outdir> light` with the repo root served on port 8766
  (`python -m http.server 8766`). Individual walk-throughs take an output dir too, e.g. `node tests/video.mjs out/`.
  **Look at the screenshots** after any UI change.

## 10. Gotchas learned the hard way

- Anything `position: fixed` inside a screen (the dock, the chat box, pop-ups) is pinned to the page, not the phone's
  screen, while the screen has a transform, even during an animation. `.view`'s entrance is a fade only (no slide) and
  `backwards` for that reason; don't animate a screen's transform. `html` has `scroll-padding` so anything scrolled into
  view clears the small title bar and the tab bar.
- **Supabase's free plan allows 5 GB a month of downloads ("Cached Egress"), and every clip in the old `clips` bucket
  counts each time a phone fetches it.** In October 2026 Ethan went to 8 GB: no clip had ever reached R2 (it refused every
  file), Highlights was drawn again after every pull and each new `<video>` fetched its whole clip again, and every open
  retried moving the clips and making the game's one video (each try downloading every clip). Lists with videos are drawn
  with `vidKeep(box, html)`, which keeps a video element whose address is unchanged; big automatic retries go through
  `triedLately`. Keep both, and keep video off Supabase storage.
- CSS class names share one file too: a new `.sw` once collided with the colour swatches' `.sw` and squashed every
  setting to nothing. Grep for a class before naming it, as for functions.

- Don't `pkill -f` a pattern that also matches your own shell command (it killed the session once).
- Walk-throughs run in real time and can print a value a second out. CI treats them as warnings for that reason. Locally,
  rerun before believing a one-second diff.
- Squad sizes and other numbers in tests change when features add players or rows. Update the expectations
  deliberately, not blindly.
- A new Capacitor plugin class needs no manual registration (cap sync finds it), but the JS side should treat it as
  possibly missing. `plugin(name)` returns null off-native.
- Notification presentation in the foreground comes from `capacitor.config.json` `PushNotifications.presentationOptions`.
  `ChatQuietPlugin` sits in front of the push plugin's handler; keep forwarding `willPresent`/`didReceive` to it.
- Custom notification sounds must be bundled in the app (wav/caf/aiff, under 30 s) and named in `aps.sound`.
- AVFoundation reel joining:
  - all segments go into one composition track;
  - when the cameras differ, `ReelCutterPlugin.export` sets per-segment layer transforms (`fit`, `upright`);
  - the video composition instruction must cover the whole composition duration.
- Picking a video: Photos can refuse a video as a plain "movie" ("Cannot load representation of type public.movie"),
  for example one kept in iCloud or one written by Gaffer's own camera. `pickVideo` tries each video type the item
  offers (most particular first), then fetches it from the library by its Photos id (`PHImageManager`, downloading from
  iCloud), which needs Photos read access; each failure is worded for the gaffer.
- The Linux test environment can't compile anything that imports UIKit or AVFoundation. The only full compile check for
  that is CI's "Check it builds" step, so read its output after pushing native changes. For a quicker check of a
  self-contained file (like `ReelGraphics.swift`), strip its UIKit/QuartzCore/AVFoundation imports, add `import Foundation`
  and run `swiftc -typecheck` with a small file of stand-in types for what it uses; it catches most mistakes before CI.
- The Supabase MCP's `apply_migration` and `execute_sql` wait for a confirmation on SQL containing `delete` and time out
  after 60 s with nothing applied. Apply everything else through the MCP and give Ethan the rest to paste into the SQL
  editor. A timeout means nothing was applied: check before retrying.
- Never run `git checkout <file>` (or `git restore`) to undo a failed scripted edit: a script that fails part-way hasn't
  written anything, and checking out throws away all the uncommitted work in that file. Commit work in progress locally
  as you go instead.

## 11. In flight / next up

- **Android (players' app, first build October 2026):** Ethan to install the `.apk` from the Android workflow's artifacts
  on an Android phone and check joining, polls, chat and highlights. Notifications are built and live on the server; they
  wait for Ethan's Firebase setup (section 6, "The Android app"), then a new Android build to send the player. Only one
  player has Android, so Google Play waits; when it's wanted:
  a Play developer account ($25, Ethan's), an upload key (the secrets in section 7), and a new personal account must run a
  closed test with at least 12 testers for 14 days before going public. The store listing needs the Data safety form and
  a web link for deleting an account.

- **Check on a real phone (build 95 onwards):**
  - chat messages are silent while that chat is open;
  - the whistle plays for nudges, polls, goals and kick-off;
  - a reel cut from two different cameras (for example a GoPro and an iPhone) joins cleanly.
- **Live streaming:** the Cloudflare side works (Ethan's secrets are set). His HERO13 Black couldn't get online through
  Quik (it won't join his iPhone's hotspot). So Gaffer now films with the iPhone itself ("Film with this iPhone",
  `LiveCamPlugin`): check on a real phone that it streams, the team sees it, End saves the recording to Photos, and a
  reel can be cut from that recording.
- **Action button** (Ethan has an Ultra): the watch app's shortcut didn't show in the Action button list (it only offers
  your own Shortcuts library). Builds after 112 have "Mark a highlight" in the iPhone's Shortcuts app; check it can be
  added, shows on the watch, and marks a highlight mid-game (see Phone ↔ Apple Watch).
- **Voice:** the `GOOGLE_SERVICE_ACCOUNT` secret is set and works; the commentator voice was being refused by Google's
  per-minute limit. Ethan to ask Google for a higher limit (see AI commentary); then check "Hear a sample" plays the commentator.
- **Profiles:** check the username pop-up on the phone, follow someone private and accept it, pick clips, and that the
  feed leaves out SOP's own games. Push notifications for follow requests aren't built yet.
- **Copyright:** `LICENSE` says all rights reserved (with third-party licences kept). The repo stays public for GitHub
  Pages; going private means moving the website first (Cloudflare Pages), best after App Store approval.
- **Match fees (Ethan likes it; parked until he comes back to it):** players pay their match fee in Gaffer and Gaffer
  takes a small cut. Plan put to him: Stripe Connect (each gaffer signs up once to connect their bank; Stripe does the
  ID checks and holds no money of ours; Apple takes nothing because it's a real-world game), Apple Pay or card, the
  gaffer sees who's paid, nudges for anyone who owes. Fees are roughly 1.5% + 20p a card payment (check current prices),
  so about 28p of £5: suggest adding ~50p, letting players top up (say £20 for 4 games, one fee), and the paid tier
  fee-free. Two steps: (1) no money handled: "who's paid" on each game, "I've paid" for players, reminders, the gaffer's
  own payment link (Monzo/PayPal); (2) real payments through Stripe with the cut (Ethan makes the Stripe account; its
  keys go in Supabase secrets, never chat). **His four answers are needed first:** who pays the fee (player £5 + 50p,
  or gaffer gets £5 minus it); the cut (50p or a percentage); when players are charged (on "I'm in" or after the game)
  and what happens if a game's called off (refund or credit); and whether to start step 1.
- **Rewarded ads:** real ads are on (October 2026; section 6, "Rewarded ads"). In early access only people who turn on
  Experimental, then "Try the free tier", see one. Check on a real phone (as an AdMob test device) that watching one
  unlocks your reel.
- **Ideas he has raised but not built yet:**
  - ads in the free tier and the £4.99 Gaffer subscription (in-app purchase). Advice given: ads in the feed only once
    lots of people post (then about 1 in 8, never first); better: rewarded ads to unlock things (another game's
    highlights, AI commentary on a reel), a short ad before a game's reel, one full-screen ad at full time; never during
    a live game or near the watch, subs or scoring. Other money: match fees (above), team-priced subscription, team
    sponsors on reels and the end card, pitch-booking referrals, paid one-offs like a season reel;
  - MOTM and ratings from video;
  - full-game commentary;
  - a leaderboard for team Elo by area.
