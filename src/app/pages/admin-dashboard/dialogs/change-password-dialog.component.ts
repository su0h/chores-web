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
    <div class="w-80 sm:w-96 p-6">
      <h2 class="text-xl font-bold text-stone-950 mb-1 m-0">Change Password</h2>
      <p class="text-xs text-stone-500 mb-4">
        Changing your password revokes all active sessions and signs you out.
      </p>

      @if (errorMessage()) {
        <div class="mb-4 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800">
          {{ errorMessage() }}
        </div>
      }

      <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-3.5" novalidate>
        <div>
          <label for="currentPassword" class="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1">
            Current Password
          </label>
          <input
            id="currentPassword"
            type="password"
            formControlName="currentPassword"
            autocomplete="current-password"
            class="w-full rounded-xl border-2 border-stone-300 bg-stone-50 px-3.5 py-2 text-sm text-stone-950 focus:border-stone-950 focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label for="newPassword" class="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1">
            New Password (min 12 chars)
          </label>
          <input
            id="newPassword"
            type="password"
            formControlName="newPassword"
            autocomplete="new-password"
            class="w-full rounded-xl border-2 border-stone-300 bg-stone-50 px-3.5 py-2 text-sm text-stone-950 focus:border-stone-950 focus:bg-white focus:outline-none"
          />
          @if (form.controls.newPassword.touched && form.controls.newPassword.hasError('minlength')) {
            <p class="mt-1 text-xs text-red-700">New password must be at least 12 characters.</p>
          }
        </div>

        <div>
          <label for="confirmPassword" class="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1">
            Confirm New Password
          </label>
          <input
            id="confirmPassword"
            type="password"
            formControlName="confirmPassword"
            autocomplete="new-password"
            class="w-full rounded-xl border-2 border-stone-300 bg-stone-50 px-3.5 py-2 text-sm text-stone-950 focus:border-stone-950 focus:bg-white focus:outline-none"
          />
        </div>

        <div class="flex justify-end gap-2 pt-2">
          <button
            type="button"
            (click)="cancel()"
            class="rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            [disabled]="submitting()"
            class="rounded-xl bg-stone-950 px-4 py-2 text-sm font-semibold text-white hover:bg-stone-800 disabled:opacity-60"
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
