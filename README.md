# Pip Pop

*Dig. Pop. Bonk!*

Pip Pop is a shared toy box. A child rolls a wagon across a mat and bonks a Bear. The player on the other end might see a space battle. Both see the same outcome, at the same time, because the actions go to the same network.

### Rules of play

- **Show it with a toy.** A symbol and one familiar word should be enough. The picture book teaches the steps by animating them in order. The helping hand briefly demonstrates a tap or a drag, then steps back.
- **Give every visit something to play with.** The red triangle goes straight to Play. Before setup you can also pop balloons, pat the Bear, tap the three bells or choose **Look**. Explore all 22 toys, spin the carousel, or press the three pop-up faces on the empty Bonk rug. These reactions are local. They never earn resources or stand in for another player.
- **Keep the world real.** A mat belongs to a player. Daily digging, amounts, costs and travel all follow the network. In the Sky, **Find** and **Dice** let you look around. **Roll** moves your wagon.
- **Make a missed tap forgiving.** A whole cubby selects the toy. A second finger can start a pinch, and lifting it cannot also select a toy. Sensitive controls such as **Words**, **Bye** and **Toss** need a continuous hold. Moving off the button or leaving the page cancels the hold.
- **Keep the toy box self-contained.** Network names, developer links and technical messages stay out of the game and its public descriptions. Use the local Fredoka font, licensed in `public/fonts/`.

### Development

```bash
pnpm install
pnpm dev            # http://localhost:5197  (public testnet)
pnpm build && pnpm start   # dist/ on :8080 via serve.mjs
```

Env (read at build time): `VITE_LCD_URL`, `VITE_RPC_WS_URL` (the public test network by default), `VITE_DEFAULT_GUILD`, `VITE_RELAY_URL`.

**A build is a plain static site and talks to everything directly**: the chain (LCD and RPC answer any origin), each guild's `guild.json`, sign-up, and the Guild API. `dist/` can go on any static host; `serve.mjs` is only a convenience.

**`pnpm dev` uses the relay** built into the Vite server (`relay/relay.mjs`) for guild traffic. `VITE_RELAY_URL` changes either default: `off` goes direct even in dev, `/` uses a relay on the page's own origin, and a URL uses a standalone relay (`node relay/relay.mjs`).

The Sky reads the Guild API when it can. Your own key signs `LOGIN_GUILD…` to your club's API, then the map is a handful of small reads (players, rocks, last moves, rosters). Directly, that needs the guild to answer CORS with this page's origin plus `Allow-Credentials`, and its session cookie to survive a cross-site request (`SameSite=None; Secure`). Through the relay, the relay holds the cookie. A guild that can't keep a session either way is remembered for the visit, and the Sky reads the chain instead, so nothing breaks.

**Shipping:** every push to `main` deploys to GitHub Pages (pippop.pet), and CI typechecks, builds twice and smoke-tests every room in headless Chrome. See [docs/CI-AND-DEPLOY.md](docs/CI-AND-DEPLOY.md).

## Sharing and search

The site lives at [pippop.pet](https://pippop.pet). `index.html` contains the search and link preview metadata. The 1200 × 630 share card comes from the welcome scene itself, captured with motion and controls off. To refresh the image, run the second command with the development server running.

```bash
pnpm dev
LAB_GPU=1 node scripts/brand.mjs --card-only
```

Omit `--card-only` to regenerate the app icons too. For browser checks, `pnpm smoke` runs the guest flow at desktop and phone sizes. Set `SMOKE_FRAMES=1` for three seconds of frame timing per distinct view. Use `SMOKE_BROWSER=firefox` for Firefox.

## Playroom

The red triangle opens the playroom at `#/play/4`. The pictures in the middle open six trays of eight toys. Arrows cycle through every toy. The die always finds a different one. Home returns a guest to the welcome screen and a player to their mat. Each toy has a direct link at `#/play/1` through `#/play/48`. Changing toys replaces the link so a single Back returns to the previous room.

| Tray | Left to right, top row then bottom row |
|---|---|
| Bear · 1–8 | Pats and spins, blanket peekaboo, contagious yawns, feather tickles, follow my finger, butterfly sneeze, best friends, pocket surprises |
| Bubble · 9–16 | Squishy toys, wind-up key, finger painting, shaking mat, cloud pulls, stretchy band, giant zipper, bubble wand |
| Gift · 17–24 | Red button, nesting gifts, hidden workshop, duck world, garden visitors, hat stack, bottomless chest, cheese moon |
| Music · 25–32 | Toy orchestra, singing rings, copy my rhythm, walking piano, mixed-up voices, peg music box, bath plug, snow globe |
| Train · 33–40 | Bedtime, jelly mat, train, parade, mobile, travelling Duck, Bonk machine, chain reaction |
| Make · 41–48 | Village blocks, marble run, gears, ice cream cart, funny faces, threading beads, watering can, puppet theatre |

Tap or drag anywhere on the stage. Pause to see a hand demonstrate the gesture. On a keyboard, focus the play surface and use Enter or Space for the demonstrated tap or pull. Left and right change toys. With the drawer open, swipe across the pictures or use the arrows to turn a whole tray. Escape closes the drawer or goes home. The same sound control works in every room. Reduced motion follows the system preference.

Playroom gestures never spend, sign or send a move. Toys 37–40 listen to public activity and can also be played during quiet moments. The visiting Duck changes stops every eight blocks within the public roster window. Bear's pats and spins, the peg pattern and the block village stay in this browser. The rhythm game listens to taps only. No microphone or motion sensors are needed.

In Show, drag one or more puppets. The red triangle plays back their latest movements. Tap the curtains or the gold star to change casts. The movements last until you leave. Guests can press Play on a shelf card to put that toy centre stage at `#/play/show-1` through `#/play/show-22`. Back returns to its card.

Run `pnpm smoke:sky` to test the hanging pets against an offline roster in Chrome. It covers touch, swiping, both viewing distances, pet cards, Find and Dice, and checks that browsing sends no POST requests.

With a guest profile, open the Fridge and press the chick to find nine eggs. The hatchlings have their own shelf, separate from the club jars. Tap a shell to open or close it. The arrows and sideways swipes turn through the shelves. The Book works in both directions. A picture brings a toy forward on the ride, and a tap on the ride opens the matching card.

`pnpm smoke:guest` checks these rooms offline, including a delayed reply during play, every carousel picture, the shelf and the return from a puppet show. `pnpm smoke:graphics` checks recovery from lost graphics contexts and interrupted gestures.

Run `pnpm smoke:play` for the Chrome playroom checks. They exercise all 48 scenes with mouse and touch, check phone rotations, rapid switching and reduced motion, and report frame intervals. For a longer sample on a Mac, use `LAB_GPU=1 PLAY_FRAMES=60 pnpm smoke:play`. Emulated phone layouts still use the host computer's GPU.

`pnpm soak:play` loops through the toys in a single guest session, measuring GPU resources, event listeners and frame times. Set `PLAY_ROUNDS` for the number of circuits and `PLAY_DWELL` for milliseconds per toy.

The tray pictures are rendered from the game models. Run `LAB_GPU=1 pnpm play:icons --proof` to inspect the contact sheet in `.smoke/play-icons.png`. Omit `--proof` to refresh the WebP files in `public/play`. Add `--shelf` to render the 22 toy portraits together for the shelf and picture book.

## Rooms

| Symbol | Room | What it does on the chain |
|---|---|---|
| play triangle | **Play** `#/play/<number>` | 48 toys with no setup or signed actions |
| gift | **Hi** `#/hi` | makes a key in this browser, rolls a name, joins a club and finds a mat (`MsgPlanetExplore`) |
| mat | **Mat** `#/` · `#/mat/<pet>` | your planet: tap a toy for Wake / Nap / Hide / Peek / Hug / Free / Feed / Toss, the Bear's Hop, Find a new mat |
| blocks | **Toys** `#/toys/<type>` | spin and inspect every toy, then Make (`MsgStructBuildInitiate`) |
| mobile | **Sky** `#/sky` | every pet hanging from a crib mobile in their club's colour; Peek, Roll (`MsgFleetMove`) |
| mallet | **Bonk** `#/bonk/<pet>` | Roll › bonk their Bear › Grab. Odds from the chain's own combat rules; `MsgStructAttack` |
| fridge | **Fridge** `#/fridge` | every club's juice jar (reactor); Fill / Take (`MsgReactorInfuse` / `Defuse`, from and to your vault) |
| book | **Book** `#/book` | the picture dictionary, with all 22 toys on a carousel |

Shakes (proofs of work for Make, Dig, Pop and Grab) run on Web Workers and WebGPU in the tab and submit themselves; the tray at the bottom left shows each one filling up. A Digger and a Popper work by the day: tap Dig or Pop once a day, and three days in a row make a rock, six a star. The day turns at midnight UTC.

## The words (for builders only; never shown in the game)

| Pip Pop | Network |
|---|---|
| Pet · Club · Mat · Wagon | Player · Guild · Planet · Fleet |
| Go toy / Mat toy | Fleet struct / Planet struct |
| Star · Rock · Juice · Wind · Fort · Tick | Alpha Matter · Ore · Energy · Charge · Planetary shield · Block |
| Fridge · Cup · Fill · Take | Reactor · Substation · Reactor infuse · Reactor defuse |
| Moon · Sky · Grass · Tub | Space · Air · Land · Water |
| Make · Wake · Nap · Hide · Peek · Hug · Free · Hop · Bonk · Feed · Toss | Build · Activate · Deactivate · Stealth on · Stealth off · Defend · Clear defense · Move · Attack · Generator infuse · Trash |
| Dig · Pop · Find · Roll · Home · Grab · Shake | Mine · Refine · Explore · Fleet move · Return · Raid · Proof of work |
| Key · Magic words | Wallet key · Recovery phrase |
| Stars (on the Me box and the meters) | Player vault balance + Alpha still on the key's own address |
| Bear, Rocket, Zoom, Saucer, Plane, Kite, Copter, Choo, Truck, Squirt, Duck, Boat, Fish | Command Ship, Battleship, Starfighter, Frigate, Pursuit Fighter, Stealth Bomber, High Altitude Interceptor, Mobile Artillery, Tank, SAM Launcher, Cruiser, Destroyer, Submersible |
| Digger, Popper, Bubble, Rattle, Piggy, Popgun, Pinwheel, Windmill, Sun | Ore Extractor, Ore Refinery, Orbital Shield Generator, Jamming Satellite, Ore Bunker, Planetary Defense Cannon, Field Generator, Continental Power Plant, World Engine |
| Wiggle · Duck · Hide · Tough · Lob | Signal jamming · Defensive maneuver · Stealth · Armour · Indirect combat |

## Where the engine came from

The network layer is borrowed whole from Wyrmhold (`structs-fantasy`), which took it from the Command Deck (`structs-xyz`): `src/chain`, `src/wallet` (vault, signing, the queue, the proto schema), `src/pow`, `src/cache`, `src/guild`, `src/game/{empire,onboard,enlist,war}`, `src/data` and `relay/`. Only the labels in `src/game/actions.ts` were changed.

Everything else is new: the three.js world (`src/world/*`: 22 procedural toys, the stacking-pole mat, the crib mobile, the bonk rug, the fridge, the shelf, the gift box, the carousel), the words (`src/lore.ts`, where every refusal becomes one word), the symbols (`src/ui/icons.ts`), the synthesized sounds (`src/core/audio.ts`) and every room.

## The ledger it speaks: structsd v0.24.0

The public testnet (`structstestnet-111`) runs structsd v0.24.0 since block 4,796,000. What the last releases changed here, following the [client migration guide](https://structs.ai/develop/client/migration.html):

- **Messages**: `src/wallet/schema.gen.ts` is generated from the release protos by `node scripts/gen-msgs.mjs /path/to/structsd v0.24.0` (it reads the tag's commit, not the working tree). The new owner selectors (`ownerId` on reactor messages), `MsgVaultSend`, the rank-purchase messages and the Fleet Depot messages are in it. Pip Pop has no room for the Fleet Depot (ships bought and sold ready-made) yet.
- **Vaults**: a player's spendable Alpha lives in its vault, a protocol address (`/structs/vault/<player>`); the player query's inventory follows the vault. Alpha still on the key's own address is "retained". Fill, Feed and Give (`src/game/funds.ts`) spend from the vault, and when it is short, the same transaction first moves only the shortfall from the key's address (`MsgPlayerSend`), never as a separate send. Take unstakes the vault's position first, then the key address's, each with its own selector, in one transaction.
- **Proof of work** (v0.24): the chain hands out a 32-byte challenge per job (`/structs/work/build/<toy>`, `/structs/work/raid/<wagon>`, `/structs/production/player/<kid>`), and a proof is a nonce whose `sha256(challenge ‖ nonce as 8 big-endian bytes)` starts with a low enough number. The kernels are `src/pow/sha.ts` (the reference), `wasm.ts` and `gpu.ts`; how hard a job is at each height is in `src/pow/target.ts`. The lowest score found so far is kept, also across a reload, and sent the moment the chain would take it. `pnpm check:hash` checks all of it against the chain's own vectors.
- **Digging and popping by the day** (v0.24): a Digger or a Popper has to be woken every day, falls asleep when the day's step is done, and pays out on the last step (3 to a rock, 6 to a star). A missed day starts the count over. Days are judged by the chain's clock, never the device's, and the game reads everything again when the day turns, because the chain says nothing about it. While somebody's wagon is over the mat a finished step waits.
- **Refusals** (v0.24) carry real codes in the `structs` codespace. A refused proof is kept and offered again: when the chain says its job opens, or after a wait that grows each time.
- **Spots**: a destroyed toy holds its spot for five blocks, so the mat is read again when it is swept.
- **Catalogue**: every build charge is 1 and the Digger's build difficulty is 10 blocks. Making a Bear takes 160 since v0.24 (it was 200).
- **Lists**: the ledger caps a page at 1,000 rows and never counts a total, so every list read follows `next_key`.
- **Transactions** carry a timeout height (60 blocks, about a minute and a half). One that isn't found once the chain is past it, with its account sequence unused, provably never ran and is sent again. One whose fate is unknown fails and is never offered again.

## Proven end to end on a private chain

`devnet/` runs a single-node chain on localhost with a mock guild, on its own ports (RPC 46657, LCD 41317, guild 41318). It targets v0.24.0 (not run against that binary yet): the founding guild pays two Alpha from its vault, and each test player gets a vault with 5 Alpha and 15 on its key, so spends exercise both sources.

```bash
STRUCTSD=/path/to/structsd-v0.24.0 bash devnet/setup.sh all
```

Then start the `pippop-devnet` entry in `.claude/launch.json` (port 5198). On v0.21.0, from Pip Pop's own UI, all of these landed and were read back from the chain: a new key and club signup (`MsgGuildMembershipJoinProxy` through the guild), finding a mat, making a Digger (build initiate, then the in-browser shake finishing it), the Bear hopping Moon → Grass, rolling the wagon to another pet, three bonks (the third poofed their Bear; damage and counter-blows matched the shown odds), the grab landing by itself (`MsgPlanetRaidComplete`, height 460, code 0), and filling a star into the club's fridge (juice cap 24K → 25K).

Keys never leave the tab: the key is sealed with a non-extractable device key in IndexedDB, exactly as in Wyrmhold and the Command Deck.
