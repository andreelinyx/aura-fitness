import { CommonModule } from '@angular/common'; //for features like @if, @for
import { Component, ViewEncapsulation, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms'; //for two-way binding
import { Exercise } from './models/exercise.model';
import { FoodItem } from './models/food-item.model';
import { Meal, MealType } from './models/meal.model';
import { Dialog, View } from './models/ui.model';
import { User } from './models/user.model';
import { Workout } from './models/workout.model';
import { AdminComponent } from './pages/admin/admin.component';
import { LeaderboardComponent } from './pages/leaderboard/leaderboard.component';
import { ProfileComponent } from './pages/profile/profile.component';
import { AuthService } from './services/auth.service';
import { ExerciseService } from './services/exercise.service';
import { MealService } from './services/meal.service';
import { NutritionService } from './services/nutrition.service';
import { WorkoutService } from './services/workout.service';

//localStorage key so app remembers which tab user was on
const ACTIVE_VIEW_STORAGE_KEY = 'aura_active_view'; 

@Component({
  selector: 'app-root',
  imports: [CommonModule, FormsModule, LeaderboardComponent, ProfileComponent, AdminComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
  encapsulation: ViewEncapsulation.None
})
export class App {
  private readonly authService = inject(AuthService);
  private readonly workoutService = inject(WorkoutService);
  private readonly mealService = inject(MealService);
  private readonly exerciseService = inject(ExerciseService);
  private readonly nutritionService = inject(NutritionService);

  //when a signal changes, Angular updates the template
  readonly user = signal<User | null>(null);
  readonly workouts = signal<Workout[]>([]);
  readonly meals = signal<Meal[]>([]);
  readonly exercises = signal<Exercise[]>([]);
  readonly workoutExerciseResults = signal<Exercise[]>([]);
  readonly foodResults = signal<FoodItem[]>([]);
  readonly busy = signal(false);
  readonly message = signal('');
  readonly authMode = signal<'login' | 'register'>('login');
  readonly activeView = signal<View>('dashboard');
  readonly dialog = signal<Dialog>(null);
  readonly selectedWorkout = signal<Workout | null>(null);
  readonly selectedMeal = signal<Meal | null>(null);
  readonly selectedExercise = signal<Exercise | null>(null);
  readonly accountMenuOpen = signal(false);
  readonly activeExerciseRowIndex = signal(0);
  readonly workoutCaloriesAuto = signal(true);

  readonly credentials = {
    username: '',
    email: '',
    password: '',
    fullName: ''
  };

  readonly workoutForm: Workout = {
    name: '',
    duration: 45,
    caloriesBurned: 250,
    muscleGroup: '',
    isPublic: false,
    exercises: [{ name: '', sets: 3, reps: 10, weight: 0 }]
  };

  readonly mealForm: Meal = {
    mealType: 'breakfast',
    foodName: '',
    calories: 350,
    protein: 20,
    carbs: 40,
    fat: 10
  };

  //search/filter state for exercise search, nutrition search, and workout table filters
  readonly exerciseSearch = signal('');
  readonly nutritionSearch = signal('');
  readonly workoutPrivacyFilter = signal('');
  readonly workoutSort = signal('createdAt');

  //computed signals
  readonly totalCaloriesIn = computed(() =>
    this.meals().reduce((sum, meal) => sum + Number(meal.calories || 0), 0)
  );

  readonly totalCaloriesOut = computed(() =>
    this.workouts().reduce((sum, workout) => sum + Number(workout.caloriesBurned || 0), 0)
  );

  readonly totalProtein = computed(() =>
    this.meals().reduce((sum, meal) => sum + Number(meal.protein || 0), 0)
  );

  readonly totalCarbs = computed(() =>
    this.meals().reduce((sum, meal) => sum + Number(meal.carbs || 0), 0)
  );

  readonly totalFat = computed(() =>
    this.meals().reduce((sum, meal) => sum + Number(meal.fat || 0), 0)
  );

  //creates CSS conic-gradient used for the macro donut chart in the dashboard
  readonly macroChartStyle = computed(() => {
    const protein = this.totalProtein();
    const carbs = this.totalCarbs();
    const fat = this.totalFat();
    const total = protein + carbs + fat;

    if (total <= 0) {
      return 'conic-gradient(#ece7df 0deg 360deg)';
    }

    const proteinDeg = (protein / total) * 360;
    const carbsDeg = (carbs / total) * 360;
    const fatDeg = 360 - proteinDeg - carbsDeg;

    return `conic-gradient(
      #6d5df6 0deg ${proteinDeg}deg,
      #ff8080 ${proteinDeg}deg ${proteinDeg + carbsDeg}deg,
      #40c7d9 ${proteinDeg + carbsDeg}deg ${proteinDeg + carbsDeg + fatDeg}deg
    )`;
  });

  readonly latestWorkout = computed(() => this.workouts()[0] || null);

  //builds last 7 days of workout calories to draw vertical bars
  readonly weeklyProgressBars = computed(() => {
    const workouts = this.workouts();
    const today = new Date();
    const labels = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    const days = [];

    for (let offset = 6; offset >= 0; offset -= 1) {
      const date = new Date(today);
      date.setHours(0, 0, 0, 0);
      date.setDate(today.getDate() - offset);

      const total = workouts
        .filter((workout) => {
          if (!workout.createdAt) return false;
          const workoutDate = new Date(workout.createdAt);
          return workoutDate.toDateString() === date.toDateString();
        })
        .reduce((sum, workout) => sum + Number(workout.caloriesBurned || 0), 0);

      days.push({
        label: labels[date.getDay()],
        value: total
      });
    }

    const max = Math.max(...days.map((day) => day.value), 0);

    return days.map((day) => ({
      ...day,
      height: max > 0 ? Math.max(12, Math.round((day.value / max) * 100)) : 12
    }));
  });

  readonly weeklyChartTicks = computed(() => {
    const max = Math.max(...this.weeklyProgressBars().map((day) => day.value), 0);

    if (max <= 0) {
      return [0, 100, 200, 300].reverse();
    }

    const roundedMax = Math.ceil(max / 50) * 50;
    const step = Math.max(roundedMax / 3, 1);

    return [roundedMax, step * 2, step, 0].map((value) => Math.round(value));
  });

  readonly weeklyCaloriesBurned = computed(() =>
    this.weeklyProgressBars().reduce((sum, day) => sum + day.value, 0)
  );

  //convert profile values for metric vs imperial preference
  readonly displayWeightUnit = computed(() =>
    this.currentUnitSystem() === 'imperial' ? 'lb' : 'kg'
  );

  readonly displayHeightUnit = computed(() =>
    this.currentUnitSystem() === 'imperial' ? 'in' : 'cm'
  );

  readonly currentWeightDisplay = computed(() => {
    const weightKg = this.user()?.weightKg || 0;
    return this.currentUnitSystem() === 'imperial'
      ? `${this.formatNumber(this.kgToLb(weightKg))} lb`
      : `${this.formatNumber(weightKg)} kg`;
  });

  readonly goalWeightDisplay = computed(() => {
    const goalWeightKg = this.user()?.goalWeightKg || 0;
    return this.currentUnitSystem() === 'imperial'
      ? `${this.formatNumber(this.kgToLb(goalWeightKg))} lb`
      : `${this.formatNumber(goalWeightKg)} kg`;
  });

  readonly goalWeightProgress = computed(() => {
    const currentWeightKg = this.user()?.weightKg || 0;
    const goalWeightKg = this.user()?.goalWeightKg || 0;

    if (currentWeightKg <= 0 || goalWeightKg <= 0) {
      return 0;
    }

    const gap = Math.abs(currentWeightKg - goalWeightKg);
    const baseline = Math.max(currentWeightKg, goalWeightKg, 1);
    return Math.max(0, Math.min(100, Math.round((1 - gap / baseline) * 100)));
  });

  readonly goalWeightStatus = computed(() => {
    const currentWeightKg = this.user()?.weightKg || 0;
    const goalWeightKg = this.user()?.goalWeightKg || 0;

    if (currentWeightKg <= 0 || goalWeightKg <= 0) {
      return 'Add current and goal weight to track progress';
    }

    const differenceKg = Math.abs(currentWeightKg - goalWeightKg);
    if (differenceKg < 0.1) {
      return 'Goal reached';
    }

    const difference = this.currentUnitSystem() === 'imperial'
      ? `${this.formatNumber(this.kgToLb(differenceKg))} lb`
      : `${this.formatNumber(differenceKg)} kg`;

    return `${difference} to goal`;
  });

  //user's tier logic
  readonly auraTier = computed(() => {
    const points = this.user()?.auraPoints || 0;
    if (points >= 1500) return 'Titanium';
    if (points >= 1000) return 'Iron';
    if (points >= 500) return 'Silver';
    if (points >= 250) return 'Bronze';
    return 'Novice';
  });

  readonly auraProgress = computed(() => {
    const points = this.user()?.auraPoints || 0;
    const tiers = [0, 250, 500, 1000, 1500];
    const floor = tiers.filter((tier) => points >= tier).pop() || 0;
    const next = tiers.find((tier) => tier > points) || 1500;
    return Math.min(100, Math.round(((points - floor) / Math.max(next - floor, 1)) * 100));
  });

  //when app starts check whether browser has valid cookie
  constructor() {
    this.loadSession();
  }

  //calls /auth/me through AuthService to log user in and load dashboard data
  loadSession(): void {
    this.authService.me().subscribe({
      next: (user) => {
        this.setCurrentUser(user);
        this.restoreActiveView(user);
        this.loadDashboard();
      },
      error: () => this.message.set('Sign in or create an account to start tracking.')
    });
  }

  //handles login and register
  submitAuth(): void {
    this.busy.set(true);
    this.message.set('');

    const endpoint = this.authMode() === 'login' ? 'login' : 'register';
    const payload = this.authMode() === 'login'
      ? { username: this.credentials.username, password: this.credentials.password }
      : this.credentials;

    const request = endpoint === 'login'
      ? this.authService.login(payload as { username: string; password: string })
      : this.authService.register(payload as { username: string; email: string; password: string; fullName: string });

    request.subscribe({
      next: () => {
        if (this.authMode() === 'register') {
          this.authMode.set('login');
          this.message.set('Account created. Sign in with your new credentials.');
          this.busy.set(false);
          return;
        }

        this.loadSession();
        this.busy.set(false);
      },
      error: (error) => {
        this.message.set(error.error?.error || 'Authentication failed.');
        this.busy.set(false);
      }
    });
  }

  //logs out on the backend, clear frontend state, and returns to login state
  logout(): void {
    this.authService.logout().subscribe({
      next: () => {
        this.accountMenuOpen.set(false);
        this.activeView.set('dashboard');
        this.saveActiveView('dashboard');
        this.user.set(null);
        this.workouts.set([]);
        this.meals.set([]);
        this.exercises.set([]);
      }
    });
  }

  //dashboard needs workouts, meals, and exercises; this loads all 3
  loadDashboard(): void {
    this.loadWorkouts();
    this.loadMeals();
    this.loadExercises();
  }

  //gets workout data from the backend using current sort/filter values
  loadWorkouts(): void {
    this.workoutService.list({
      limit: 50,
      sort: this.workoutSort(),
      visibility: this.workoutPrivacyFilter()
    }).subscribe({
      next: (result) => this.workouts.set(result.workouts || []),
      error: () => this.message.set('Could not load workouts.')
    });
  }

  //gets the user's saved meals from the backend
  loadMeals(): void {
    this.mealService.list(50).subscribe({
      next: (result) => this.meals.set(result.meals || []),
      error: () => this.message.set('Could not load meals.')
    });
  }

  //gets stored exercises, optionally filtered by search text
  loadExercises(): void {
    this.exerciseService.list(this.exerciseSearch()).subscribe({
      next: (result) => this.exercises.set(result.exercises || []),
      error: () => this.message.set('Could not load exercises.')
    });
  }

  //imports/searches exercises through the backend, which calls an external exercise API
  importExercises(): void {
    const search = this.exerciseSearch().trim();
    if (!search) {
      this.message.set('Enter an exercise name before importing.');
      return;
    }

    this.exerciseService.import(search).subscribe({
      next: (response) => {
        const items = Array.isArray(response) ? response : response.exercises;
        this.exercises.set(items);
        const warning = Array.isArray(response) ? '' : response.warning;
        this.message.set(warning || `Imported ${items.length} exercise result(s).`);
      },
      error: (error) => this.message.set(error.error?.error || 'Exercise import failed.')
    });
  }

  //searches nutrition data through the backend/USDA route for the Nutrition page
  searchFoods(): void {
    const query = this.nutritionSearch().trim();
    if (!query) {
      this.message.set('Enter a dish or ingredient before searching.');
      return;
    }

    this.nutritionService.search(query).subscribe({
      next: (foods) => {
        this.foodResults.set(foods);
        this.message.set(`Found ${foods.length} nutrition result(s).`);
      },
      error: (error) => this.message.set(error.error?.error || 'Nutrition search failed.')
    });
  }

  //same nutrition search but used while the Log Meal modal is open
  searchFoodsForMeal(): void {
    const query = this.nutritionSearch().trim();
    if (!query) {
      this.message.set('Enter a food item before searching.');
      return;
    }

    this.nutritionService.search(query).subscribe({
      next: (foods) => {
        this.foodResults.set(foods);
        this.message.set(foods.length ? `Found ${foods.length} food result(s).` : 'No USDA matches found.');
      },
      error: (error) => this.message.set(error.error?.error || 'Nutrition search failed.')
    });
  }

  //copies a selected USDA food result into the meal form instead of manually typing macros
  applyFoodResultToMeal(food: FoodItem): void {
    this.mealForm.foodName = food.brandName ? `${food.foodName} (${food.brandName})` : food.foodName;
    this.mealForm.calories = Math.round(food.calories || 0);
    this.mealForm.protein = Math.round(food.protein || 0);
    this.mealForm.carbs = Math.round(food.carbs || 0);
    this.mealForm.fat = Math.round(food.fat || 0);
    this.nutritionSearch.set(food.foodName);
    this.foodResults.set([]);
    this.message.set(`${food.foodName} added to the meal form.`);
  }

  //creates a meal directly from a search result
  addFoodToMeal(food: FoodItem, mealType: MealType = 'snack'): void {
    const payload: Meal = {
      mealType,
      foodName: food.brandName ? `${food.foodName} (${food.brandName})` : food.foodName,
      calories: Math.round(food.calories || 0),
      protein: Math.round(food.protein || 0),
      carbs: Math.round(food.carbs || 0),
      fat: Math.round(food.fat || 0)
    };

    this.mealService.create(payload).subscribe({
      next: () => {
        this.foodResults.set([]);
        this.nutritionSearch.set('');
        this.loadSession();
        this.message.set(`${food.foodName} added to your daily food log.`);
      },
      error: (error) => this.message.set(error.error?.error || 'Could not add food to meal log.')
    });
  }

  //chanegs the main page/tab and loads data needed for that page
  openView(view: View): void {
    this.message.set('');
    this.accountMenuOpen.set(false);
    this.activeView.set(view);
    this.saveActiveView(view);
    if (view === 'workouts') this.loadWorkouts();
    if (view === 'nutrition') this.loadMeals();
    if (view === 'exercises') this.loadExercises();
  }

  //opens a modal dialog
  openDialog(dialog: Dialog): void {
    this.message.set('');
    this.accountMenuOpen.set(false);
    if (dialog === 'workout') {
      this.exerciseSearch.set('');
      this.workoutExerciseResults.set([]);
      this.activeExerciseRowIndex.set(0);
      this.workoutCaloriesAuto.set(true);
      this.refreshWorkoutCaloriesEstimate(true);
    }
    if (dialog === 'meal') {
      this.nutritionSearch.set(this.mealForm.foodName || '');
      this.foodResults.set([]);
    }
    this.dialog.set(dialog);
  }

  //close a modal dialog
  closeDialog(): void {
    this.dialog.set(null);
    this.selectedWorkout.set(null);
    this.selectedMeal.set(null);
    this.selectedExercise.set(null);
  }

  toggleAccountMenu(): void {
    this.accountMenuOpen.set(!this.accountMenuOpen());
  }

  requestLogout(): void {
    this.accountMenuOpen.set(false);
    this.openDialog('logout');
  }

  handleProfileUpdated(user: User): void {
    this.setCurrentUser(user);
  }

  showExerciseDetails(exercise: Exercise): void {
    this.selectedExercise.set(exercise);
    this.openDialog('exerciseDetails');
  }

  formatExerciseInstruction(instruction: string): string {
    return instruction.replace(/^step\s*:?\s*\d+\s*/i, '').trim();
  }

  //adds another exercise row to the workout form
  addWorkoutExercise(): void {
    this.workoutForm.exercises.push({ name: '', sets: 3, reps: 10, weight: 0 });
    this.activeExerciseRowIndex.set(this.workoutForm.exercises.length - 1);
    this.refreshWorkoutCaloriesEstimate();
  }

  removeWorkoutExercise(index: number): void {
    this.workoutForm.exercises.splice(index, 1);
    this.activeExerciseRowIndex.set(Math.max(0, Math.min(this.activeExerciseRowIndex(), this.workoutForm.exercises.length - 1)));
    this.refreshWorkoutCaloriesEstimate();
  }

  setActiveExerciseRow(index: number): void {
    this.activeExerciseRowIndex.set(index);
  }

  //search for exercise suggestions while creating a workout
  searchExercisesForWorkout(): void {
    const query = this.exerciseSearch().trim();
    if (!query) {
      this.message.set('Enter an exercise name before searching.');
      return;
    }

    this.exerciseService.import(query).subscribe({
      next: (response) => {
        const items = Array.isArray(response) ? response : response.exercises;
        this.workoutExerciseResults.set(items);
        const warning = Array.isArray(response) ? '' : response.warning;
        this.message.set(warning || (items.length ? `Found ${items.length} exercise result(s).` : 'No exercise matches found.'));
      },
      error: (error) => this.message.set(error.error?.error || 'Exercise search failed.')
    });
  }

  //outs a selected exercise suggestion into the currently active workout exercise row
  applyExerciseToWorkout(exercise: Exercise): void {
    const rowIndex = Math.max(0, Math.min(this.activeExerciseRowIndex(), this.workoutForm.exercises.length - 1));
    const target = this.workoutForm.exercises[rowIndex];

    if (!target) return;

    target.name = exercise.name;
    this.workoutForm.muscleGroup = exercise.muscleGroup || this.workoutForm.muscleGroup;
    this.workoutExerciseResults.set([]);
    this.exerciseSearch.set(exercise.name);
    this.refreshWorkoutCaloriesEstimate();
    this.message.set(`${exercise.name} added to exercise row ${rowIndex + 1}.`);
  }

  markWorkoutCaloriesManual(value: number): void {
    this.workoutCaloriesAuto.set(false);
    this.workoutForm.caloriesBurned = Number(value) || 0;
  }

  resetWorkoutCaloriesEstimate(): void {
    this.workoutCaloriesAuto.set(true);
    this.refreshWorkoutCaloriesEstimate(true);
  }

  refreshWorkoutCaloriesEstimate(force = false): void {
    if (!force && !this.workoutCaloriesAuto()) {
      return;
    }

    this.workoutForm.caloriesBurned = this.estimateWorkoutCalories();
  }

  onExerciseImageError(event: Event): void {
    const image = event.target as HTMLImageElement | null;
    if (!image) return;

    image.style.display = 'none';
  }

  //validates the workout form, removes blank exercise rows, then POSTs the workout to the backend
  saveWorkout(): void {
    if (!this.workoutForm.name.trim()) {
      this.message.set('Workout name is required.');
      return;
    }

    const payload = {
      ...this.workoutForm,
      exercises: this.workoutForm.exercises.filter((exercise) => exercise.name.trim())
    };

    this.workoutService.create(payload).subscribe({
      next: () => {
        this.resetWorkoutForm();
        this.loadSession();
        this.message.set('Workout saved. Aura points updated.');
        this.closeDialog();
      },
      error: (error) => this.message.set(error.error?.error || 'Could not save workout.')
    });
  }

  //validates and POSTs a meal to the backend
  saveMeal(): void {
    if (!this.mealForm.foodName.trim()) {
      this.message.set('Food name is required.');
      return;
    }

    this.mealService.create(this.mealForm).subscribe({
      next: () => {
        this.resetMealForm();
        this.nutritionSearch.set('');
        this.foodResults.set([]);
        this.loadSession();
        this.message.set('Meal logged. Nice and tidy.');
        this.closeDialog();
      },
      error: (error) => this.message.set(error.error?.error || 'Could not save meal.')
    });
  }

  showWorkoutDetails(workout: Workout): void {
    this.selectedWorkout.set(workout);
    this.openDialog('workoutDetails');
  }

  askDeleteWorkout(workout: Workout): void {
    this.selectedWorkout.set(workout);
    this.openDialog('deleteWorkout');
  }

  editMeal(meal: Meal): void {
    this.selectedMeal.set({ ...meal });
    this.openDialog('editMeal');
  }

  askDeleteMeal(meal: Meal): void {
    this.selectedMeal.set(meal);
    this.openDialog('deleteMeal');
  }

  //sends an edited meal back to the backend using PUT
  updateMeal(): void {
    const meal = this.selectedMeal();
    if (!meal?._id) return;

    this.mealService.update(meal._id, meal).subscribe({
      next: () => {
        this.loadMeals();
        this.closeDialog();
        this.message.set('Meal updated.');
      },
      error: (error) => this.message.set(error.error?.error || 'Could not update meal.')
    });
  }

  //deletes a workout by id using the workout service
  deleteWorkout(id?: string): void {
    if (!id) return;

    this.workoutService.remove(id).subscribe({
      next: () => {
        this.loadWorkouts();
        this.closeDialog();
      },
      error: () => this.message.set('Could not delete workout.')
    });
  }

  //deletes a meal by id using the meal service
  deleteMeal(id?: string): void {
    if (!id) return;

    this.mealService.remove(id).subscribe({
      next: () => {
        this.loadMeals();
        this.closeDialog();
      },
      error: () => this.message.set('Could not delete meal.')
    });
  }

  avatarImageUrl(): string {
    return this.user()?.profileImageUrl || '';
  }

  private setCurrentUser(user: User): void {
    this.user.set(user);
  }

  //restores the last tab from localStorage, but prevents no-admin users from opening the admin tab
  private restoreActiveView(user: User): void {
    const storedView = this.readStoredView();

    if (!storedView) {
      this.activeView.set('dashboard');
      return;
    }

    if (storedView === 'admin' && user.role !== 'admin') {
      this.activeView.set('dashboard');
      this.saveActiveView('dashboard');
      return;
    }

    this.activeView.set(storedView);
  }

  private readStoredView(): View | null {
    if (typeof window === 'undefined') return null;

    const storedValue = window.localStorage.getItem(ACTIVE_VIEW_STORAGE_KEY);
    const validViews: View[] = ['dashboard', 'leaderboard', 'workouts', 'nutrition', 'exercises', 'profile', 'admin'];

    return validViews.includes(storedValue as View) ? (storedValue as View) : null;
  }

  private saveActiveView(view: View): void {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(ACTIVE_VIEW_STORAGE_KEY, view);
  }

  //helper functions for unit conversion
  private currentUnitSystem(): 'metric' | 'imperial' {
    return this.user()?.unitSystem || 'metric';
  }

  private kgToLb(value: number): number {
    return Math.round(value * 2.20462 * 10) / 10;
  }

  private cmToIn(value: number): number {
    return Math.round((value / 2.54) * 10) / 10;
  }

  private formatNumber(value: number): string {
    return Number.isInteger(value) ? String(value) : value.toFixed(1);
  }

  private estimateWorkoutCalories(): number {
    const durationMin = Math.max(Number(this.workoutForm.duration) || 0, 0);
    const weightKg = Math.max(this.user()?.weightKg || 70, 35);
    const exercises = this.workoutForm.exercises.filter((exercise) => exercise.name.trim());
    const totalSets = exercises.reduce((sum, exercise) => sum + Math.max(Number(exercise.sets) || 0, 0), 0);
    const totalReps = exercises.reduce((sum, exercise) => sum + Math.max(Number(exercise.reps) || 0, 0), 0);
    const weightedMoves = exercises.filter((exercise) => Number(exercise.weight) > 0).length;

    let met = 3.8;

    if (totalSets >= 12) met += 0.4;
    if (totalReps >= 80) met += 0.4;
    if (weightedMoves >= 3) met += 0.3;
    if (durationMin >= 60) met += 0.4;

    met = Math.min(6.5, Math.max(3.5, met));

    return Math.max(0, Math.round(met * weightKg * (durationMin / 60)));
  }

  private resetWorkoutForm(): void {
    this.workoutForm.name = '';
    this.workoutForm.duration = 45;
    this.workoutForm.caloriesBurned = 0;
    this.workoutForm.muscleGroup = '';
    this.workoutForm.isPublic = false;
    this.workoutForm.exercises = [{ name: '', sets: 3, reps: 10, weight: 0 }];
    this.workoutCaloriesAuto.set(true);
    this.refreshWorkoutCaloriesEstimate(true);
  }

  private resetMealForm(): void {
    this.mealForm.mealType = 'breakfast';
    this.mealForm.foodName = '';
    this.mealForm.calories = 350;
    this.mealForm.protein = 20;
    this.mealForm.carbs = 40;
    this.mealForm.fat = 10;
  }
}
