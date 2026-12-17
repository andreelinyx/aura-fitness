// One workout contains one or more exercise rows.
export interface WorkoutExercise {
    name: string;
    sets: number;
    reps: number;
    weight: number;
  }
  
  export interface Workout {
    _id?: string;
    name: string;
    duration: number;
    caloriesBurned: number;
    muscleGroup: string;
    isPublic: boolean;
    exercises: WorkoutExercise[];
    createdAt?: string;
  }
  