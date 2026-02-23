import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../../auth/services/auth.service';

@Component({
  selector: 'app-dashboard-header',
  imports: [CommonModule],
  templateUrl: './dashboard-header.html',
  styleUrl: './dashboard-header.scss',
})
export class DashboardHeader {

  protected authService = inject(AuthService);

  // Controls the user dropdown menu
  showMenu = signal(false);

  toggleMenu(): void { this.showMenu.update(v => !v); }
  closeMenu(): void  { this.showMenu.set(false); }

  logout(): void {
    this.closeMenu();
    this.authService.logout();
  }

}



