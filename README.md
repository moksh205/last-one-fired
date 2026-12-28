# Last One Fired

A floppy office party game for the browser. Eleven modes, two of them adventures with their own world and look, 27 characters, bots, and online rooms for up to eight friends. Made with React, Vite and Three.js.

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

## Where things are

| Folder | What it does |
| --- | --- |
| `src/ui` | The screens, as React components: menu, mode picker, characters, room, buttons, results |
| `src/styles` | Colors, fonts and layout. `theme.css` holds the palace and night looks |
| `src/assets/fonts` | Letters for the two adventures (free, SIL Open Font License) |
| `src/game/modes` | The rules of each mode, one file each |
| `src/game/people` | Characters, hats, costumes, wall runs and climbing |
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
- **How many hourglasses and smoke bombs you get:** `KIT` in `src/game/modes/trail.js`
- **Colors of the places:** `PLACES` at the bottom of `src/game/world/places.js`
- **Goals needed to win Office Football:** `GOALS` in `src/game/modes/football.js`
- **When overtime starts in Staple Shootout:** `OVERTIME` in `src/game/modes/shoot.js`

## Online rooms

There is no game server to pay for. The person who makes the room runs the round in their browser, and friends connect to it. The free [PeerJS](https://peerjs.com) service introduces the browsers to each other, using the room code.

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
