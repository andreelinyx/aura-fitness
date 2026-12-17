export interface Exercise {
  _id?: string;
  name: string;
  muscleGroup?: string;
  equipment?: string;
  instructions?: string[];
  imageUrl?: string;
}

export interface ExerciseImportResponse {
  source?: string;
  warning?: string;
  exercises: Exercise[];
}
