# Tempo.Chess

Open index.html in a current browser. All game assets and the engine are included. No server, account or installation is needed. For phones that only preview downloaded HTML, open the file in a browser that allows local JavaScript, or serve this folder using VS Code Live Server.

## Play and review

- Pick a bot from Home, then choose White, Black or Random. Pawn is Easy (1 point), Knight is Medium (3 points), Rook is Hard (5 points) and Queen is Grandmaster (9 points). These are relative difficulty names with no assigned Elo or official title. Use **Play a friend** for two players sharing a device. **Global players** is under development.
- For your first lesson, open **Coaches → Bishop → Start lesson**. Bishop highlights a suggested move and explains it. King lets you try first. Ask for a hint to see a suggestion. Both coaches pause on moves graded Mistake or Blunder and let you retry or keep the move. Training uses a fixed Easy Pawn bot.
- **Adaptive** considers up to the last eight rated moves you made in the current game, beginning after four. It nudges move selection or search depth up or down by one step within your chosen level. An up arrow indicates the stronger setting. It resets each game and can be turned off. There is no remote profile.
- Classic games count time used. Timed games count down. Leaving the board for Home or Settings pauses play. **Resume game** picks up the current match. Earlier games can be opened from History.
- Tap a piece and its destination, or drag. Select a promotion piece when prompted. Use **Hint**, **Undo**, **Flip** or the flag to resign.
- Select a move to see the position. **Review** adds an evaluation graph. Click the graph or use the arrows or keyboard left and right keys. Use **Resume game** to continue at the latest position.
- Open **History → Study the Opera Game**. After analysis, select **16. Qb8+** to explore a queen sacrifice. Play the next two half-moves to see the finish.
- Select the colour above the ratings to compare results for White and Black. The evaluation is in pawn equivalents for the leading side. M indicates a forced mate and # means checkmate.
- Use the upload icon by **Moves** to import one PGN game with up to 600 half-moves. The download icon exports the main line. The original annotations and variations are omitted.
- History stores up to 25 games in this browser when local storage is available. Clearing data or moving a file may separate you from the saved games. Export games you want to keep. No servers, tracking or online matchmaking are involved.

## Game modes

On Home, select Bots and open **Game mode**. Choose the format and confirm it, then choose your side and start. **Play a friend** supports every format except Survival on a shared device. Coaches use untimed Classic.

- **Bullet, Blitz and Rapid** give each side 1, 3 or 5, and 10 or 15 minutes respectively. The countdown starts when the board opens. There is no increment. Clocks pause during review, when away from the board or while the tab is hidden. A promotion choice uses your clock. Undo does not refund thinking time.
- **Survival** starts with Pawn. Win to advance through Knight, Rook and Queen. A draw repeats the round. A loss ends the run. Hints and Undo are disabled.
- **Blindfold** shows a five-second preview. Tap the origin and destination squares to move. Follow the move list to track replies. Review reveals the pieces. Hints and destination dots are disabled during play.
- **Chess960** randomizes the mirrored back ranks. Tap your king then its rook to castle. The displayed number identifies one of 960 starts. The engine receives file-based castling rights. Main-line Chess960 PGN import and export include the starting position.

## Player profile

Select the person icon in the header to edit your display name and chess piece avatar. Your local Tempo rating starts at 1,000. It uses completed solo bot games, with higher rewards for beating stronger bots. It has no official Elo calibration. The accuracy chart uses up to 12 games, with move grades weighted from 0 to 100. Piece rankings require three graded moves for that piece. The favorite opening comes from a small built-in list of common starting lines.

Eight achievements track wins, tactics, streaks and special modes. Completed bot game summaries remain after individual replays are removed. Your profile stays in browser storage. Use the same browser and keep the file at the same path for the best chance of retaining older games and settings.

## Practice and streaks

- Open **Practice** for today’s mate in one. Each of the 84 original positions has a single mating move. The selection rotates by local date. Tap Hint once for the piece, then Show move for the solution. Move the piece to finish. You can continue with another puzzle.
- Open **Practice → Missed moves** to revisit your inaccuracies, mistakes and blunders from saved games. For pass-and-play, both sides are included. Imports and the demo stay out of this list. Unsolved positions appear first. Try the engine’s suggested move or deliver immediate checkmate.
- In **Review**, select a move marked Inaccuracy, Mistake or Blunder and choose **Retry position**. Back to review takes you to the same point in the game. Training leaves the game record intact.
- The flame opens your last seven days, current streak, best and total active days. Finish a game, solve a puzzle or correct a missed move to earn one star that day. Resignation counts after eight half-moves. Complete an activity on consecutive local days to grow your streak. Missing a full day ends the current run. Your personal best stays saved.
- The intro plays every time you open or refresh Tempo.Chess. Choose **Skip** or press Escape. Replay it from **Settings → Motion → Replay intro**. With reduced motion enabled, the automatic intro briefly shows the star logo without animation. Clearing storage, changing the file path, using another browser or switching devices may give you a fresh start. Private or restricted sessions can lose progress. Keep the filename and location unchanged when replacing a previous copy.

## Personalize Tempo

Open the gear icon to access Settings. Preferences are saved locally where browser storage is available.

- **Board** offers Iris, Moss, Clay, Fjord, Rose, Black Hole, Japanese Midnight, Royal Marble, Deep Ocean and Eclipse. Leave board colors on Auto to match the theme or choose a fixed palette and surface.
- **Pieces** lets you combine four pawn silhouettes with four piece styles and three sizes.
- **Motion** controls move effects, speed and the theme change. Tap any of the six cinematic effect names for a preview. Turn off Cinematic effects to keep only ordinary piece movement. The knight shatters by default. Select Fade or Off for quieter transitions. Device reduced-motion settings take priority.
- **Sound** includes a master switch and four volume sliders. The browser synthesizes the sounds after your first tap or keypress. Use the Move, Capture, Tick and Win buttons to preview them. Ticking begins with ten seconds left.
- **Game** controls adaptation, legal destinations, coordinates and rating badges. The board preview shows a sample opening. Use **Test move** to replay the knight move.

## How the coach works

Tempo uses independent, approximate labels. For ratings, Stockfish 19 Lite searches three candidate lines up to depth 10 or 48,000 nodes per position. The app compares the played move and top continuation using the same search when possible and also checks the resulting position. It compresses large advantages before grading differences and checks forced mates separately. A top move that offers a significant piece sacrifice while retaining a sound position can earn Brilliant. This tests immediate captures and recaptures, so subtle sacrifices may be missed. A quick search may overlook tactics or differ from deeper analysis.

Queen separately searches one line up to depth 13–15 depending on adaptation. A node budget limits work on each turn.

If WebAssembly or workers are disabled, Tempo uses a much weaker material and reply estimate. Settings identifies that mode as **Basic engine**. Brilliant is disabled in that mode.

## Edit

- index.html contains the page and connects the stylesheet and scripts.
- style.css contains the responsive layouts, themes and animations.
- app.js handles moves, review, PGN and local storage.
- home.js handles navigation and game setup. training.js handles bots, coaching and retries. studio.js controls customization, animation and theme transitions.
- universe.js animates the opening and draws the night sky. sculpture.js creates all six models. Browsers without WebGL 2 use a local software projection with lighter animation.
- practice.js handles streaks, practice and personal training. tactics.js stores the positions.
- modes.js handles time controls, Survival, Blindfold and Chess960. profile.js handles player summaries. scenes.js draws the theme backgrounds. cinema.js and audio.js provide animation and sound.
- engine.js runs the worker and grades moves. art.js and icons.js provide the SVG artwork.
- engine-data.js is generated from the engine binaries and license files. Keep it beside index.html for direct local play.
- To rebuild the single file after edits, run `python rebuild.py` from this folder with Python 3. It writes Tempo.html one level above the folder.

## Open-source components

Tempo is distributed under GNU GPL version 3, without warranty. See lib/GPL.txt and the licenses in lib and fonts.

- [Stockfish.js v19.0.2](https://github.com/nmrugg/stockfish.js/tree/v19.0.2), unmodified Lite single-threaded worker and WebAssembly build, GPLv3. The matching engine source and build instructions are in lib/engine-source.zip. The Lite network by Chris Bao is included as lib/nn-61e7af4bb97d.nnue. To rebuild the engine, use the upstream README's Emscripten setup and run `node build.js --lite --single-threaded` in the extracted engine source tree with the network in src.
- [chess.js 1.4.0](https://github.com/jhlywa/chess.js), BSD-2-Clause, bundled as lib/rules.js.
- [Lucide](https://lucide.dev) icons, ISC with Feather attribution. Manrope and Outfit fonts are distributed under the SIL Open Font License.

- [Three.js r180](https://github.com/mrdoob/three.js/tree/r180) uses the MIT license in lib/three-license.txt. A browser-ready bundle is included. To rebuild it, install three@0.180.0 and esbuild using npm in this folder, then run `npx esbuild src/three.js --bundle --minify --format=iife --global-name=Orbit3D --outfile=lib/three.js` before rebuilding the HTML.

- [chessops 0.15.0](https://github.com/niklasf/chessops) by Niklas Fiekas, GPL v3 or later, supports Chess960 with @badrap/result 0.3.1. Sources are in lib/chessops-source.zip. To rebuild the adapter, install chessops@0.15.0, @badrap/result@0.3.1 and esbuild in this folder, then run `npx esbuild src/variant.js --bundle --global-name=Variant --outfile=lib/variant.js` before rebuilding the HTML.
