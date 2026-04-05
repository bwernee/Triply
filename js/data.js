/**
 * Triply — destination catalog & static config
 */
const TRIPLY_CONFIG = {
  PHP_PER_USD: 56.2,
};

const DESTINATIONS = [
  {
    id: "paris",
    name: "Paris",
    country: "France",
    continent: "Europe",
    rating: 4.9,
    budget: "high",
    popularity: "classic",
    image:
      "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=800&q=80",
    tagline: "Art, cafés, and Seine sunsets",
    estUSD: 1850,
    attractions: ["Louvre", "Montmartre", "Versailles"],
  },
  {
    id: "tokyo",
    name: "Tokyo",
    country: "Japan",
    continent: "Asia",
    rating: 4.95,
    budget: "mid",
    popularity: "trending",
    image:
      "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=800&q=80",
    tagline: "Neon nights & tranquil shrines",
    estUSD: 1420,
    attractions: ["Shibuya", "Senso-ji", "teamLab"],
  },
  {
    id: "seoul",
    name: "Seoul",
    country: "South Korea",
    continent: "Asia",
    rating: 4.85,
    budget: "mid",
    popularity: "trending",
    image:
      "https://images.unsplash.com/photo-1517154421773-0529f29ea451?w=800&q=80",
    tagline: "K-culture, markets, palaces",
    estUSD: 1180,
    attractions: ["Gwangjang", "Bukchon", "DMZ tour"],
  },
  {
    id: "newyork",
    name: "New York",
    country: "USA",
    continent: "North America",
    rating: 4.88,
    budget: "high",
    popularity: "classic",
    image:
      "https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?w=800&q=80",
    tagline: "The city that never sleeps",
    estUSD: 2200,
    attractions: ["Central Park", "MET", "Broadway"],
  },
  {
    id: "bali",
    name: "Bali",
    country: "Indonesia",
    continent: "Asia",
    rating: 4.82,
    budget: "low",
    popularity: "trending",
    image:
      "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=800&q=80",
    tagline: "Rice terraces & island calm",
    estUSD: 890,
    attractions: ["Ubud", "Uluwatu", "Nusa Penida"],
  },
  {
    id: "rome",
    name: "Rome",
    country: "Italy",
    continent: "Europe",
    rating: 4.87,
    budget: "mid",
    popularity: "classic",
    image: "assets/rome-colosseum.png",
    tagline: "Ancient layers, modern appetite",
    estUSD: 1350,
    attractions: ["Colosseum", "Vatican", "Trastevere"],
  },
];

const SAMPLE_TOKYO_STEPS = [
  "Morning: Shibuya crossing & Hachiko statue",
  "Lunch: Tsukiji outer market sushi counters",
  "Afternoon: teamLab Borderless experience",
  "Evening: Golden Gai alley bars",
  "Night: Late ramen — Ichiran or local favorite",
];

/** Preset blocks for “Use this template” */
const TEMPLATE_TOKYO_ACTIVITIES = [
  { title: "Shibuya & Harajuku walk", type: "attraction", category: "transport", cost: 15 },
  { title: "Tsukiji outer market", type: "food", category: "food", cost: 45 },
  { title: "teamLab exhibit", type: "attraction", category: "food", cost: 38 },
  { title: "Hotel Shinjuku", type: "attraction", category: "hotel", cost: 140 },
  { title: "Metro day pass", type: "transport", category: "transport", cost: 12 },
  { title: "Ramen crawl — Shinjuku", type: "food", category: "food", cost: 28 },
  { title: "Senso-ji temple", type: "attraction", category: "transport", cost: 10 },
  { title: "Sky tree sunset", type: "attraction", category: "food", cost: 32 },
];

const TEMPLATE_PARIS_ACTIVITIES = [
  { title: "Louvre (timed entry)", type: "attraction", category: "food", cost: 22 },
  { title: "Seine evening cruise", type: "transport", category: "transport", cost: 25 },
  { title: "Le Marais bistro", type: "food", category: "food", cost: 65 },
  { title: "Boutique hotel — 7th", type: "attraction", category: "hotel", cost: 220 },
  { title: "Eiffel summit", type: "attraction", category: "food", cost: 35 },
  { title: "RER + metro week", type: "transport", category: "transport", cost: 30 },
];
