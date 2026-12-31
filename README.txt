ASHFALL   /   Outpost 09
UPDATE: Extract this ZIP beside the existing Ashfall folder and merge
the folders. Replace matching files. Keep your existing music, public
audio files, dependencies and PLAY.bat. Restart the host and refresh
every player browser with Ctrl+F5. This patch contains no audio.

Desktop first-person survival • 1 to 4 players • Private LAN

HOST
Install Node.js 22 or newer. Use the merged game folder. On Windows run
PLAY.bat. On macOS or Linux open a terminal in Ashfall and run node server.js.
Open http://localhost:3000 in Chrome or Edge with hardware acceleration.
The included Three.js and ws files let you play offline. No npm install needed.

FRIENDS
Use the same local network. Open the LAN address printed by the host,
for example http://192.168.1.25:3000, on each computer. Only the host
needs Node.js. If no address appears, use the host's Wi-Fi or Ethernet
IPv4 address. Allow Node.js on private networks if prompted. Guest Wi-Fi
may isolate devices. Use a trusted LAN only. There are no accounts,
encryption or internet matchmaking. Do not forward the port.

Enter a call sign and click Join Squad. Once everyone is in, one player
clicks Start Level. Others click Resume. Late joins are allowed. Escape
releases your mouse while the game continues. Click Resume to aim again.
Keep the host terminal open. Ctrl+C stops the server.

FIELD GUIDE
WASD move, Shift sprint, Space jump, mouse aim. Left click uses the selected slot.
Scroll or press 1–9 to switch. R reloads. Unlimited spare magazines.
1 Pistol, 2 machine gun (hold), 3 shotgun. Head hits do double damage.
4 Pipe bomb attracts nearby infected and detonates after 2.5 seconds.
5 Molotov explodes on landing and burns for eight seconds.
6 Flare lights the area and draws infected for 14 seconds.
7 Turret and 8 wall deploy three metres ahead on clear ground.
If placement fails, move away from cover, players and infected.
9 Medkit restores 60 health. Walk over white supply boxes for 25 HP
and one random equipment charge. A surviving teammate keeps you in
the fight. You return after 12 seconds. A squad wipe resets the run.

Jump onto rocks and amber-striped platforms. Run forward
and press Space shortly before reaching the edge. A jump reaches 1.85 m.
Purple aliens shoot plasma bolts for 11 damage. Green spitters lob acid
for 8 damage and leave a three-second pool that hurts on contact.
Strafe, jump or use cover. Either ranged enemy earns 25 points.

Walkers swarm. Gold bellies explode on death. Pale witches sprint when
disturbed. Green stinkers spread gas. Purple stitchers snare you.
Watch for red runners and low crawlers. 

SAFE HOUSE RUN
Follow the amber arrows on the road through the three gates. The HUD
points toward the next gate, then the safe house. Enter the green door.
Players inside are protected from enemies, gunfire, acid and explosions.
You can leave to help another player. The level ends when every living
player is inside at the same time. A squad wipe resets the run.

Your track loops until the squad arrives. The 10-second intermission
shows your kills and points, your total score and the next track.
Each new town has a different road, gate positions, houses, platforms,
rocks, trees, crates, fire pits and shelter. The squad gets fresh gear.

The top-left kill count is the squad total for this level. The squad
panel shows each player's kills and points across the run. A walker
is worth 10 points, a dog or special zombie 25, and a Warden 250.
Turret and throwable kills count for their owner.

Each song is divided into finite waves. Songs lasting at least 24
seconds include six-second breaks between waves. Reload and build
while the regroup timer runs. Wardens can arrive beyond gate two.
You do not have to kill them to finish the level.
Each Warden has 2,600 HP times the square root of the squad size.
Wardens run at 5.5 m/s at normal tempo. Move outside the red ring
before landing to avoid 38 damage and knockback. Wardens leap more
often below 35% health.

Each player gets one turret placement per level. Supplies cannot grant more turrets.
Turrets have 160 HP, 14 m range and fire 15 damage shots every 0.35
game seconds. Barricades have 300 HP and a shrinking durability strip.
Walkers break them in nine hits. Wardens need only two.

Fog limits visibility to 38 metres by day and 22 at night. Watch the
health bar below your crosshair and listen for impacts. On blast beats
walkers reach 12.04 m/s. Hold Shift to outrun them at 14.90 m/s.
At 160 BPM and above, movement gets up to 38% extra speed on top of
the game tempo. Walking reaches 9.94 m/s. The bonus pauses while snared.
The HUD shows the current movement bonus. Muting keeps the same pace.
The 100 x 100 m arena cycles through daylight and darkness every 140 seconds.

Source in server.js and public/game.js. Dependency licenses included.

MUSIC AND GAME SPEED
The host shuffles the available music. Each level uses one song.
Movement and combat speed range from 0.45x to 1.8x. Players and walkers
get a further boost during fast sections. Track skipping is disabled.
The bar along the top shows your progress toward the far side of town.
If no music files are present the game runs at normal speed in silence.

M toggles music locally. Escape opens the volume slider. Muting preserves
the shared timing. B toggles a full-screen light and dark pulse during fast
passages. It starts off, is limited to two pulses per second, and stays
disabled with reduced motion. Leave it off if sensitive to flashing.
V toggles blood splashes around the edges of your screen on your kills.
These fade automatically and start enabled. Escape opens both settings.

CUSTOM PLAYLIST
Place your own 16-bit PCM WAV tracks (mono or stereo, at least 4 seconds)
in the host's music folder or its subfolders and restart the server.
Standard OGG (Vorbis or Opus) also works without FFmpeg. The host
reads the song duration and the browser detects tempo when it loads.
For unusually long tracks, use a manual timing map.
For MP3, FLAC or M4A, install FFmpeg on the host and make sure
ffmpeg is on PATH. Each browser must support the original audio codec.
The host analyzes the files before startup. Check the terminal for the
number of loaded tracks and any skipped files. Valid custom files
replace the defaults. For example, add songs in one folder,
for example 01 - Opening.wav, 02 - Siege.wav, 03 - Finale.wav.
One track repeats every level. No YouTube connection is required. Only include audio you can
share with everyone on this LAN. Each browser loads the current track
in full, so long files can take time to start. Remove them to restore
the included playlist.

Automatic mode estimates intensity from drum-like attacks in two-second
windows. Dense guitars and syncopated drums can fool it. For exact timing
add a matching file, e.g. 01.json beside 01.wav, containing pairs of
start seconds and BPM in increasing time order, beginning at zero.
Example for a track longer than 40 seconds
[[0,120],[8,200],[16,65],[24,180],[40,120]]
Below 105 BPM slows the game. 140 BPM speeds it up. At 160 or more the full boost and optional pulses kick in.

PERFORMANCE UPDATE
Use F to toggle FPS and internal render resolution during play. Each
player can choose Video in the menu (Esc). Balanced caps the image at
1.44 million pixels. Performance reduces resolution and particle effects.
Native uses the full browser window resolution. All modes use crisp
unfiltered edges without multisample antialiasing.
Movement is smoothed between LAN snapshots. Mouse aim stays immediate.
The music still changes game speed independently of frame rate.

Walkers move at 3.43 m/s at normal tempo.

STORM UPDATE
Zombies route around trees and crates. They favor wounded survivors within
reach while reacting to immediate threats and the existing decoys.
Walkers can gather briefly before rushing. First melee swings have a
short, staggered windup. Built defenses still take damage.

Rain, fire pits, painted signs and scattered junk are visual details.
The fire pits do not hurt players or zombies. Performance mode reduces
rain and flame counts.

HELLHOUNDS UPDATE
Look for a cyan glow and a call sign above each living teammate.
The outline follows the player and fades into the fog. Drifting ground
mist and rain splashes are lighter in Performance mode.

Red-eyed zombie dogs run low to the ground and accelerate near their
target. Listen for their warning when they get close. A bite deals 9 HP.
Aim at the head to deal double damage. Dogs occupy two slots in each group of twenty spawns.
