# Last One Fired

A floppy office party game for the browser. Fifteen modes include Inbox Panic, the rotating Full Shift knockout, a team shooter, two adventures and two open cities. Play with bots or bring up to eight players into an online room. Made with React, Vite and Three.js.

## Put it online

1. Upload everything in this folder to a GitHub repository.
2. On Vercel choose **Add New**, then **Project**, and import the repository.
3. Press **Deploy**. Vercel reads `vercel.json` and does the rest.

Every time you upload a changed file to GitHub, Vercel updates the site.

## Run it on your computer

You need [Node.js](https://nodejs.org) 20.19 or newer.

```
npm install
npm run dev
```

Then open the address it shows. `npm run build` makes the finished site in the `dist` folder. To put the game on itch.io, zip what is inside `dist`.

## Install and play offline

Open the deployed HTTPS game and choose **Install game**. On iPhone, Safari's **Share → Add to Home Screen** opens the same app from your home screen. Wait for **Ready for offline solo play** before going offline. You can test the offline build on your computer with `npm run build` followed by `npm run preview`.

## Where things are

| Folder | What it does |
| --- | --- |
| `src/ui` | The screens, as React components: menu, mode picker, characters, room, buttons, results |
| `src/styles` | Colors, fonts and layout. `theme.css` holds the palace and night looks, `city.css` the open cities, `squad.css` Shift Wars |
| `src/assets/fonts` | Letters for the adventures and the open cities (free, SIL Open Font License) |
| `src/game/modes` | The rules of each mode, one file each |
| `src/game/squad` | Shift Wars: the map, weapons, powers, your hands and the computer players |
| `src/game/city` | The two open cities: buildings, streets, cars, people and the list of missions |
| `src/game/people` | Characters, hats, costumes, capes, wall runs, climbing and swinging |
| `src/game/world` | Places, furniture, the race course and the two adventure courses |
| `src/game/net` | Online rooms |
| `src/relay.js` | The free relay |
| `src/game/core` | Saving, sound, controls and the 3D stage |
| `src/game/bots.js` | How the bots think |
| `src/game/match.js` | A round from start to finish |

## Easy things to change

- **A character's colors or price:** `src/game/people/characters.js`
- **Mode names and texts:** `src/game/modes/index.js`
- **Names, titles and jokes in Sand Palace and Night Rooftops:** `src/game/core/theme.js`
- **Weapons, prices and damage in Shift Wars:** `src/game/squad/guns.js`
- **Rounds to win and all times in Shift Wars:** the first lines of `src/game/modes/squad.js`
- **The map of Shift Wars:** the letters at the top of `src/game/squad/map.js`
- **Missions, rewards and what people say in the open cities:** `src/game/city/book.js`
- **How fast you run, climb and fall in the open cities:** `FEEL` in `src/game/people/hero.js`
- **How the camera turns:** `src/game/core/orbit.js`
- **Who you watch after you are out:** `src/game/spectate.js`
- **How many hourglasses and smoke bombs you get:** `KIT` in `src/game/modes/trail.js`
- **Colors of the places:** `PLACES` at the bottom of `src/game/world/places.js`
- **Goals needed to win Office Football:** `GOALS` in `src/game/modes/football.js`
- **When overtime starts in Staple Shootout:** `OVERTIME` in `src/game/modes/shoot.js`

## Shift Wars

A first-person team shooter, 4 against 4. One team sets a giant alarm clock at A or B, the other team turns it off. You buy gear before each round, the teams switch sides after four rounds, and five rounds win. In a room, friends play together against the bots, or against each other. New friends take over a bot in the middle of a match, and a bot goes on for somebody who leaves.

The host's browser decides every hit. It looks at where people were on the shooter's screen, so a slow connection stays fair.

## The open cities

Hero City and Golden City have no rounds. You go where you like, start missions, stop crimes and climb towers to open the map. What you find is saved in your browser, for each player. In a room everybody is in the same city, does missions together, and new friends can walk in at any time.

## Online rooms

There is no game server to pay for. The person who makes the room runs the round in their browser, and friends connect to it. The free [PeerJS](https://peerjs.com) service introduces the browsers to each other, using the room code.

If the host leaves, the game does not stop. The next friend becomes the host, the round goes on where it was, and the room code stays the same (`src/game/net/handover.js`).

### Play with friends on different internet

On the same Wi-Fi, browsers can connect directly. From another home or on mobile data they usually can't, so the game needs a relay in the middle. It is free and needs no bank card:

1. Make a free account at [dashboard.metered.ca/signup](https://dashboard.metered.ca/signup?tool=turnserver) and give your app a name.
2. Open **TURN Server**, then **Credentials**, and press **Create Credential** (some accounts show **Add Credential**).
3. On the new row press **Get Credential**, then **Show ICE Servers Array**, and copy all of it.
4. Open `src/relay.js` and paste it over the line `const iceServers = [];`. Save.
5. Upload the change to GitHub and wait for Vercel to finish.

To check it, press **Play with friends** in the game. The line at the bottom should say "Friends can join from any internet."

This block is made for web pages: every player's browser gets it. Never put the **Secret Key** in the project. If the free relay traffic for the month runs out, rooms go back to working mostly on the same Wi-Fi.

People in a room can see each other's internet address, so share codes only with people you know.

This game was made with AI help.
