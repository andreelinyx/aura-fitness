import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { User } from '../../models/user.model';
import { UserService } from '../../services/user.service';

@Component({
  selector: 'app-leaderboard-page',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './leaderboard.component.html',
  styleUrl: './leaderboard.component.css'
})
export class LeaderboardComponent implements OnInit {
  private readonly userService = inject(UserService);

  readonly leaderboard = signal<User[]>([]);
  readonly leaderboardPage = signal(1);
  readonly leaderboardLimit = signal(10);
  readonly leaderboardTotal = signal(0);
  readonly leaderboardTotalPages = signal(1);

  ngOnInit(): void {
    this.loadLeaderboard();
  }

  loadLeaderboard(): void {
    this.userService.leaderboard(this.leaderboardPage(), this.leaderboardLimit()).subscribe({
      next: (response) => {
        this.leaderboard.set(response.users || []);
        this.leaderboardTotal.set(response.total || 0);
        this.leaderboardTotalPages.set(response.totalPages || 1);
      },
      error: () => {
        this.leaderboard.set([]);
        this.leaderboardTotal.set(0);
        this.leaderboardTotalPages.set(1);
      }
    });
  }

  previousPage(): void {
    if (this.leaderboardPage() <= 1) return;
    this.leaderboardPage.set(this.leaderboardPage() - 1);
    this.loadLeaderboard();
  }

  nextPage(): void {
    if (this.leaderboardPage() >= this.leaderboardTotalPages()) return;
    this.leaderboardPage.set(this.leaderboardPage() + 1);
    this.loadLeaderboard();
  }
}
