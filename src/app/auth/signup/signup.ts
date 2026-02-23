import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../services/auth.service';

interface FieldErrors {
  username?:    string;
  email?:       string;
  password?:    string;
  firstName?:   string;
  lastName?:    string;
  phoneNumber?: string;
}

@Component({
  selector: 'app-signup',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './signup.html',
  styleUrl: './signup.scss',
})

export class Signup {

  private authService = inject(AuthService);
  private router      = inject(Router);

  // ── Form state ───────────────────────────────────────────────────────────
  username    = signal('');
  email       = signal('');
  password    = signal('');
  firstName   = signal('');
  lastName    = signal('');
  phoneNumber = signal('');

  showPassword = signal(false);
  isLoading    = signal(false);
  serverError  = signal('');
  submitted    = signal(false);   // enables per-field validation display after first attempt

  // ── Password strength ────────────────────────────────────────────────────
  passwordStrength = computed(() => {
    const p = this.password();
    if (!p) return 0;
    let score = 0;
    if (p.length >= 8)                            score++;
    if (/[A-Z]/.test(p))                          score++;
    if (/[a-z]/.test(p))                          score++;
    if (/\d/.test(p))                             score++;
    if (/[!@#$%^&*()_+\-={}\[\]|:;"'<>,.?/]/.test(p)) score++;
    return score;  // 0-5
  });

  strengthLabel = computed(() => {
    const s = this.passwordStrength();
    if (s <= 1) return { text: 'Very weak',  color: 'bg-red-500' };
    if (s === 2) return { text: 'Weak',       color: 'bg-orange-500' };
    if (s === 3) return { text: 'Fair',       color: 'bg-amber-400' };
    if (s === 4) return { text: 'Strong',     color: 'bg-blue-500' };
    return              { text: 'Very strong',color: 'bg-emerald-500' };
  });

  // ── Validation ───────────────────────────────────────────────────────────
  errors = computed<FieldErrors>(() => {
    const e: FieldErrors = {};
    const un  = this.username().trim();
    const em  = this.email().trim();
    const pw  = this.password();
    const fn  = this.firstName().trim();
    const ln  = this.lastName().trim();
    const ph  = this.phoneNumber().trim();

    // username: 4-50, only letters/numbers/dot/underscore/hyphen
    if (!un)                                  e.username = 'Username is required.';
    else if (un.length < 4)                   e.username = 'Username must be at least 4 characters.';
    else if (un.length > 50)                  e.username = 'Username must be at most 50 characters.';
    else if (!/^[a-zA-Z0-9._-]+$/.test(un))  e.username = 'Only letters, numbers, dot, underscore and hyphen allowed.';

    // email
    if (!em)                                  e.email = 'Email is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) e.email = 'Enter a valid email address.';

    // password
    if (!pw)                                  e.password = 'Password is required.';
    else if (pw.length < 8)                   e.password = 'Password must be at least 8 characters.';
    else if (!/[A-Z]/.test(pw))              e.password = 'Must contain at least one uppercase letter.';
    else if (!/[a-z]/.test(pw))              e.password = 'Must contain at least one lowercase letter.';
    else if (!/\d/.test(pw))                 e.password = 'Must contain at least one number.';
    else if (!/[!@#$%^&*()_+\-={}\[\]|:;"'<>,.?/]/.test(pw))
                                              e.password = 'Must contain at least one special character.';

    // first name
    if (!fn)                                  e.firstName = 'First name is required.';
    else if (fn.length > 60)                  e.firstName = 'First name must be at most 60 characters.';

    // last name
    if (!ln)                                  e.lastName = 'Last name is required.';
    else if (ln.length > 60)                  e.lastName = 'Last name must be at most 60 characters.';

    // phone: 10-15 digits only
    if (!ph)                                  e.phoneNumber = 'Phone number is required.';
    else if (!/^[0-9]{10,15}$/.test(ph))     e.phoneNumber = 'Must be 10–15 digits, numbers only.';

    return e;
  });

  isValid = computed(() => Object.keys(this.errors()).length === 0);

  togglePassword(): void { this.showPassword.update(v => !v); }

  fieldError(field: keyof FieldErrors): string | undefined {
    return this.submitted() ? this.errors()[field] : undefined;
  }

  submit(): void {
    this.submitted.set(true);
    this.serverError.set('');

    if (!this.isValid()) return;

    this.isLoading.set(true);

    this.authService.signup({
      username:    this.username().trim(),
      email:       this.email().trim(),
      password:    this.password(),
      firstName:   this.firstName().trim(),
      lastName:    this.lastName().trim(),
      phoneNumber: this.phoneNumber().trim(),
    }).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.router.navigate(['']);
      },
      error: (msg: string) => {
        this.isLoading.set(false);
        this.serverError.set(msg);
      },
    });
  }

}


