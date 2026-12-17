import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { User } from '../../models/user.model';
import { AuthService } from '../../services/auth.service';
import { UserService } from '../../services/user.service';

export interface ProfileFormState {
  fullName: string;
  heightValue: number;
  weightValue: number;
  goalWeightValue: number;
  unitSystem: 'metric' | 'imperial';
  age: number;
  sex: string;
  profileImageUrl: string;
  profileVisibility: 'private' | 'public';
}

@Component({
  selector: 'app-profile-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css'
})
export class ProfileComponent implements OnChanges {
  private readonly userService = inject(UserService);
  private readonly authService = inject(AuthService);

  @Input() user: User | null = null;
  @Output() userUpdated = new EventEmitter<User>();
  readonly notice = signal('');
  readonly uploadNotice = signal('');
  readonly passwordDialogOpen = signal(false);
  readonly selectedProfileFileName = signal('');

  readonly profile: ProfileFormState = {
    fullName: '',
    heightValue: 0,
    weightValue: 0,
    goalWeightValue: 0,
    unitSystem: 'metric',
    age: 0,
    sex: '',
    profileImageUrl: '',
    profileVisibility: 'private'
  };

  readonly passwordForm = {
    oldPassword: '',
    newPassword: '',
    confirmPassword: ''
  };

  private selectedProfileFile: File | null = null;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['user']?.currentValue) {
      this.syncProfileFromUser(changes['user'].currentValue as User);
    }
  }

  get displayWeightUnit(): string {
    return this.profile.unitSystem === 'imperial' ? 'lb' : 'kg';
  }

  get displayHeightUnit(): string {
    return this.profile.unitSystem === 'imperial' ? 'in' : 'cm';
  }

  avatarImageUrl(): string {
    return this.profile.profileImageUrl || this.user?.profileImageUrl || '';
  }

  onProfileImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement | null;
    const file = input?.files?.[0];

    if (!file) return;

    if (!file.type.startsWith('image/')) {
      this.uploadNotice.set('Image rejected: choose a PNG, JPG, or another image file.');
      this.notice.set('Please choose an image file.');
      if (input) input.value = '';
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      this.uploadNotice.set('Image rejected: file must be 2MB or smaller.');
      this.notice.set('Please choose an image smaller than 2MB.');
      if (input) input.value = '';
      return;
    }

    this.selectedProfileFile = file;
    this.profile.profileImageUrl = URL.createObjectURL(file);
    this.selectedProfileFileName.set(file.name);
    this.uploadNotice.set('Image accepted. Save Profile to finish uploading it.');
    if (input) input.value = '';
  }

  openPasswordDialog(): void {
    this.passwordDialogOpen.set(true);
  }

  closePasswordDialog(): void {
    this.passwordDialogOpen.set(false);
    this.passwordForm.oldPassword = '';
    this.passwordForm.newPassword = '';
    this.passwordForm.confirmPassword = '';
  }

  saveProfile(): void {
    const submitProfile = (profileImageUrl: string) => this.userService.updateProfile({
      fullName: this.profile.fullName,
      heightCm: this.profile.unitSystem === 'imperial'
        ? this.inToCm(this.profile.heightValue)
        : this.profile.heightValue,
      weightKg: this.profile.unitSystem === 'imperial'
        ? this.lbToKg(this.profile.weightValue)
        : this.profile.weightValue,
      goalWeightKg: this.profile.unitSystem === 'imperial'
        ? this.lbToKg(this.profile.goalWeightValue)
        : this.profile.goalWeightValue,
      unitSystem: this.profile.unitSystem,
      age: this.profile.age,
      sex: this.profile.sex,
      profileImageUrl,
      profileVisibility: this.profile.profileVisibility
    });

    const saveUpdatedProfile = (profileImageUrl: string) => submitProfile(profileImageUrl).subscribe({
      next: (user) => {
        this.selectedProfileFile = null;
        this.selectedProfileFileName.set('');
        this.uploadNotice.set('');
        this.syncProfileFromUser(user);
        this.userUpdated.emit(user);
        this.notice.set('Profile updated.');
      },
      error: (error) => this.notice.set(error.error?.error || error.error?.message || 'Could not update profile.')
    });

    if (this.selectedProfileFile) {
      this.userService.uploadProfileImage(this.selectedProfileFile).subscribe({
        next: (response) => {
          this.profile.profileImageUrl = response.profileImageUrl;
          this.uploadNotice.set('Image uploaded successfully.');
          saveUpdatedProfile(response.profileImageUrl);
        },
        error: (error) => {
          this.uploadNotice.set(error.error?.error || error.error?.message || 'Image rejected during upload.');
          this.notice.set(error.error?.error || error.error?.message || 'Could not upload profile picture.');
        }
      });
      return;
    }

    saveUpdatedProfile(this.profile.profileImageUrl);
  }

  resetProfileForm(): void {
    if (!this.user) return;
    this.selectedProfileFile = null;
    this.selectedProfileFileName.set('');
    this.uploadNotice.set('');
    this.syncProfileFromUser(this.user);
  }

  setUnitSystem(unitSystem: 'metric' | 'imperial'): void {
    if (this.profile.unitSystem === unitSystem) return;

    if (unitSystem === 'imperial') {
      this.profile.heightValue = this.cmToIn(this.profile.heightValue);
      this.profile.weightValue = this.kgToLb(this.profile.weightValue);
      this.profile.goalWeightValue = this.kgToLb(this.profile.goalWeightValue);
    } else {
      this.profile.heightValue = this.inToCm(this.profile.heightValue);
      this.profile.weightValue = this.lbToKg(this.profile.weightValue);
      this.profile.goalWeightValue = this.lbToKg(this.profile.goalWeightValue);
    }

    this.profile.unitSystem = unitSystem;
  }

  submitPasswordChange(): void {
    if (this.passwordForm.newPassword !== this.passwordForm.confirmPassword) {
      this.notice.set('New passwords do not match.');
      return;
    }

    this.authService.changePassword({
      oldPassword: this.passwordForm.oldPassword,
      newPassword: this.passwordForm.newPassword
    }).subscribe({
      next: () => {
        this.closePasswordDialog();
        this.notice.set('Password changed.');
      },
      error: (error) => this.notice.set(error.error?.error || 'Could not change password.')
    });
  }

  private syncProfileFromUser(user: User): void {
    this.user = user;
    this.profile.fullName = user.fullName || '';
    this.profile.unitSystem = user.unitSystem || 'metric';
    this.profile.heightValue = this.profile.unitSystem === 'imperial'
      ? this.cmToIn(user.heightCm || 0)
      : user.heightCm || 0;
    this.profile.weightValue = this.profile.unitSystem === 'imperial'
      ? this.kgToLb(user.weightKg || 0)
      : user.weightKg || 0;
    this.profile.goalWeightValue = this.profile.unitSystem === 'imperial'
      ? this.kgToLb(user.goalWeightKg || 0)
      : user.goalWeightKg || 0;
    this.profile.age = user.age || 0;
    this.profile.sex = user.sex || '';
    this.profile.profileImageUrl = user.profileImageUrl || '';
    this.profile.profileVisibility = user.profileVisibility || 'private';
  }

  private kgToLb(value: number): number {
    return Math.round(value * 2.20462 * 10) / 10;
  }

  private lbToKg(value: number): number {
    return Math.round((value / 2.20462) * 10) / 10;
  }

  private cmToIn(value: number): number {
    return Math.round((value / 2.54) * 10) / 10;
  }

  private inToCm(value: number): number {
    return Math.round(value * 2.54 * 10) / 10;
  }
}
