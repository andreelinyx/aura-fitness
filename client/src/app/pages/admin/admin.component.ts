import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { User } from '../../models/user.model';
import { AdminService } from '../../services/admin.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-admin-page',     
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.css'
})
export class AdminComponent implements OnInit { //let component run code when it first loads
  private readonly adminService = inject(AdminService);
  private readonly authService = inject(AuthService);

  readonly adminUsers = signal<User[]>([]);         //stores list of users shown in the admin table
  readonly adminPage = signal(1);                   //stores current page for pagination
  readonly adminLimit = signal(25);
  readonly adminTotal = signal(0);
  readonly adminTotalPages = signal(1);
  readonly adminSearch = signal('');
  readonly notice = signal('');                     //stores messages shown to the admin
  readonly dialog = signal<'createUser' | 'adminPassword' | null>(null);  //controls modal/dialog open
  readonly selectedAdminUser = signal<User | null>(null);                 //stores user currently selected for an admin action

  //form data for creating a new user
  readonly adminCreateForm = {
    fullName: '',
    username: '',
    email: '',
    password: ''
  };

  //stores new password
  readonly adminPasswordForm = {
    password: ''
  };

  //when component first loads - load user list
  ngOnInit(): void {
    this.loadAdminUsers();
  }

  loadAdminUsers(): void {
    this.adminService.listUsers(this.adminPage(), this.adminLimit(), this.adminSearch()).subscribe({
      next: (response) => {
        this.adminUsers.set(response.users || []);
        this.adminTotal.set(response.total || 0);
        this.adminTotalPages.set(response.totalPages || 1);
      },
      error: () => {
        this.adminUsers.set([]);
        this.adminTotal.set(0);
        this.adminTotalPages.set(1);
        this.notice.set('Admin user list unavailable.');
      }
    });
  }

  searchUsers(): void {
    this.adminPage.set(1);
    this.loadAdminUsers();
  }

  previousPage(): void {
    if (this.adminPage() <= 1) return;
    this.adminPage.set(this.adminPage() - 1);
    this.loadAdminUsers();
  }

  nextPage(): void {
    if (this.adminPage() >= this.adminTotalPages()) return;
    this.adminPage.set(this.adminPage() + 1);
    this.loadAdminUsers();
  }

  openCreateUser(): void {
    this.notice.set('');
    this.dialog.set('createUser');
  }

  openAdminPassword(person: User): void {
    this.notice.set('');
    this.selectedAdminUser.set(person);
    this.adminPasswordForm.password = '';
    this.dialog.set('adminPassword');
  }

  closeDialog(): void {
    this.dialog.set(null);
    this.selectedAdminUser.set(null);
  }

  createAdminUser(): void {
    this.authService.register(this.adminCreateForm).subscribe({
      next: () => {
        this.adminCreateForm.fullName = '';
        this.adminCreateForm.username = '';
        this.adminCreateForm.email = '';
        this.adminCreateForm.password = '';
        this.loadAdminUsers();
        this.closeDialog();
        this.notice.set('User created.');
      },
      error: (error) => this.notice.set(error.error?.error || 'Could not create user.')
    });
  }

  toggleUserEnabled(person: User, isEnabled: boolean): void {
    const id = person.id || person._id;
    if (!id) return;

    this.adminService.updateUser(id, { isEnabled }).subscribe({
      next: () => this.loadAdminUsers(),
      error: (error) => this.notice.set(error.error?.error || 'Could not update user.')
    });
  }

  setUserRole(person: User, role: 'user' | 'admin'): void {
    const id = person.id || person._id;
    if (!id) return;

    this.adminService.updateUser(id, { role }).subscribe({
      next: () => this.loadAdminUsers(),
      error: (error) => this.notice.set(error.error?.error || 'Could not update role.')
    });
  }

  changeAdminPassword(): void {
    const person = this.selectedAdminUser();
    const id = person?.id || person?._id;

    if (!id) return;
    if (!this.adminPasswordForm.password) {
      this.notice.set('Enter a new password.');
      return;
    }

    this.adminService.changeUserPassword(id, this.adminPasswordForm.password).subscribe({
      next: () => {
        this.closeDialog();
        this.notice.set(`Password changed for ${person?.username}.`);
      },
      error: (error) => this.notice.set(error.error?.error || 'Could not change user password.')
    });
  }
}
