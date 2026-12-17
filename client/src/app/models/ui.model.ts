// View controls which main screen the user is currently looking at.
export type View = 'dashboard' | 'leaderboard' | 'workouts' | 'nutrition' | 'exercises' | 'profile' | 'admin';

// Dialog controls which modal overlay is currently open.
export type Dialog =
  | 'workout'
  | 'meal'
  | 'aura'
  | 'exerciseDetails'
  | 'workoutDetails'
  | 'deleteWorkout'
  | 'editMeal'
  | 'deleteMeal'
  | 'password'
  | 'createUser'
  | 'adminPassword'
  | 'logout'
  | null;
