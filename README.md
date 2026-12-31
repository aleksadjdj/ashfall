# Ashfall | Friends-only online build

Extract the archive and upload its contents to a private GitHub repository. Keep package.json at the repository root.

On Render, create one Node Web Service from the repository. Choose Frankfurt for a squad near Serbia. Use npm install for the build and npm start for the start command. Set GAME_PASSWORD in the service environment to a long, unique password and deploy. The optional health check path is /health.

Share the HTTPS address and password privately. Players enter the password, enter a call sign, and join. One player starts the level. The others click Resume. One instance supports one squad of four. Refresh and sign in again after a server restart. All game state lives in memory.

This build expects HTTPS termination at the host. Keep the LAN build for local play. No music is included. Without audio the game uses a steady speed. Only include audio that you have permission to share with players. Use the music directory for custom OGG Vorbis, OGG Opus or 16-bit PCM WAV files.

Do not commit passwords or .env files.
