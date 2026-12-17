// Restrict meal type to these exact string values so forms and API payloads stay consistent.
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface Meal {
  _id?: string;
  mealType: MealType;
  foodName: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  loggedDate?: string;
}
