import { Component, Inject, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';

export interface EntityDialogData {
  title: string;
  label: string;
  placeholder: string;
  initialName?: string;
  showSequence?: boolean;
  initialSequence?: number;
  maxSequence?: number;
  submitLabel?: string;
}

export interface EntityDialogResult {
  name: string;
  sequence?: number;
}

@Component({
  selector: 'app-entity-dialog',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatDialogModule, MatButtonModule],
  template: `
    <div class="w-80 sm:w-[420px] p-5 flex flex-col gap-4">
      <div class="retro-nav-header text-center">{{ data.title }}</div>
      <form [formGroup]="form" (ngSubmit)="submit()" class="flex flex-col gap-4">
        <div class="retro-block-flat p-4 flex flex-col gap-4">
          <div>
            <label for="entityName" class="retro-label">
              {{ data.label }}
            </label>
            <input
              id="entityName"
              type="text"
              formControlName="name"
              [placeholder]="data.placeholder"
              class="retro-input"
            />
            @if (form.controls.name.touched && form.controls.name.hasError('required')) {
              <p class="retro-field-error m-0">Name is required.</p>
            }
            @if (form.controls.name.touched && form.controls.name.hasError('maxlength')) {
              <p class="retro-field-error m-0">Maximum length is 100 characters.</p>
            }
          </div>

          @if (data.showSequence) {
            <div>
              <label for="entitySequence" class="retro-label">
                Rotation Sequence (0 = first)
              </label>
              <input
                id="entitySequence"
                type="number"
                min="0"
                [max]="data.maxSequence ?? 99"
                formControlName="sequence"
                class="retro-input"
              />
            </div>
          }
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
            class="retro-btn retro-btn-primary"
          >
            {{ data.submitLabel || 'Save' }}
          </button>
        </div>
      </form>
    </div>
  `
})
export class EntityDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly dialogRef = inject(MatDialogRef<EntityDialogComponent>);

  protected readonly form = this.fb.group({
    name: [
      this.data.initialName ?? '',
      [Validators.required, Validators.maxLength(100)]
    ],
    sequence: [
      this.data.initialSequence ?? 0,
      this.data.showSequence ? [Validators.required, Validators.min(0)] : []
    ]
  });

  constructor(@Inject(MAT_DIALOG_DATA) public data: EntityDialogData) {}

  protected cancel(): void {
    this.dialogRef.close();
  }

  protected submit(): void {
    const rawName = (this.form.controls.name.value ?? '').trim();
    if (!rawName) {
      this.form.controls.name.setErrors({ required: true });
      this.form.markAllAsTouched();
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const result: EntityDialogResult = { name: rawName };
    if (this.data.showSequence && this.form.controls.sequence.value !== null) {
      result.sequence = Number(this.form.controls.sequence.value);
    }
    this.dialogRef.close(result);
  }
}
