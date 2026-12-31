import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AdminPerson,
  AdminTask,
  AdminTaskAssignment,
  AdminTaskAssignmentListResponse,
  CreatePersonRequest,
  CreateTaskAssignmentRequest,
  CreateTaskRequest,
  SwapTaskAssignmentsRequest,
  UpdateTaskAssignmentRequest,
  UpdateTaskRequest
} from '../../models/admin.models';

@Injectable({
  providedIn: 'root'
})
export class AdminChoresService {
  private readonly http = inject(HttpClient);
  private readonly adminBase = `${environment.API_BASE_URL}/api/v1.0/admin`;
  private readonly taskAssignmentsBase = `${environment.API_BASE_URL}/api/v1.0/task-assignments`;

  // Persons (Assignees)
  public listPersons(): Observable<AdminPerson[]> {
    return this.http.get<AdminPerson[]>(`${this.adminBase}/persons`);
  }

  public createPerson(request: CreatePersonRequest): Observable<AdminPerson> {
    return this.http.post<AdminPerson>(`${this.adminBase}/persons`, request);
  }

  public updatePerson(id: number, request: CreatePersonRequest): Observable<AdminPerson> {
    return this.http.put<AdminPerson>(`${this.adminBase}/persons/${id}`, request);
  }

  public deletePerson(id: number, unassign = false): Observable<void> {
    const params = unassign ? new HttpParams().set('unassign', 'true') : undefined;
    return this.http.delete<void>(`${this.adminBase}/persons/${id}`, { params });
  }

  // Tasks (Chores)
  public listTasks(): Observable<AdminTask[]> {
    return this.http.get<AdminTask[]>(`${this.adminBase}/tasks`);
  }

  public createTask(request: CreateTaskRequest): Observable<AdminTask> {
    return this.http.post<AdminTask>(`${this.adminBase}/tasks`, request);
  }

  public updateTask(id: number, request: UpdateTaskRequest): Observable<AdminTask> {
    return this.http.put<AdminTask>(`${this.adminBase}/tasks/${id}`, request);
  }

  public deleteTask(id: number, unassign = false): Observable<void> {
    const params = unassign ? new HttpParams().set('unassign', 'true') : undefined;
    return this.http.delete<void>(`${this.adminBase}/tasks/${id}`, { params });
  }

  // Task Assignments
  public listAssignments(): Observable<AdminTaskAssignmentListResponse> {
    return this.http.get<AdminTaskAssignmentListResponse>(`${this.adminBase}/task-assignments`);
  }

  public createAssignment(request: CreateTaskAssignmentRequest): Observable<AdminTaskAssignment> {
    return this.http.post<AdminTaskAssignment>(`${this.adminBase}/task-assignments`, request);
  }

  public updateAssignment(id: number, request: UpdateTaskAssignmentRequest): Observable<AdminTaskAssignment> {
    return this.http.put<AdminTaskAssignment>(`${this.adminBase}/task-assignments/${id}`, request);
  }

  public swapAssignments(request: SwapTaskAssignmentsRequest): Observable<AdminTaskAssignmentListResponse> {
    return this.http.post<AdminTaskAssignmentListResponse>(
      `${this.adminBase}/task-assignments/swap`,
      request
    );
  }

  public deleteAssignment(id: number): Observable<void> {
    return this.http.delete<void>(`${this.adminBase}/task-assignments/${id}`);
  }

  // Rotation actions (protected by Bearer JWT)
  public shiftForward(): Observable<unknown> {
    return this.http.post(`${this.taskAssignmentsBase}/shift`, {});
  }

  public unshift(): Observable<unknown> {
    return this.http.post(`${this.taskAssignmentsBase}/unshift`, {});
  }
}
