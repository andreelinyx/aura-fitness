// This is the normalized food shape the frontend uses after USDA results are mapped by the backend.
export interface FoodItem {
    externalId?: string;
    foodName: string;
    brandName?: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  }
  