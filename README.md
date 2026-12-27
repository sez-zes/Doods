# Doods

Talking avatars for the people in a Discord voice channel, shown in OBS.

1. Double-click `start.bat`. The first start downloads Node.js into this folder. The control page then opens at http://localhost:4747.
2. Choose **Try it without Discord** to check the avatars and OBS first.
3. Follow the steps on the control page to connect your own Discord bot.

Keep the black window open while you stream.

- The bot token is stored in `data/settings.json` on this PC. Don't share that file.
- No audio is saved. `data/log.txt` holds connection messages and sound counts, and is cleared on every start.
- **Create a character** builds one from parts, in a 3D look or as a doodle. **Use my own pictures** turns your art into an avatar.
- Avatars you make are saved in `data/avatars`, one folder each. Copy a folder to another PC to share it.
- Tell everyone in the call that the bot is listening. **Don't listen** on a person's card turns it off for them.

Downloaded this from GitHub? Install [Node.js](https://nodejs.org) 24.17 or newer and run `npm ci --omit=dev` in this folder once, before `start.bat`.

For developers: `npm install`, `npm start`, `npm test` (Node 24.17 or newer).
