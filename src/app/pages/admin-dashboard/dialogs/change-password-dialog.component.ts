import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { AuthService } from '../../../services/auth/auth.service';
import { ApiErrorResponse } from '../../../models/admin.models';

@Component({
  selector: 'app-change-password-dialog',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatDialogModule],
  template: `
    <div class="w-80 sm:w-[420px] p-5 flex flex-col gap-4">
      <div class="retro-nav-header text-center">Change Password</div>

      <p class="text-lg m-0 text-center leading-tight">
        Changing your password revokes all active sessions and signs you out.
      </p>

      @if (errorMessage()) {
        <div class="retro-error-box text-center">
          {{ errorMessage() }}
        </div>
      }

      <form [formGroup]="form" (ngSubmit)="submit()" class="flex flex-col gap-4" novalidate>
        <div class="retro-block-flat p-4 flex flex-col gap-3.5">
          <div>
            <label for="currentPassword" class="retro-label">
              Current Password
            </label>
            <input
              id="currentPassword"
              type="password"
              formControlName="currentPassword"
              autocomplete="current-password"
              class="retro-input"
            />
          </div>

          <div>
            <label for="newPassword" class="retro-label">
              New Password (min 12 chars)
            </label>
            <input
              id="newPassword"
              type="password"
              formControlName="newPassword"
              autocomplete="new-password"
              class="retro-input"
            />
            @if (form.controls.newPassword.touched && form.controls.newPassword.hasError('minlength')) {
              <p class="retro-field-error m-0">New password must be at least 12 characters.</p>
            }
          </div>

          <div>
            <label for="confirmPassword" class="retro-label">
              Confirm New Password
            </label>
            <input
              id="confirmPassword"
              type="password"
              formControlName="confirmPassword"
              autocomplete="new-password"
              class="retro-input"
            />
          </div>
        </div>

        <div class="flex justify-end gap-3">
          <button
            type="button"
            (click)="cancel()"
            class="retro-btn"
          >
            Cancel
          </button>
          <button
            type="submit"
            [disabled]="submitting()"
            class="retro-btn retro-btn-primary"
          >
            {{ submitting() ? 'Updating…' : 'Update Password' }}
          </button>
        </div>
      </form>
    </div>
  `
})
export class ChangePasswordDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly dialogRef = inject(MatDialogRef<ChangePasswordDialogComponent>);

  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    currentPassword: ['', [Validators.required]],
    newPassword: ['', [Validators.required, Validators.minLength(12)]],
    confirmPassword: ['', [Validators.required]]
  });

  protected cancel(): void {
    this.dialogRef.close(false);
  }

  protected submit(): void {
    this.errorMessage.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { currentPassword, newPassword, confirmPassword } = this.form.getRawValue();
    if (newPassword !== confirmPassword) {
      this.errorMessage.set('New passwords do not match.');
      return;
    }

    this.submitting.set(true);
    this.authService.changePassword({ currentPassword, newPassword }).subscribe({
      next: () => {
        this.submitting.set(false);
        this.dialogRef.close(true);
      },
      error: (err: HttpErrorResponse) => {
        this.submitting.set(false);
        const body = err.error as ApiErrorResponse | null;
        this.errorMessage.set(body?.message || 'Failed to update password.');
      }
    });
  }
}
