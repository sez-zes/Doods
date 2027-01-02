<img src="docs/logo.png" width="140" alt="Doods logo: a yellow speech bubble with two eyes">

# Doods

Talking avatars for the people in a Discord voice channel, shown in OBS.

**The Windows app:** run `Doods-setup.exe`. It has its own window and an icon by the clock, and closing the window leaves the avatars running. Run the installer from this folder the first time and it copies your bot and avatars from `data/`. From then on the app keeps its own copy in `%APPDATA%\live.doods.desktop`.

**Without installing,** in the browser:

1. Double-click `start.bat`. The first start downloads Node.js into this folder. The control page then opens at http://localhost:4747.
2. Choose **Try it without Discord** to check the avatars and OBS first.
3. Follow the steps on the control page to connect your own Discord bot.

Keep the black window open while you stream.

- The bot token is stored in `data/settings.json` on this PC. Don't share that file.
- No audio is saved. `data/log.txt` holds connection messages and sound counts, and is cleared on every start.
- **Create a character** builds one from parts, in a 3D look or as a doodle. **Use my own pictures** turns your art into an avatar.
- **Compananas** lets you assign each monkey, mosquito, or pig to a caller. You can summon up to five of each kind; they react only when their caller says the configured wake word. The multilingual speech model downloads on first use, then recognition runs locally in memory and the caller audio is not saved.
- **Settings** switches between light and dark and changes the theme colour. It never changes the stream.
- Avatars you make are saved in `data/avatars`, one folder each. Copy a folder to another PC to share it.
- Tell everyone in the call that the bot is listening. **Don't listen** on a person's card turns it off for them.

Downloaded this from GitHub? Install [Node.js](https://nodejs.org) 24.17 or newer and run `npm ci --omit=dev` in this folder once, before `start.bat`.

For developers: `npm install`, `npm start`, `npm test` (Node 24.17 or newer).

## Building the Windows app

`desktop/` is a small [Tauri](https://tauri.app) app that runs the same code as `start.bat`. You need Rust and Node.js, then:

1. `node desktop/prepare.mjs` collects the code, packages and Node.js into `desktop/engine/`.
2. `npx @tauri-apps/cli@2 build` makes the installer in `desktop/target/release/bundle/nsis/`.

It can also be built on Linux with `mingw-w64` and `nsis` installed, by adding `--target x86_64-pc-windows-gnu`.
