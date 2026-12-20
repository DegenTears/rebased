# Vesper Strait

An endless 16-bit naval escort. You guide an oil tanker up a rocky strait while a lantern ship ahead clears mines. The channel narrows, the weather changes, and the run lasts as long as the hull does.

Everything in the game is original: pixel art drawn in code, and music and sound effects synthesized in the browser. Nothing is loaded from a server.

## Play

Open `vesper-strait.html` directly. That one file contains the game, the art, and the sound code, so a phone's file browser or a desktop `file://` link plays it with no server and no network.

From this folder, the modular copy also runs on a static server:

```bash
python3 -m http.server 8741
```

Open [http://127.0.0.1:8741](http://127.0.0.1:8741). Use a tall, narrow window, or a phone. The page is a static site, so any static host works. Add it to the home screen for a fullscreen portrait app.

## Controls

- Drag anywhere to steer left and right. The tanker keeps moving forward. There is no joystick and no buttons during a run.
- A mouse drag does the same thing. Arrow keys or A and D steer on a keyboard.
- Tap the title screen to start. Sound starts on that first touch.
- After a wreck, tap to sail again immediately.
- Mute lives only on the title screen and the game-over screen.

## How a run works

- The hull takes three hits. Each hit shakes the screen, buzzes the phone, and gives a short moment of invulnerability.
- The score climbs with distance. A near miss adds 100. A mine the escort destroys adds 50. Pickups add 25. The bonuses float up from the spot where they happened.
- Sonar buoys light up hidden mines for five seconds. Shield crates wrap the tanker and absorb one hit.
- Every 20 seconds the next zone arrives. The strait narrows, mines come faster, and the palette changes: Greenmere, Sand Reef, Night Glass, then Gale Wrack with rain and waves. The cycle repeats and keeps getting harder. The channel stops narrowing once it is still wide enough to pass.
- Fog banks dim the water. Coasts keep a bright rim, and hazards inside the fog are drawn as silhouettes. Hidden mines stay faint rather than invisible. Patrol boats flash a marker at the screen edge before they reach you.
- The careful line up the middle of the channel is always wide enough for the tanker, including the drift of mines and the sweep of patrols. Leaving that line is what gets the hull hit.
- The top five scores are kept in local storage on this device. A new personal best is marked on the wreck screen.

The small heads-up display shows score, distance, three hull pips, the seconds until the next zone, and any sonar or shield that is active.

## Tests

```bash
npm test
```

`test/fairness.js` sails several seeded runs, including a four-minute one, on the guaranteed line at a comfortable steering speed. It checks that the hull is never hit, the channel never closes past its limit, and mines, patrols, fog, hidden mines, pickups, and escort kills all show up.
