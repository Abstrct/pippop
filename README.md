# Pip Pop

*Dig. Pop. Bonk!*

Pip Pop is a shared toy box. A child rolls a wagon across a mat and bonks a Bear. The player on the other end might see a space battle. Both see the same outcome, at the same time, because the actions go to the same network.

### Rules of play

- **Show it with a toy.** A symbol and one familiar word should be enough. The picture book teaches the steps by animating them in order. The helping hand briefly demonstrates a tap or a drag, then steps back.
- **Give every visit something to play with.** Squeeze the star while the game loads. Open the parcel for a surprise, pop the balloons or tap the three bells. The red triangle goes straight to Play. **Look** opens the Sky. **New** previews a name and a club. Return with the house or Back. Only **Hold to join** makes a new profile. **Continue** resumes an unfinished one. Local toys never earn resources or stand in for another player.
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

Omit `--card-only` to regenerate the app icons too. To render the icons alone from `src/ui/star.svg` and `scripts/brand/button.svg`, run `pnpm brand --icons-only` without starting a server. For browser checks, `pnpm smoke` runs the guest flow at desktop and phone sizes. Set `SMOKE_FRAMES=1` for three seconds of frame timing per distinct view. Use `SMOKE_BROWSER=firefox` for Firefox.

## Playroom

The [play review](docs/PLAY-REVIEW.md) covers the strongest interactions, what changed across the rooms, browser measurements and what to watch in a play session.

The red triangle opens the playroom at `#/play/4`. A photo beside it reopens the last different toy a guest played with. Browsing with the arrows leaves the photo alone. The pictures in the middle open six trays of toys. Arrows follow the pictures in order, including the ninth toy in each tray. The same blue and red arrows turn pages throughout the game. The die finds an unvisited one until you've seen all 55. Home returns a guest to the welcome screen and a player to their mat. A second picture returns to the room you came from. Each toy has a direct link at `#/play/1` through `#/play/55`. Changing toys replaces the link so a single Back returns to the previous room.

Open the toy drawer to find the purple Book. Its four squares take you back to the same tray. Bear's bedroom has a door beside the Book on every tray. A little photograph with a red arrow suggests somewhere else to play. Try tucking away a key in Wind Up. The drawer handle shows a picture of Underneath and the matching picture in the open drawer leads straight there. A child can always ignore it and choose any toy.

| Tray | Left to right, starting at the top |
|---|---|
| Bear · 1–8 and 54 | Pats and spins, blanket peekaboo, contagious yawns, feather tickles, follow my finger, butterfly sneeze, best friends, pocket surprises, Giant Behind the Glass |
| Bubble · 9–16 and 52 | Squishy toys, wind-up key, finger painting, shaking mat, cloud pulls, Two Hands, giant zipper, bubble wand, Flood |
| Gift · 17–24 and 51 | Red button, nesting gifts, hidden workshop, duck world, garden visitors, hat stack, bottomless chest, cheese moon, Animal Factory |
| Music · 25–32 and 49 | Toy orchestra, singing rings, copy my rhythm, walking piano, mixed-up voices, peg music box, bath plug, Glorious Mess, snow globe |
| Train · 33–40 and 50 | Bedtime, jelly mat, train, parade, mobile, travelling Duck, Bonk machine, chain reaction, Pippop Express |
| Make · 41–48 and 53 | Village blocks, marble run, gears, ice cream cart, funny faces, threading beads, watering can, puppet theatre, Everything Machine |

Tap or drag anywhere on the stage. Pause to see a hand demonstrate the gesture. After a pat, a longer pause can reveal the tray, an arrow or the pocket. These hints never move a real toy. On a keyboard, focus the play surface and use Enter or Space for the demonstrated tap or pull. Left and right change toys. With the drawer open, swipe across the pictures or use the arrows to turn a whole tray. Escape closes the drawer or goes home. The same sound control works in every room. Reduced motion follows the system preference.

Playroom gestures never spend, sign or send a move. Toys 37–40 listen to public activity and can also be played during quiet moments. The visiting Duck changes stops every eight blocks within the public roster window. When storage is available, this browser remembers Bear's pats, spins and pocket prize, the peg pattern and the last paint pot. It also saves your animal parts, machine pieces and arrangements from the first eight Make toys. The rhythm game listens to taps only. No microphone or motion sensors are needed.

- **Big Yawn** at `#/play/3` starts with one sleepy pat. Steer the yawn to a friend, pull up a blanket by its heart or tickle a foot. Drag a dream to another pillow. Wait for Bear to snore, then lift the sun to wake everyone.
- **Achoo!** at `#/play/6` starts with a butterfly. Bring it to Bear’s nose, wait for a breath and pull it away. Try that three times. Cover the nose with another finger or catch the flying bubbles.
- **Wind Up** at `#/play/10` lets you tap, hold or turn the key either way. Fill all five stars and watch the crown. Grab Bear in the air and keep winding with your other hand.
- **Red Button** at `#/play/17` lets you race Bear to the button. Hold to puff him up and squeeze him to send the air back. Catch the surprises or try Bear’s little button.
- **Little Gifts** at `#/play/18` opens one layer per tap. Lift the lid for a peek, shake the box or pull either loop of the bow. Hand Bear a prize or a pocket treasure and wait for his thank-you. Squeeze the chicken to start again.
- **Duck World** at `#/play/20` opens with three pats, a long squeeze or a two-finger stretch. Slide Bear or Truck through the spiral to change just that friend. Pass them through again to bring them back. Move the clouds to make it rain ducklings. Pull Duck down or pinch to bring the whole room back.
- **Animal Noises** at `#/play/29` lets you give Duck’s voice to Bear. Drag a bubble to a mouth to trade or onto another bubble to mix. Stretch or squeeze it to change pitch. Brush the row, hold two friends together or tap the bubbles to restore their voices.
- **Music Box** at `#/play/30` plays each coloured peg as it passes the arrows. Tap to add or remove a peg, brush sideways to fill a row, or hold a spot while turning the crank. Stop the barrel with your finger and roll it either way.
- **Snow Globe** at `#/play/32` lets you roll and stack three snowballs, knock the snowman’s head loose and wipe the mist off the glass. Shake up a blizzard to bury Bear. Pat the blinking eyes to let him out.
- **Jelly** at `#/play/34` turns Bear’s landing into Duck’s takeoff. Press deeply to keep them bouncing. Catch a friend, bury a berry or light all three stars to flip the plate. Hold the middle star for a mountain. Sweep across the jelly to split it and pat the gap to join it.
- **Pippop Express** at `#/play/50` starts with a pat on the train. Drag across the window to drive and steer. Another hand can pull the whistle. Choose a picture stop to fly flags on the village, paint together on a copy of the easel or grow the flowers. Pat the engine between the arrows to ride again. A stamp on each picture shows where you played. The train badge returns you to the platform.
- **Animal Factory** at `#/play/51` has four heads, four bodies and four pairs of feet. Tap any part or slide a neighbour out of a window. The old piece waits in the opposite window. Change all three parts for a performance or tap the red triangle whenever you like.
- **Flood** at `#/play/52` starts with a squeeze of a cloud. Pat twice or hold to fill the tank. Push Duck underwater, lift the truck and let go. Pull or tap the red plug and see what falls from the cloud next.
- **Everything Machine** at `#/play/53` sends the smiling marble down a ramp to launch Duck. Give the ride a boost with another pat. Press and hold the drum, spring or bubble blower, then lift to see what happens. Tap or drag the two spares to swap them in. Catch the marble in midair or pull it back from the cup to undo Duck's leap. The blue button reverses the ride.
- **Bear’s bedroom** at `#/play/55` has a lamp that turns the walls into a night sky. Pull the quilt, pat Bear, bring a friend in for a cuddle, tickle them with a butterfly, call the train at the window or bring the picture down for a closer look. The arrows visit just after Night Night.
- **Giant Behind the Glass** at `#/play/54` waits for a tap before peeking out. Pat both paws, together or one at a time, for a hug. Share a toy and see what comes back. Touch the red nose and wipe the mist from the glass. Tap the blue arrow to hide again.
- **Welcome** has a spring-loaded parcel. Rub it back and forth or tap to bring out a toy. Drag a balloon and let it swing, or tap to pop it. Pat Duck before entering Play to invite a bubble visit. Catch a visitor and let go, then change toys to see who comes along.
- **Tickles** lets you pull either of Bear's cheeks or stretch both together. Watch Bear catch the feather, make him laugh, then pat him awake after a nap. In Pocket, shake your finger from side to side to spill stars.
- **Paint** with several fingers. A dot sprouts wings, a loop grows feet and a squiggle wriggles away. Lift a little friend and pat it to hear a sneeze. Visit Show and your picture rolls down behind the puppets for the opening cast. A pat on Duck washes it away, including the scenery. A second pat brings it back until you draw again. The full sheet lasts in this tab until reload. Tap its heart to pin a small copy on Bear’s wall. Tap the thumbnail to retrieve it, Duck to undo, or the filled heart on the matching picture to unpin it.
- **Two Hands** puts Bear and Duck on a stretchy rainbow. Pull one end and a paw takes the other. Bring the ends together for a hug, catch a falling star or pull the clouds apart. In some other rooms two fingers make a thin rainbow between them.
- **Glorious Mess** sits beside Bath at `#/play/49`. Smear jam, flour, paint and ice cream across the glass. Rub the sponge, rinse, pop bubbles or run the squeegee across a splat. A tap also works for each tool. Clean up and watch Bear shake himself dry.
- **The blue pocket** carries one miniature at a time. Tap to collect one, or drag a toy to the stitching. Take it to another room and tap or drag it out. A particular bead keeps its colour and shape even after threading. Try a carrot for Bear, a snail from Garden, ice cream on the train, a flower for Duck or a marble on the piano. The pocket stays tucked away during drawing, bedtime, Two Hands, Show, Glorious Mess and toys 50–55.
- **Catch Duck** tiptoeing away with a little star. Look for a wiggling tail behind the tiny house, Bear's missing crown or a block that walks. The star always comes back. Duck leaves the child's creations alone.
- **Grow** a vegetable, pick it and visit the ice cream cart for a new topping. The colours of a completed bead string turn up on a butterfly in other rooms. Pick a paint pot and look for its colour on the welcome drum.
- **Build** with the blocks. Tap the faces on the village, then drag a piece to move it. A stray pat leaves the tower standing. Pick colours for the caterpillar, string six beads and follow the butterfly with a finger.
- **Show** lets you drag one or more puppets. The red triangle plays back their latest movements. Tap the curtains or the gold star to change casts. The movements last until you leave. If you made an animal, it can appear between Duck and Bear. A chosen cast takes priority. A late guest waits its turn once the show has started. Play on a shelf card puts that toy centre stage at `#/play/show-1` through `#/play/show-22`. Back returns to its card.

On a guest’s Sky card, **Play** brings that kind of animal to the front of the mobile. For example, `#/play/mobile-panda` starts with Panda. The link carries only the species. Returning to Sky in this tab can reopen the same card.

Guests open the Fridge on nine eggs. Tap a shell to open or close it. Arrows and sideways swipes turn through the shelves. On the empty Bonk rug, sweep across the three spring toys and change casts to find all nine animals.

On the Book’s first page, tap a picture row to open a pop-up story. Press the row or the little stage to advance. With reduced motion on, each tap shows one complete pose. Drag on the stage to take over, even halfway through. Swipe on the paper to turn pages. When a little round window appears, try moving the last prop into it. Give the star to the Fridge, let Duck ride the wagon, then send the rock back to Digger. Each story also works by itself.

On the last page a picture brings a toy forward on the ride. Tap the ride to see its card. The little curtain puts that actor in Show. Returning to the Book brings the same card back into view.

### Stories between toys

- **Borrow and return.** Each of the 43 toys with a pocket has a way to play with a guest. Try winding the hidden gears with the key, dangling a charm on the zipper, letting the mouse nibble moon cheese or dropping a bowling ball on Jelly. Borrowed treasures bounce back into the stitching. Gifts that friends accept can stay with them.
- **Take a ride.** Tap a passenger on Train or a treasure Duck is holding to collect it again. If your pocket is full they swap places. Duck can carry the same flower through Duck World, Bath and Duck Trip. The little Train and Pippop Express share a passenger.
- **Carrot ice cream.** Pull a vegetable into the pocket in Grow and give it to the ice cream cart. A cone with that topping pops back into the pocket. Send it on Train. Go straight to Little Gifts and the passenger hops into your pocket. Anything already there can ride back. Offer it to Bear, wait for the thank-you and visit Night Night. Put Bear to bed and look for the same heart on the quilt.
- **Old friends.** Pick a hat and visit Copy Me. Finish a bead string and look at the butterfly in Achoo. A chick you hatched can help with the sprinkles at the cart. A spring animal from Bonk can visit Bonk Machine.
- **Put on a show.** An edited Music Box pattern can play back with the puppets. The footlights follow the peg colours even on mute. Tap to start Parade and see the matching hat plumes answer the same pattern. Perform with one factory animal and make another to put both on stage.
- **Follow a picture.** Drain Flood and watch for Fish at the Bath tap. Send Fish back again. Press a friend deep into Jelly or toss them up and meet their bubble in the Snow Globe. A tap sails it between the treetops.
- **Ice cream for Duck.** Look for a flavour above the striped awning. Tap the picture or drag a scoop up to Duck. Every flavour works. Another hand can feed Bear at the same time.
- **Through the arch.** Bring a marble to Blocks. It rolls through a real opening in the village or bounces along the roofs if there are no arches left.

All these visits are optional and local. Besides the toy choices, an explicit press of the easel heart can keep one picture in this browser (480 × 276 JPEG, up to 65,536 characters). Replacing it overwrites the previous copy. With storage disabled, the picture stays in this tab. No drawing or tap history goes to the network.

See [the playroom rendering and interaction notes](docs/TOY-CRAFT.md) for the visual effects, touch trade-offs and test plan.

## Playing on the Mat

Tap the red star to spin the Mat. Pull it to either side and let go for a bigger turn. Catch the moving Mat with a finger, turn it by hand or pinch to zoom. The four coloured squares open the whole toy box.

Tap a toy to lift it onto its own stand. Pat it again, spin it or use the arrows to visit its neighbours. Toys away with the wagon can still come to the stand. All of this play stays local. Open the nameplate to see the toy’s status and available actions. The blue arrow pages through the tools on a small screen. The minus folds them away and the cross returns to the Mat.

## Browser checks

| Command | What to look for |
|---|---|
| `pnpm smoke:startup` | Cold guest visits, first visible 3D frame, touch response, slow downloads and delayed setup. Set `STARTUP_CPU=1,4` for both local and throttled runs |
| `pnpm smoke:welcome` | Home, Back, new and returning profiles, cancelled holds and club selection with an isolated fixture |
| `pnpm smoke:compact` | Short screens, room changes, rotations, delayed pictures, readable pages and reachable buttons |
| `pnpm smoke:audio` | First tap, touch release, interruptions, mute and late downloads using real sample decoding and simulated audio output |
| `pnpm smoke:sky` | Hanging pets, swiping, both distances, cards, Find, Dice and a trip to the matching mobile on an offline roster |
| `pnpm smoke:homecoming` | Duck’s orders, Jelly to Snow Globe, rolling through an arch, the last toy and bedroom door |
| `pnpm smoke:bedroom` | Lamp, quilt, butterfly, art, familiar friends and train on four screen sizes |
| `pnpm smoke:kept-art` | Explicit picture saving, retrieval, undo, storage failure and two puppets |
| `pnpm smoke:drain` | Fish travelling both ways, solo and shared foam play, reflections and a goodnight pat |
| `pnpm smoke:guest` | Late replies, hatchlings, Bonk animals, 22 carousel pictures, all three stories and the trip back from Show |
| `pnpm smoke:player` | Wind, cancel and replay the Mat, page through all 22 toys, preview away toys, check timers and visit the Fridge with signing disabled |
| `pnpm smoke:graphics` | A missed first download, interrupted paint, rotation, graphics recovery and the paper box with photos blocked and storage full |
| `pnpm smoke:idle` | Ten quiet seconds on the guest welcome screen, Book and shelf, then input, rotation and graphics recovery |
| `pnpm smoke:yawn` | Redirecting a yawn, pillow prank, blanket gestures, dream swaps and sunrise |
| `pnpm smoke:button` | Inflating Bear, catching surprises, second button, two hands and turn-taking |
| `pnpm smoke:gifts` | Shakes, ribbon pulls, wrapping, pocket delivery, the chicken and the egg |
| `pnpm smoke:noises` | Trading, mixing and restoring voices, harmonising, fallback and decoded pitch |
| `pnpm smoke:jelly` | Catching riders, fruit, sustained bouncing, splitting, joining and flipping |
| `pnpm smoke:achoo` | Breaths, interrupted sneezes, nose cover, bubbles and catching the butterfly |
| `pnpm smoke:wind` | Short and full winds, reverse, catching Bear, two hands and cancelled holds |
| `pnpm smoke:ducks` | Individual changes, cloud showers, stretches, pinches and persistent transformations |
| `pnpm smoke:music-box` | Peg strokes, rolling, reversing the crank, two hands and saved patterns |
| `pnpm smoke:snow` | Rolling, stacking, wiping, catching a head, burying Bear and digging him out |
| `pnpm smoke:express` | Ride by touch and keyboard, steer while whistling, paint together, collect stamps and check the saved originals |
| `pnpm smoke:stories` | Both sides of Underneath, five fingers in Garden, muted Piano, Marbles, a delayed puppet and changing casts |
| `pnpm smoke:factory` | All 64 combinations, tap and swipe reversal, local saves and replay |
| `pnpm smoke:flood` | Floating, sinking, emptying, weather changes, cancelling and two hands |
| `pnpm smoke:machine` | Catch and release the marble, launch all three attachments, interrupt and reverse the ride, follow the hand |
| `pnpm smoke:giant` | Invitation, high fives, both kinds of hug, exchanging toys, wiping the glass and hiding |
| `pnpm smoke:friends` | Balloon drags, shaking the parcel, Duck following a flick, two-hand gestures and reduced motion |
| `pnpm smoke:doodles` | Drawing and catching the three creatures, undo, scenery and multi-touch |
| `pnpm smoke:magic` | Two fingers, the helper paw, a hug, a cloud surprise and catching stars |
| `pnpm smoke:mess` | Paint, jam, flour, ice cream, washing, bubbles, interruption and reduced motion |
| `pnpm smoke:mischief` | Catching Duck in three disguises and releasing the two-finger rainbow |
| `pnpm smoke:together` | A crop on both trains, the quilt, Duck’s changing seats, Book and Show round trip and the footlights |
| `pnpm smoke:landings` | Borrowing the key, tumbles, bubbles, Jelly and the Touch and Surprises trays |
| `pnpm smoke:familiar` | Hats, butterfly colours, sailor cap, the Bonk visitor, the quilt and four shared-world toys |
| `pnpm smoke:pocket` | Carrying a keepsake across reloads and between toys, dragging, cancelling and tapping |
| `pnpm smoke:bear` | Touching and stretching the cheeks, sleep, wake, Pocket and returning to a prize |
| `pnpm smoke:keepsakes` | Restoring Make toys, carrying colours and harvests between rooms, malformed or unavailable storage |
| `pnpm smoke:return` | A late download, a deployment with an old tab open, replaced photos, then an offline restart with the HTTP cache cleared |

With WebGL unavailable, the three spring keys form a simpler picture toy. The full 3D interactions need WebGL 2. The game uses drawings while photos are loading. A completely fresh visit still needs the site to be reachable.

On secure production sites, a service worker saves public game files as they load. Returning guests can reopen previously loaded toys if the connection drops and the browser has kept those files. New content and live features still need a connection. Player data, requests to services and responses from other sites stay out of this cache.

Run `pnpm smoke:play` for the Chrome playroom checks. They exercise all 55 scenes with mouse and touch, check phone rotations, rapid switching and reduced motion, and report frame intervals. For a longer sample on a Mac, use `LAB_GPU=1 PLAY_FRAMES=60 pnpm smoke:play`. Emulated phone layouts still use the host computer's GPU.

`pnpm soak:play` loops through the toys in a single guest session, measuring GPU resources, event listeners and frame times. Set `PLAY_ROUNDS` for the number of circuits and `PLAY_DWELL` for milliseconds per toy.

The tray pictures are rendered from the game models. Run `LAB_GPU=1 pnpm play:icons --proof` to inspect the contact sheet in `.smoke/play-icons.png`. Omit `--proof` to refresh the WebP files in `public/play`. Add `--shelf` to render the 22 shelf portraits and the two small strips used by Play and the first Book page.

## Rooms

| Symbol | Room | What it does on the chain |
|---|---|---|
| play triangle | **Play** `#/play/<number>` | 55 toys with no setup or signed actions |
| gift | **Hi** `#/hi` | previews a name and club, then a completed join hold creates a new profile if needed and starts finding a mat (`MsgPlanetExplore`) |
| mat | **Mat** `#/` · `#/mat/<pet>` | Spin the star, lift a toy and open its nameplate for Wake / Nap / Hide / Peek / Hug / Free / Feed / Toss or Bear’s Hop. Find opens a new mat. |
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
