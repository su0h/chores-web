import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faEye,
  faEyeSlash,
  faLock,
  faShieldAlt,
  faSpinner
} from '@fortawesome/free-solid-svg-icons';
import { AuthService } from '../../services/auth/auth.service';
import { ApiErrorResponse } from '../../models/admin.models';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FontAwesomeModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly faLock = faLock;
  protected readonly faEye = faEye;
  protected readonly faEyeSlash = faEyeSlash;
  protected readonly faShieldAlt = faShieldAlt;
  protected readonly faSpinner = faSpinner;

  protected readonly authConfig = this.authService.authConfig;
  protected readonly submitting = signal(false);
  protected readonly hidePassword = signal(true);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly currentTime = signal(this.formatClock());

  protected readonly loginForm = this.fb.nonNullable.group({
    username: ['', [Validators.required]],
    password: ['', [Validators.required]]
  });

  ngOnInit(): void {
    const timer = setInterval(() => {
      this.currentTime.set(this.formatClock());
    }, 1000);
    this.destroyRef.onDestroy(() => clearInterval(timer));

    const errorParam = this.route.snapshot.queryParamMap.get('error');
    if (errorParam === 'oidc_denied') {
      this.errorMessage.set('Pocket ID sign-in was cancelled or denied.');
    } else if (errorParam === 'oidc_unauthorized') {
      this.errorMessage.set(
        'Your Pocket ID account is not authorized to access Chores Admin.'
      );
    } else if (errorParam === 'oidc_failed') {
      this.errorMessage.set(
        'Pocket ID sign-in failed. Please try again or contact an administrator.'
      );
    }
  }

  private formatClock(): string {
    return new Date().toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  protected togglePasswordVisibility(): void {
    this.hidePassword.update(value => !value);
  }

  protected onSubmit(): void {
    if (this.loginForm.invalid || this.submitting()) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);

    const { username, password } = this.loginForm.getRawValue();

    this.authService.login({ username: username.trim(), password }).subscribe({
      next: () => {
        this.submitting.set(false);
        void this.router.navigate(['/admin']);
      },
      error: (err: HttpErrorResponse) => {
        this.submitting.set(false);
        const body = err.error as ApiErrorResponse | null;
        if (err.status === 429) {
          this.errorMessage.set(
            body?.message || 'Too many login attempts. Please wait and try again.'
          );
        } else if (err.status === 401) {
          this.errorMessage.set(
            body?.message || 'Invalid username or password.'
          );
        } else if (err.status === 403) {
          this.errorMessage.set(
            body?.message || 'Access denied. Verify local login is enabled and CORS/origin settings match.'
          );
        } else if (err.status === 0) {
          this.errorMessage.set(
            'Unable to reach chores-host. Verify the backend is running and CORS is configured.'
          );
        } else {
          this.errorMessage.set(
            body?.message || 'Sign-in failed. Please try again.'
          );
        }
      }
    });
  }

  protected onPocketIdLogin(): void {
    if (this.submitting()) {
      return;
    }
    this.errorMessage.set(null);
    this.authService.loginWithPocketId();
  }
}
