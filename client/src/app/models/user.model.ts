// This interface matches the user data the backend sends to Angular.
export interface User {
    _id?: string;
    id?: string;
    username: string;
    email: string;
    fullName?: string;
    role?: string;
    auraPoints: number;
    heightCm?: number;
    weightKg?: number;
    goalWeightKg?: number;
    unitSystem?: 'metric' | 'imperial';
    age?: number;
    sex?: string;
    profileImageUrl?: string;
    profileVisibility?: 'private' | 'public';
    isEnabled?: boolean;
  }
  