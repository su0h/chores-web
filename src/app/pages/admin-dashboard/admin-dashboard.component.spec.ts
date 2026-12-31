import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DatePipe } from '@angular/common';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { provideRouter } from '@angular/router';
import { provideAnimations } from '@angular/platform-browser/animations';
import { AdminDashboardComponent } from './admin-dashboard.component';
import { AuthService } from '../../services/auth/auth.service';
import { AdminChoresService } from '../../services/admin/admin-chores.service';
import {
  AdminPerson,
  AdminTask,
  AdminTaskAssignmentListResponse
} from '../../models/admin.models';

describe('AdminDashboardComponent', () => {
  let fixture: ComponentFixture<AdminDashboardComponent>;
  let adminServiceSpy: jasmine.SpyObj<AdminChoresService>;

  const sampleAssignments: AdminTaskAssignmentListResponse = {
    lastModified: '2026-12-30T10:00:00',
    assignments: [
      { id: 10, personId: 1, personName: 'Alice', taskId: 100, taskName: 'Hain', status: 'PENDING' },
      { id: 11, personId: 2, personName: 'Bob', taskId: 101, taskName: 'Ligpit', status: 'DONE' }
    ]
  };
  const samplePersons: AdminPerson[] = [
    { id: 1, name: 'Alice', assignmentId: 10, assignedTaskId: 100, assignedTaskName: 'Hain' },
    { id: 2, name: 'Bob', assignmentId: 11, assignedTaskId: 101, assignedTaskName: 'Ligpit' }
  ];
  const sampleTasks: AdminTask[] = [
    { id: 100, name: 'Hain', sequence: 0, assignmentId: 10, assignedPersonId: 1, assignedPersonName: 'Alice' },
    { id: 101, name: 'Ligpit', sequence: 1, assignmentId: 11, assignedPersonId: 2, assignedPersonName: 'Bob' }
  ];

  beforeEach(async () => {
    adminServiceSpy = jasmine.createSpyObj<AdminChoresService>('AdminChoresService', [
      'listAssignments',
      'listPersons',
      'listTasks',
      'shiftForward',
      'unshift',
      'swapAssignments'
    ]);
    adminServiceSpy.listAssignments.and.returnValue(of(sampleAssignments));
    adminServiceSpy.listPersons.and.returnValue(of(samplePersons));
    adminServiceSpy.listTasks.and.returnValue(of(sampleTasks));

    const authMock = {
      user: signal({ username: 'admin', authMethod: 'local', roles: ['ROLE_ADMIN'] }).asReadonly(),
      logout: jasmine.createSpy('logout').and.returnValue(of(undefined))
    };

    await TestBed.configureTestingModule({
      imports: [AdminDashboardComponent],
      providers: [
        DatePipe,
        provideRouter([]),
        provideAnimations(),
        { provide: AuthService, useValue: authMock },
        { provide: AdminChoresService, useValue: adminServiceSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AdminDashboardComponent);
    fixture.detectChanges();
  });

  it('loads assignments, persons, and tasks on init', () => {
    expect(adminServiceSpy.listAssignments).toHaveBeenCalledTimes(1);
    expect(adminServiceSpy.listPersons).toHaveBeenCalledTimes(1);
    expect(adminServiceSpy.listTasks).toHaveBeenCalledTimes(1);

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Alice');
    expect(text).toContain('Hain');
    expect(text).toContain('Bob');
    expect(text).toContain('Ligpit');
  });

  it('switches between assignments, assignees, and chores tabs', () => {
    const component = fixture.componentInstance as unknown as {
      setTab(tab: 'assignments' | 'persons' | 'tasks'): void;
    };

    component.setTab('persons');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Add Assignee');

    component.setTab('tasks');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Add Chore');
  });

  it('activates and cancels swap selection cleanly', () => {
    const component = fixture.componentInstance as unknown as {
      onSwapClick(a: typeof sampleAssignments.assignments[0]): void;
      cancelSwap(): void;
      swapSelectionId(): number | null;
    };

    component.onSwapClick(sampleAssignments.assignments[0]);
    expect(component.swapSelectionId()).toBe(10);

    component.cancelSwap();
    expect(component.swapSelectionId()).toBeNull();
  });
});
