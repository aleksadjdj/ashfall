# Ashfall | Friends-only online build

Extract the archive and upload its contents to a private GitHub repository. Keep package.json at the repository root.

On Render, create one Node Web Service from the repository. Choose Frankfurt for a squad near Serbia. Use npm install for the build and npm start for the start command. Set GAME_PASSWORD in the service environment to a long, unique password and deploy. The optional health check path is /health.

Share the HTTPS address and password privately. Players enter the password, enter a call sign, and join. One player starts the level. The others click Resume. One instance supports one squad of four. Refresh and sign in again after a server restart. All game state lives in memory.

This build expects HTTPS termination at the host. Keep the LAN build for local play. No music is included. Without audio the game uses a steady speed. Only include audio that you have permission to share with players. Use the music directory for custom OGG Vorbis, OGG Opus or 16-bit PCM WAV files.

Do not commit passwords or .env files.

The first wave starts after five seconds. Later waves start when a track enters a blast section (tempo cue of 160 or higher).
A three-second cooldown prevents rapid repeat triggers. The host gives
each wave up to eight seconds to spawn, subject to the live enemy limit.
Tracks with no blast cues and silent games use timed waves. Living enemies
keep fighting across breaks and song loops. Wardens arrive after crossing
the second landmark.

G toggles diagnostics. Tempo is the game's estimated intensity cue.
Debuff durations use game seconds and follow the speed multiplier.
Walkers slow you by 30% for two seconds. Spit poisons you for five
seconds at 2 HP per second. Dogs cause bleeding. Crawlers prevent
jumping and slow you. Runners and gas disable sprint. Alien shock
slows firing. Explosions slow reloading. Witches halve healing.
Stitchers snare and Wardens stagger. Repeat hits refresh the timer.
The strongest movement penalty wins. Shelter clears all effects.

See CHANGELOG.md for the Rescue update. Press G for live enemy counts and E to help up a knocked-down teammate within 3 m. B toggles the white and black pulse.
