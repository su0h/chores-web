import { Component, Inject, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import {
  AdminPerson,
  AdminTask,
  AdminTaskAssignment,
  TaskAssignmentStatus
} from '../../../models/admin.models';

export interface AssignmentDialogData {
  mode: 'create' | 'edit';
  persons: AdminPerson[];
  tasks: AdminTask[];
  assignment?: AdminTaskAssignment;
}

export interface AssignmentDialogResult {
  personId: number;
  taskId: number;
  status?: TaskAssignmentStatus;
}

@Component({
  selector: 'app-assignment-dialog',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatDialogModule],
  template: `
    <div class="w-80 sm:w-[420px] p-5 flex flex-col gap-4">
      <div class="retro-nav-header text-center">
        {{ data.mode === 'create' ? 'New Chore Assignment' : 'Edit Chore Assignment' }}
      </div>

      @if (availablePersons.length === 0 || availableTasks.length === 0) {
        <div class="retro-warning-box text-center">
          @if (availablePersons.length === 0) {
            No unassigned assignees available. Add an assignee or unassign one first.
          } @else {
            No unassigned chores available. Add a chore or unassign one first.
          }
        </div>
        <div class="flex justify-end">
          <button
            type="button"
            (click)="cancel()"
            class="retro-btn retro-btn-primary"
          >
            Close
          </button>
        </div>
      } @else {
        <form [formGroup]="form" (ngSubmit)="submit()" class="flex flex-col gap-4">
          <div class="retro-block-flat p-4 flex flex-col gap-4">
            <div>
              <label for="personId" class="retro-label">Assignee</label>
              <select
                id="personId"
                formControlName="personId"
                class="retro-select"
              >
                @for (person of availablePersons; track person.id) {
                  <option [ngValue]="person.id">{{ person.name }}</option>
                }
              </select>
            </div>

            <div>
              <label for="taskId" class="retro-label">Chore</label>
              <select
                id="taskId"
                formControlName="taskId"
                class="retro-select"
              >
                @for (task of availableTasks; track task.id) {
                  <option [ngValue]="task.id">{{ task.name }} (#{{ task.sequence }})</option>
                }
              </select>
            </div>

            @if (data.mode === 'edit') {
              <div>
                <label for="status" class="retro-label">Status</label>
                <select
                  id="status"
                  formControlName="status"
                  class="retro-select"
                >
                  <option value="PENDING">PENDING</option>
                  <option value="DONE">DONE</option>
                </select>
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
              {{ data.mode === 'create' ? 'Assign' : 'Save Changes' }}
            </button>
          </div>
        </form>
      }
    </div>
  `
})
export class AssignmentDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly dialogRef = inject(MatDialogRef<AssignmentDialogComponent>);

  protected readonly availablePersons: AdminPerson[];
  protected readonly availableTasks: AdminTask[];

  protected readonly form;

  constructor(@Inject(MAT_DIALOG_DATA) public data: AssignmentDialogData) {
    const editingId = data.assignment?.id ?? null;

    this.availablePersons = data.persons.filter(
      p => p.assignmentId === null || p.assignmentId === editingId
    );
    this.availableTasks = data.tasks.filter(
      t => t.assignmentId === null || t.assignmentId === editingId
    );

    this.form = this.fb.group({
      personId: [
        data.assignment?.personId ?? this.availablePersons[0]?.id ?? null,
        [Validators.required]
      ],
      taskId: [
        data.assignment?.taskId ?? this.availableTasks[0]?.id ?? null,
        [Validators.required]
      ],
      status: [data.assignment?.status ?? ('PENDING' as TaskAssignmentStatus)]
    });
  }

  protected cancel(): void {
    this.dialogRef.close();
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { personId, taskId, status } = this.form.getRawValue();
    if (personId === null || taskId === null) {
      return;
    }

    const result: AssignmentDialogResult = {
      personId,
      taskId,
      ...(this.data.mode === 'edit' ? { status: status ?? 'PENDING' } : {})
    };
    this.dialogRef.close(result);
  }
}
