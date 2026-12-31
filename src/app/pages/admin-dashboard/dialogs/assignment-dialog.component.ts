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
    <div class="w-80 sm:w-96 p-6">
      <h2 class="text-xl font-bold text-stone-950 mb-4 m-0">
        {{ data.mode === 'create' ? 'New Chore Assignment' : 'Edit Chore Assignment' }}
      </h2>

      @if (availablePersons.length === 0 || availableTasks.length === 0) {
        <div class="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 mb-4">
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
            class="rounded-xl bg-stone-950 px-4 py-2 text-sm font-semibold text-white hover:bg-stone-800"
          >
            Close
          </button>
        </div>
      } @else {
        <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4">
          <div>
            <label for="personId" class="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1.5">
              Assignee
            </label>
            <select
              id="personId"
              formControlName="personId"
              class="w-full rounded-xl border-2 border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-950 focus:border-stone-950 focus:bg-white focus:outline-none"
            >
              @for (person of availablePersons; track person.id) {
                <option [ngValue]="person.id">{{ person.name }}</option>
              }
            </select>
          </div>

          <div>
            <label for="taskId" class="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1.5">
              Chore
            </label>
            <select
              id="taskId"
              formControlName="taskId"
              class="w-full rounded-xl border-2 border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-950 focus:border-stone-950 focus:bg-white focus:outline-none"
            >
              @for (task of availableTasks; track task.id) {
                <option [ngValue]="task.id">{{ task.name }} (#{{ task.sequence }})</option>
              }
            </select>
          </div>

          @if (data.mode === 'edit') {
            <div>
              <label for="status" class="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1.5">
                Status
              </label>
              <select
                id="status"
                formControlName="status"
                class="w-full rounded-xl border-2 border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-950 focus:border-stone-950 focus:bg-white focus:outline-none"
              >
                <option value="PENDING">PENDING</option>
                <option value="DONE">DONE</option>
              </select>
            </div>
          }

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
              class="rounded-xl bg-stone-950 px-4 py-2 text-sm font-semibold text-white hover:bg-stone-800"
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
