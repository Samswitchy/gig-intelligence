import { origin } from "../../lib/evidence";
import type { ResearchKeyword } from "../../lib/research";
export const keywords: ResearchKeyword[] = [
  {
    source: origin("mock", "Bundled sample"),
    name: "Logo design",
    volume: 12800,
    growth: 24,
    competition: "High",
    trend: [2, 5, 4, 7, 6, 10, 9, 13],
  },
  {
    source: origin("mock", "Bundled sample"),
    name: "AI automation",
    volume: 9600,
    growth: 38,
    competition: "Low",
    trend: [2, 3, 6, 5, 8, 7, 12, 15],
  },
  {
    source: origin("mock", "Bundled sample"),
    name: "Video editing",
    volume: 8400,
    growth: 16,
    competition: "Medium",
    trend: [5, 6, 4, 7, 8, 6, 10, 11],
  },
  {
    source: origin("mock", "Bundled sample"),
    name: "Webflow design",
    volume: 6200,
    growth: 21,
    competition: "Low",
    trend: [2, 5, 6, 5, 9, 7, 9, 12],
  },
  {
    source: origin("mock", "Bundled sample"),
    name: "Brand identity",
    volume: 5100,
    growth: 12,
    competition: "Medium",
    trend: [3, 5, 4, 8, 8, 10, 9, 12],
  },
  {
    source: origin("mock", "Bundled sample"),
    name: "UX audit",
    volume: 3800,
    growth: 19,
    competition: "Low",
    trend: [4, 3, 6, 4, 5, 9, 8, 11],
  },
];
