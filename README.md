# Last One Fired

A floppy office party game for the browser. Seven modes, 27 characters, bots, and online rooms for up to eight friends. Made with React, Vite and Three.js.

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
| `src/styles` | Colors, fonts and layout |
| `src/game/modes` | The rules of each mode, one file each |
| `src/game/people` | Characters, hats and how a floppy body moves |
| `src/game/world` | Places, furniture and the race course |
| `src/game/net` | Online rooms |
| `src/game/core` | Saving, sound, controls and the 3D stage |
| `src/game/bots.js` | How the bots think |
| `src/game/match.js` | A round from start to finish |

## Easy things to change

- **A character's colors or price:** `src/game/people/characters.js`
- **Mode names and texts:** `src/game/modes/index.js`
- **Colors of the places:** `PLACES` at the bottom of `src/game/world/places.js`
- **Goals needed to win Office Football:** `GOALS` in `src/game/modes/football.js`

- **When overtime starts in Staple Shootout:** `OVERTIME` in `src/game/modes/shoot.js`

## Online rooms

There is no game server to pay for. The person who makes the room runs the round in their browser, and friends connect to it directly. The free [PeerJS](https://peerjs.com) service only introduces the browsers to each other, using the room code. People in a room can see each other's internet address, so share codes only with people you know.

This game was made with AI help.
