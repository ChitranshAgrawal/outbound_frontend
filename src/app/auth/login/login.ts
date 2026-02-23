import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-login',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})

export class Login {

  private authService = inject(AuthService);
  private router      = inject(Router);
  private route       = inject(ActivatedRoute);

  usernameOrEmail = signal('');
  password        = signal('');
  showPassword    = signal(false);
  isLoading       = signal(false);
  errorMsg        = signal('');
  sessionExpired  = signal(false);

  private returnUrl = '';

  constructor() {
    this.route.queryParams.subscribe(p => {
      this.returnUrl     = p['returnUrl'] ?? '';
      this.sessionExpired.set(p['reason'] === 'session_expired');
    });
  }

  togglePassword(): void { this.showPassword.update(v => !v); }

  submit(): void {
    const id  = this.usernameOrEmail().trim();
    const pwd = this.password().trim();

    if (!id || !pwd) {
      this.errorMsg.set('Please enter your username/email and password.');
      return;
    }

    this.isLoading.set(true);
    this.errorMsg.set('');

    this.authService.login({ usernameOrEmail: id, password: pwd }).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.router.navigateByUrl(this.returnUrl);
      },
      error: (msg: string) => {
        this.isLoading.set(false);
        this.errorMsg.set(msg);
      },
    });
  }

}


