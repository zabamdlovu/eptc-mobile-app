import { Ionicons } from "@expo/vector-icons";

export type Package = {
  packageId: number;
  name: string;
  type: string;
  validity: string;
  volume: string;
  category: string;
  speed: string;
  price: number;
  icon: keyof typeof Ionicons.glyphMap;
  qty?: number; // only in cart
};

/**
 * Convert raw JSON from server into a valid Package[]
 * Ensures keys exist so UI doesn't crash.
 */
export function normalizePackages(data: any[]): Package[] {
  if (!Array.isArray(data)) return [];

  return data
    .map((p) => {
      const id = Number(p.id ?? 0);
      const price = Number(p.price ?? 0)/100;

      // Determine category based on ID or type
      let category: "popular" | "home" | "business" = "popular";
      if (id >= 82000 && id < 83000) category = "home";
      if (id >= 83000) category = "business";

      // Derive speed from name or use volume
      const speedMatch = String(p.name).match(/(\d+)\s?Mbps/i);
      const speed = speedMatch ? `${speedMatch[1]} Mbps` : String(p.volume ?? "5 Mb/s");

      // Choose icon by category
      let icon: keyof typeof Ionicons.glyphMap = "planet-outline";
      if (category === "home") icon = "home-outline";
      if (category === "business") icon = "briefcase-outline";

      return {
        packageId: id,
        name: String(p.name ?? ""),
        type: String(p.type ?? "Data"),
        validity: String(p.validity ?? "M"),
        volume: String(p.volume ?? "0 GB"),
        category,
        speed,
        price,
        icon,
      };
    })
    .filter((p) => p.packageId && p.name);
}
