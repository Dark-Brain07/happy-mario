const ROOT_URL = process.env.VITE_APP_URL || 'https://happy-mario.vercel.app';

export const minikitConfig = {
  accountAssociation: {
    header: "",
    payload: "",
    signature: ""
  },
  miniapp: {
    version: "1",
    name: "Happy Mario",
    subtitle: "Super Platformer Adventure",
    description: "Classic Super Mario-style platformer with blockchain leaderboard on Base Mainnet. Jump, collect coins, defeat enemies, and save your high scores on-chain!",
    screenshotUrls: [
      `${ROOT_URL}/screenshot-portrait.png`,
      `${ROOT_URL}/screenshot-landscape.png`,
      `${ROOT_URL}/screenshot-gameplay.png`
    ],
    iconUrl: `${ROOT_URL}/icon.png`,
    splashImageUrl: `${ROOT_URL}/splash.png`,
    splashBackgroundColor: "#E60012",
    homeUrl: ROOT_URL,
    webhookUrl: `${ROOT_URL}/api/webhook`,
    primaryCategory: "games",
    tags: ["platformer", "mario", "retro", "arcade", "blockchain", "base", "web3", "gaming"],
    heroImageUrl: `${ROOT_URL}/hero-image.png`,
    tagline: "Jump, collect, conquer! 🍄",
    ogTitle: "Happy Mario - Super Platformer on Base",
    ogDescription: "Classic platformer action with blockchain high scores. Collect coins, defeat enemies, reach the flag!",
    ogImageUrl: `${ROOT_URL}/og-image.png`,
  },
} as const;
