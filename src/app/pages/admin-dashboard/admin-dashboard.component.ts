import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faArrowLeft,
  faArrowRight,
  faExchangeAlt,
  faKey,
  faPen,
  faPlus,
  faSignOutAlt,
  faSpinner,
  faTrash,
  faUnlink
} from '@fortawesome/free-solid-svg-icons';
import { AuthService } from '../../services/auth/auth.service';
import { AdminChoresService } from '../../services/admin/admin-chores.service';
import {
  AdminPerson,
  AdminTask,
  AdminTaskAssignment,
  ApiErrorResponse
} from '../../models/admin.models';
import { ConfirmDialogComponent } from '../../confirm-dialog/confirm-dialog.component';
import {
  EntityDialogComponent,
  EntityDialogResult
} from './dialogs/entity-dialog.component';
import {
  AssignmentDialogComponent,
  AssignmentDialogResult
} from './dialogs/assignment-dialog.component';
import { ChangePasswordDialogComponent } from './dialogs/change-password-dialog.component';

type ActiveTab = 'assignments' | 'persons' | 'tasks';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatSnackBarModule, FontAwesomeModule],
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.css'
})
export class AdminDashboardComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly adminService = inject(AdminChoresService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly datePipe = inject(DatePipe);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly faPlus = faPlus;
  protected readonly faPen = faPen;
  protected readonly faTrash = faTrash;
  protected readonly faUnlink = faUnlink;
  protected readonly faExchangeAlt = faExchangeAlt;
  protected readonly faArrowRight = faArrowRight;
  protected readonly faArrowLeft = faArrowLeft;
  protected readonly faSignOutAlt = faSignOutAlt;
  protected readonly faKey = faKey;
  protected readonly faSpinner = faSpinner;

  protected readonly user = this.authService.user;
  protected readonly activeTab = signal<ActiveTab>('assignments');
  protected readonly loading = signal(false);
  protected readonly busy = signal(false);
  protected readonly currentTime = signal(this.formatClock());

  protected readonly persons = signal<AdminPerson[]>([]);
  protected readonly tasks = signal<AdminTask[]>([]);
  protected readonly assignments = signal<AdminTaskAssignment[]>([]);
  protected readonly lastModifiedRaw = signal<string | null>(null);
  protected readonly swapSelectionId = signal<number | null>(null);

  protected readonly lastModifiedFormatted = computed(() => {
    const raw = this.lastModifiedRaw();
    if (!raw) {
      return '—';
    }
    return this.datePipe.transform(raw, 'medium') ?? raw;
  });

  protected readonly isLocalAuth = computed(
    () => this.user()?.authMethod === 'local'
  );

  ngOnInit(): void {
    const timer = setInterval(() => {
      this.currentTime.set(this.formatClock());
    }, 1000);
    this.destroyRef.onDestroy(() => clearInterval(timer));

    this.reloadAll();
  }

  private formatClock(): string {
    return new Date().toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  protected setTab(tab: ActiveTab): void {
    this.activeTab.set(tab);
    if (tab !== 'assignments') {
      this.swapSelectionId.set(null);
    }
  }

  protected reloadAll(): void {
    this.loading.set(true);
    forkJoin({
      assignmentsResp: this.adminService.listAssignments(),
      persons: this.adminService.listPersons(),
      tasks: this.adminService.listTasks()
    }).subscribe({
      next: ({ assignmentsResp, persons, tasks }) => {
        this.assignments.set(assignmentsResp.assignments);
        this.lastModifiedRaw.set(assignmentsResp.lastModified);
        this.persons.set(persons);
        this.tasks.set(tasks);
        this.swapSelectionId.set(null);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.showError(err, 'Failed to load chore data.');
      }
    });
  }

  // --- Rotation ---

  protected confirmShift(forward: boolean): void {
    const header = forward ? 'Shift Forward' : 'Unshift Rotation';
    const message = forward
      ? 'Shift all chore assignments forward to the next task and reset statuses to PENDING?'
      : 'Revert all chore assignments back one rotation step and reset statuses to PENDING?';

    this.openConfirm(header, message).subscribe(confirmed => {
      if (!confirmed) {
        return;
      }
      this.busy.set(true);
      const action$ = forward
        ? this.adminService.shiftForward()
        : this.adminService.unshift();

      action$.subscribe({
        next: () => {
          this.busy.set(false);
          this.showSuccess(
            forward ? 'Chore assignments shifted forward.' : 'Chore assignments unshifted.'
          );
          this.reloadAll();
        },
        error: (err: HttpErrorResponse) => {
          this.busy.set(false);
          this.showError(err, 'Failed to rotate chore assignments.');
        }
      });
    });
  }

  // --- Assignments CRUD & Swap ---

  protected openCreateAssignment(): void {
    const ref = this.dialog.open(AssignmentDialogComponent, {
      disableClose: false,
      autoFocus: true,
      data: {
        mode: 'create',
        persons: this.persons(),
        tasks: this.tasks()
      }
    });

    ref.afterClosed().subscribe((result: AssignmentDialogResult | undefined) => {
      if (!result) {
        return;
      }
      this.busy.set(true);
      this.adminService
        .createAssignment({ personId: result.personId, taskId: result.taskId })
        .subscribe({
          next: () => {
            this.busy.set(false);
            this.showSuccess('Assignment created.');
            this.reloadAll();
          },
          error: (err: HttpErrorResponse) => {
            this.busy.set(false);
            this.showError(err, 'Failed to create assignment.');
          }
        });
    });
  }

  protected openEditAssignment(assignment: AdminTaskAssignment): void {
    const ref = this.dialog.open(AssignmentDialogComponent, {
      disableClose: false,
      autoFocus: true,
      data: {
        mode: 'edit',
        persons: this.persons(),
        tasks: this.tasks(),
        assignment
      }
    });

    ref.afterClosed().subscribe((result: AssignmentDialogResult | undefined) => {
      if (!result) {
        return;
      }
      this.busy.set(true);
      this.adminService
        .updateAssignment(assignment.id, {
          personId: result.personId,
          taskId: result.taskId,
          status: result.status
        })
        .subscribe({
          next: () => {
            this.busy.set(false);
            this.showSuccess('Assignment updated.');
            this.reloadAll();
          },
          error: (err: HttpErrorResponse) => {
            this.busy.set(false);
            this.showError(err, 'Failed to update assignment.');
          }
        });
    });
  }

  protected onSwapClick(assignment: AdminTaskAssignment): void {
    const selectedId = this.swapSelectionId();
    if (selectedId === null) {
      this.swapSelectionId.set(assignment.id);
      this.snackBar.open(
        `Select another assignment to swap chores with ${assignment.personName}.`,
        'Cancel',
        { duration: 4000 }
      );
      return;
    }

    if (selectedId === assignment.id) {
      this.swapSelectionId.set(null);
      return;
    }

    const first = this.assignments().find(a => a.id === selectedId);
    if (!first) {
      this.swapSelectionId.set(null);
      return;
    }

    this.openConfirm(
      'Swap Chores',
      `Swap chores between ${first.personName} (${first.taskName}) and ${assignment.personName} (${assignment.taskName})?`
    ).subscribe(confirmed => {
      if (!confirmed) {
        this.swapSelectionId.set(null);
        return;
      }
      this.busy.set(true);
      this.adminService
        .swapAssignments({ assignmentIdA: first.id, assignmentIdB: assignment.id })
        .subscribe({
          next: () => {
            this.busy.set(false);
            this.swapSelectionId.set(null);
            this.showSuccess('Chores swapped successfully.');
            this.reloadAll();
          },
          error: (err: HttpErrorResponse) => {
            this.busy.set(false);
            this.swapSelectionId.set(null);
            this.showError(err, 'Failed to swap assignments.');
          }
        });
    });
  }

  protected cancelSwap(): void {
    this.swapSelectionId.set(null);
  }

  protected confirmUnassign(assignment: AdminTaskAssignment): void {
    this.openConfirm(
      'Remove Assignment',
      `Unassign ${assignment.personName} from ${assignment.taskName}? Both the assignee and chore will be kept.`
    ).subscribe(confirmed => {
      if (!confirmed) {
        return;
      }
      this.busy.set(true);
      this.adminService.deleteAssignment(assignment.id).subscribe({
        next: () => {
          this.busy.set(false);
          this.showSuccess('Assignment removed.');
          this.reloadAll();
        },
        error: (err: HttpErrorResponse) => {
          this.busy.set(false);
          this.showError(err, 'Failed to remove assignment.');
        }
      });
    });
  }

  // --- Assignees (Persons) CRUD ---

  protected openCreatePerson(): void {
    const ref = this.dialog.open(EntityDialogComponent, {
      data: {
        title: 'Add Assignee',
        label: 'Name',
        placeholder: 'e.g., Alice',
        submitLabel: 'Add'
      }
    });

    ref.afterClosed().subscribe((result: EntityDialogResult | undefined) => {
      if (!result) {
        return;
      }
      this.busy.set(true);
      this.adminService.createPerson({ name: result.name }).subscribe({
        next: () => {
          this.busy.set(false);
          this.showSuccess(`Added assignee '${result.name}'.`);
          this.reloadAll();
        },
        error: (err: HttpErrorResponse) => {
          this.busy.set(false);
          this.showError(err, 'Failed to add assignee.');
        }
      });
    });
  }

  protected openEditPerson(person: AdminPerson): void {
    const ref = this.dialog.open(EntityDialogComponent, {
      data: {
        title: 'Rename Assignee',
        label: 'Name',
        placeholder: 'Enter name',
        initialName: person.name,
        submitLabel: 'Save'
      }
    });

    ref.afterClosed().subscribe((result: EntityDialogResult | undefined) => {
      if (!result) {
        return;
      }
      this.busy.set(true);
      this.adminService.updatePerson(person.id, { name: result.name }).subscribe({
        next: () => {
          this.busy.set(false);
          this.showSuccess('Assignee updated.');
          this.reloadAll();
        },
        error: (err: HttpErrorResponse) => {
          this.busy.set(false);
          this.showError(err, 'Failed to update assignee.');
        }
      });
    });
  }

  protected confirmDeletePerson(person: AdminPerson): void {
    const isAssigned = person.assignmentId !== null;
    const message = isAssigned
      ? `${person.name} is currently assigned to "${person.assignedTaskName}". Unassign and permanently delete ${person.name}?`
      : `Permanently delete assignee "${person.name}"?`;

    this.openConfirm('Delete Assignee', message).subscribe(confirmed => {
      if (!confirmed) {
        return;
      }
      this.busy.set(true);
      this.adminService.deletePerson(person.id, isAssigned).subscribe({
        next: () => {
          this.busy.set(false);
          this.showSuccess(`Deleted assignee '${person.name}'.`);
          this.reloadAll();
        },
        error: (err: HttpErrorResponse) => {
          this.busy.set(false);
          this.showError(err, 'Failed to delete assignee.');
        }
      });
    });
  }

  // --- Chores (Tasks) CRUD ---

  protected openCreateTask(): void {
    const ref = this.dialog.open(EntityDialogComponent, {
      data: {
        title: 'Add Chore',
        label: 'Chore Name',
        placeholder: 'e.g., Sweep Floors',
        submitLabel: 'Add'
      }
    });

    ref.afterClosed().subscribe((result: EntityDialogResult | undefined) => {
      if (!result) {
        return;
      }
      this.busy.set(true);
      this.adminService.createTask({ name: result.name }).subscribe({
        next: () => {
          this.busy.set(false);
          this.showSuccess(`Added chore '${result.name}'.`);
          this.reloadAll();
        },
        error: (err: HttpErrorResponse) => {
          this.busy.set(false);
          this.showError(err, 'Failed to add chore.');
        }
      });
    });
  }

  protected openEditTask(task: AdminTask): void {
    const ref = this.dialog.open(EntityDialogComponent, {
      data: {
        title: 'Edit Chore',
        label: 'Chore Name',
        placeholder: 'Enter chore name',
        initialName: task.name,
        showSequence: true,
        initialSequence: task.sequence,
        maxSequence: Math.max(0, this.tasks().length - 1),
        submitLabel: 'Save'
      }
    });

    ref.afterClosed().subscribe((result: EntityDialogResult | undefined) => {
      if (!result) {
        return;
      }
      this.busy.set(true);
      this.adminService
        .updateTask(task.id, { name: result.name, sequence: result.sequence })
        .subscribe({
          next: () => {
            this.busy.set(false);
            this.showSuccess('Chore updated.');
            this.reloadAll();
          },
          error: (err: HttpErrorResponse) => {
            this.busy.set(false);
            this.showError(err, 'Failed to update chore.');
          }
        });
    });
  }

  protected confirmDeleteTask(task: AdminTask): void {
    const isAssigned = task.assignmentId !== null;
    const message = isAssigned
      ? `"${task.name}" is currently assigned to ${task.assignedPersonName}. Unassign and permanently delete "${task.name}"?`
      : `Permanently delete chore "${task.name}"?`;

    this.openConfirm('Delete Chore', message).subscribe(confirmed => {
      if (!confirmed) {
        return;
      }
      this.busy.set(true);
      this.adminService.deleteTask(task.id, isAssigned).subscribe({
        next: () => {
          this.busy.set(false);
          this.showSuccess(`Deleted chore '${task.name}'.`);
          this.reloadAll();
        },
        error: (err: HttpErrorResponse) => {
          this.busy.set(false);
          this.showError(err, 'Failed to delete chore.');
        }
      });
    });
  }

  // --- Account Actions ---

  protected openChangePassword(): void {
    const ref = this.dialog.open(ChangePasswordDialogComponent, {
      disableClose: true
    });
    ref.afterClosed().subscribe(changed => {
      if (changed) {
        this.showSuccess('Password updated. Please sign in again.');
        void this.router.navigate(['/login']);
      }
    });
  }

  protected signOut(): void {
    this.authService.logout().subscribe();
  }

  // --- Helpers ---

  private openConfirm(header: string, message: string) {
    return this.dialog
      .open(ConfirmDialogComponent, {
        disableClose: true,
        autoFocus: false,
        hasBackdrop: true,
        data: { header, message }
      })
      .afterClosed();
  }

  private showSuccess(message: string): void {
    this.snackBar.open(message, 'OK', { duration: 3000 });
  }

  private showError(err: HttpErrorResponse, fallback: string): void {
    const body = err.error as ApiErrorResponse | null;
    this.snackBar.open(body?.message || fallback, 'Dismiss', { duration: 5000 });
  }
}
