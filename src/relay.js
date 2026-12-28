// The free relay. It carries the game between friends who are on different internet. README.md has the steps.
const iceServers = [
  {
    urls: "stun:stun.relay.metered.ca:80",
  },
  {
    urls: "turn:global.relay.metered.ca:80",
    username: "5d1b130e9a4d4a875d424378",
    credential: "7KPPDo0OmbehgDov",
  },
  {
    urls: "turn:global.relay.metered.ca:80?transport=tcp",
    username: "5d1b130e9a4d4a875d424378",
    credential: "7KPPDo0OmbehgDov",
  },
  {
    urls: "turn:global.relay.metered.ca:443",
    username: "5d1b130e9a4d4a875d424378",
    credential: "7KPPDo0OmbehgDov",
  },
  {
    urls: "turns:global.relay.metered.ca:443?transport=tcp",
    username: "5d1b130e9a4d4a875d424378",
    credential: "7KPPDo0OmbehgDov",
  },
];

export default iceServers;
