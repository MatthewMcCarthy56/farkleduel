import type { DiceTier, PowerUpId } from "./game";

export interface ShopItem {
  id: string;
  name: string;
  description: string;
  type: "dice" | "powerup";
  itemId: DiceTier | PowerUpId;
  cost: number;
  imageUrl?: string;
}

export const DICE_SHOP_ITEMS: ShopItem[] = [
  {
    id: "shop_lucky_die",
    name: "Lucky Die",
    description: "+10% chance of rolling 1s and 5s",
    type: "dice",
    itemId: "lucky",
    cost: 500,
  },
  {
    id: "shop_weighted_die",
    name: "Weighted Die",
    description: "Reroll any one die once per turn",
    type: "dice",
    itemId: "weighted",
    cost: 1200,
  },
  {
    id: "shop_exploding_die",
    name: "Exploding Die",
    description: "Rolling a 6 triggers an extra roll of that die",
    type: "dice",
    itemId: "exploding",
    cost: 2500,
  },
  {
    id: "shop_wild_die",
    name: "Wild Die",
    description: "Can be declared any face after rolling",
    type: "dice",
    itemId: "wild",
    cost: 5000,
  },
];

export const POWERUP_SHOP_ITEMS: ShopItem[] = [
  {
    id: "shop_insurance",
    name: "Insurance",
    description: "Avoid one bust per game",
    type: "powerup",
    itemId: "insurance",
    cost: 300,
  },
  {
    id: "shop_hot_streak",
    name: "Hot Streak",
    description: "Double your points for one roll",
    type: "powerup",
    itemId: "hot_streak",
    cost: 400,
  },
  {
    id: "shop_sabotage",
    name: "Sabotage",
    description: "Force opponent to re-roll one die on their next roll",
    type: "powerup",
    itemId: "sabotage",
    cost: 450,
  },
  {
    id: "shop_second_chance",
    name: "Second Chance",
    description: "Re-roll all non-scoring dice one extra time after a bust",
    type: "powerup",
    itemId: "second_chance",
    cost: 600,
  },
];
