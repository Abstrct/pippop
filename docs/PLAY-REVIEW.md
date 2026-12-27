# Pip Pop play review

**Keep all 54 toys. Give the child more chances to recognise what they did.** The box got better at surprising people as it grew. It also got harder to find a favourite again. The best test of whether these rooms belong together is simple. If I make a ridiculous animal, can I take it somewhere and still tell it's mine?

This is a design review based on playing the game, inspecting captures and running browser checks. The rankings are creative judgements. We haven't observed children or teachers using this build.

## What earned its place

1. **Making something and meeting it again.** A squiggle walks off the paper. The same picture hangs behind the puppets. The train takes you through a village you built. That sequence gives the simplest action in the box a long life. The little blue pocket lets a child invent a much shorter version of the same story. Protect the colour, shape and identity of what they chose above everything else.
2. **Friends who answer back.** Pat Bear, wait, pull a cheek. Touch a paw and see the Giant respond. Two Hands even supplies a playmate for a child using one finger. The pause before the answer matters. A feather, a visitor and a helping hand all trying to be funny at once can ruin it.
3. **Flood.** One squeeze, rising water, a duck that fights its way back up. The big red plug lets a child start the joke all over again. It's the best of the five newest toys for making the next experiment obvious. A short pat, a long press and a clumsy drag all deserve an answer.

The welcome parcel remains a good first toy. Resist the urge to put a tour or a list of highlights in front of it.

## Where the magic broke

| Place | What was getting in the way | What changed in this pass |
|---|---|---|
| First visit | Trying New made a local profile. It was hard to get back to the parcel. | Name and club are previews. Home, Escape and browser Back leave a way out. Joining takes a deliberate hold. An unfinished profile can continue. |
| Playroom | The tray pictures and arrows disagreed. For example, the Giant sat beside Pocket but the next arrow jumped straight to Squishy Toys. In short windows controls covered the bottom row. | Arrows, keys and sky colours follow all six trays. Existing links keep their numbers. The drawer reflows around the controls. |
| Bear and the helping hand | A single pat could lead to repeated cheek demonstrations and no invitation to explore. Some gestures pointed to the wrong step of a longer toy. | One cheek demonstration leaves time for the child's reply. The hand can show the tray, then an arrow. The train, cloud, machine, chest, parade and squeaky toys have more specific demonstrations. |
| Pocket | A violet bead could come out red. A carrot could turn into a flower. A ball could become a parcel. | Match the miniature to the thing under that finger, even on a string or in a busy scene. Keep it anchored to the pocket after turning the phone. |
| Factory and Show | A creature could perform at the press, then vanish from the rest of the box. | The three chosen parts can perform together in Show. A chosen cast or a star picked from the shelf keeps priority. A slow download never takes an actor out of a child's hand. |
| Sky and mobile | A chosen animal led to a generic mobile with different faces. | Matching faces hang from the ring. The selected species comes to the front. The card can reopen on return, even from a later page. Only a species travels in the link. |
| Workshop and garden | The flip panel floated above the drum. The garden looked like a flat green board. | The panel has pivots, feet and a stitched Bear face. The garden has layered hills, a sun, flowers and independently movable visitors. |
| Piano and marbles | A swipe could be hard to follow with sound off. A little ball was easy to lose. | Matching notes show the path across the keyboard. Contrasting rims and a short trail make the ball easier to track. Check both with reduced motion as well. |
| Mat, Toys, Sky, Bonk, Fridge and Book | Page arrows changed appearance. The dock could take the entire usable height on a sideways phone. | Shared blue and red page turns, a side dock in short windows and cameras fitted to the space between the controls. Book pictures use familiar toys. |

## Trade-offs worth watching

- **Express** is the richest journey. Reboarding a tiny train after getting absorbed in painting is still a bigger leap than draining the bath. The hand now shows how to get back aboard. Watch for children tapping the big scenery instead.
- **Everything Machine** rewards experimentation, but it asks the child to keep track of several links. Try starting in the middle. A child who repeatedly bounces Duck is already playing successfully. Rewind is a bonus.
- **The player's Mat** remains the busiest screen. The shared rooms have real choices, amounts and consequences. Preserve those distinctions and let a grown-up help with setup. Even after the layout fixes, secondary panels can require scrolling in a very short window.
- **Hints compete with curiosity.** The hand can reveal the pocket and the way out, but a child may simply be watching. Keep those invitations infrequent and immediately interruptible. Avoid adding another animated guide.
- **Duck can steal the wrong thing.** A captured play sequence showed the little star landing directly in front of a freshly picked carrot. The next drag caught Duck and left the pocket empty. I also saw the little house sink through the Jelly floor and cover a prize by the chest. The routine now visits 12 toys with room for the joke, including Bear's missing crown and the walking block.
- **Loading and sound** still depend on the browser and device. The star gives a finger something to do on a cold visit. Judge the time until the actual toy responds separately.

## What the browser checks show

I compared three local production builds with guest data. The first is the earlier startup pass (`f6cb0cb`). The second is the 54-toy build at the start of this review (`b918e34`). The third includes the visual and loading changes in this pass. These are medians of three isolated Chrome visits per cell, alternating build order, at 390 × 844 with a pixel ratio of two. Sound was muted. The slower run used 4× CPU throttling, 200,000 bytes per second download and 100 ms latency. The GPU was still the Mac's GPU.

| Measured interval or transfer | Earlier | Before review | Review build |
|---|---:|---:|---:|
| Welcome visible, local | 291 ms | 291 ms | 291 ms |
| Tickles visible, local direct link | 227 ms | 221 ms | 227 ms |
| Welcome visible, throttled | 2,275 ms | 2,312 ms | 2,283 ms |
| Tickles visible, throttled direct link | 2,305 ms | 2,378 ms | 2,345 ms |
| Play press to Tickles, throttled | 120 ms | 122 ms | 119 ms |
| Tickles resources, direct link, local | 387 KiB | 409 KiB | 310 KiB |

“Visible” is the first sampled animation frame with the opening cover gone and the 3D scene drawing. For the Play press, I allowed the parcel 320 ms on screen, pressed Play and waited for the second animation frame after the play surface became ready. Resources are encoded response bodies observed through half a second after the first tap, excluding the document. No audio timing is implied.

The clear win is transfer size. The drawer can show its three faces using a small strip instead of fetching the entire toy shelf. First-frame differences are too small to call a speedup from three runs. A cold connection still takes over two seconds in this test.

I also checked the cost of the pictures themselves. The first detailed mobile took about 141,000 triangles. Reusing the small animal shapes brought it down to about 72,000 with 50 draw calls, below the original 85,000 at the same call count. The workshop now spends more triangles on the stand but draws the front in 27 calls, down from 78.

### Repeat the checks

Use `pnpm smoke:startup` to check the load path and `pnpm smoke:graphics` for graphics loss and recovery. Use `pnpm smoke:welcome`, `pnpm smoke:compact`, `pnpm smoke:sky`, `pnpm smoke:pocket` and `pnpm smoke:stories` to exercise the joins between rooms. The [browser check list](../README.md#browser-checks) covers the individual toys.

For the longer runs on a Mac with hardware acceleration, use

```sh
LAB_GPU=1 PLAY_FRAMES=45 pnpm smoke:play
LAB_GPU=1 PLAY_ROUNDS=4 PLAY_DWELL=1250 pnpm soak:play
```

Both the 1280 × 800 and 390 × 844 Chrome runs sampled 2,430 frame intervals across 54 toys. The median and 95th percentile were 16.7 ms in each. These samples describe active play after entry. Loading a scene can still cost several frames.

Four continuous trips through the box covered 216 toy visits, alternating orientation, up to five fingers, cancellations and reduced motion. Trips two and four ended on the same toy with 202 geometries, 15 textures, 38 renderer programs and 109 event listeners. The JavaScript heap after collection rose from 20.9 to 22.0 MiB between those visits.

I followed up with ten faster trips before the last change to Duck's visits. Between trips two and ten, the heap grew by about 3.2 MiB. Chrome attributed about 3 MiB of that difference to code. The counts of live graphics buffers and textures, document nodes and listeners ended where they started after warm-up. This is useful evidence for repeated play, with no guarantee about all-day use on a phone.

WebKit on an iPhone SE simulator running iOS 18.1 exercised all 54 toys. A follow-up included eight rotations, 11 pairs of page arrows, a changing Sky roster, a loaded pocket behind the drawer and the factory animal's return to the stage. A headless Mac Firefox run stalled for several seconds on its first audio context, even on a blank test page. That makes it unsuitable for judging real speaker delay here. The shared-room tests used fixtures and made no live moves. Physical phones and assistive technology still need hands-on checks.

## What to watch next

Before adding a seventh tray, run a short play session on a familiar phone with a caregiver present. Offer free play first. Allow the child to stop whenever they want. Use observation notes with no names, audio or video. Ask a teacher separately which moments needed pointing or explanation.

1. Start on the parcel with sound off. Watch what the first three touches do and whether the child repeats a satisfying action.
2. After a favourite emerges, take a trip with the die. See whether the child can find that favourite again. Note which picture or control they try first.
3. Squeeze the cloud and let Duck bob up. Wait. Does the child push Duck down, squeeze again, drain the tank or ask for help?
4. Make a mixed-up animal together. Visit Show without naming the character. Look for pointing, laughter, imitation or an attempt to move it. Silence alone tells us little.
5. Repeat on an older iPhone and an entry-level Android phone with sound on. Try a cold open, background and resume, a sideways turn and a long train ride. Check the first audible tap as well as the picture. Separate device delays from uncertainty about what to touch.

If returning to a favourite proves difficult, try one small visual reminder of the last toy in the drawer. If recognition is easy and the child keeps replaying the same experiment, leave the drawer alone.
