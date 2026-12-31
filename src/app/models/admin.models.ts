export type TaskAssignmentStatus = 'PENDING' | 'DONE';

export interface AdminPerson {
  id: number;
  name: string;
  assignmentId: number | null;
  assignedTaskId: number | null;
  assignedTaskName: string | null;
}

export interface AdminTask {
  id: number;
  name: string;
  sequence: number;
  assignmentId: number | null;
  assignedPersonId: number | null;
  assignedPersonName: string | null;
}

export interface AdminTaskAssignment {
  id: number;
  personId: number;
  personName: string;
  taskId: number;
  taskName: string;
  status: TaskAssignmentStatus;
}

export interface AdminTaskAssignmentListResponse {
  lastModified: string;
  assignments: AdminTaskAssignment[];
}

export interface CreatePersonRequest {
  name: string;
}

export interface CreateTaskRequest {
  name: string;
}

export interface UpdateTaskRequest {
  name: string;
  sequence?: number;
}

export interface CreateTaskAssignmentRequest {
  personId: number;
  taskId: number;
}

export interface UpdateTaskAssignmentRequest {
  personId: number;
  taskId: number;
  status?: TaskAssignmentStatus;
}

export interface SwapTaskAssignmentsRequest {
  assignmentIdA: number;
  assignmentIdB: number;
}

export interface ApiErrorResponse {
  timestamp?: string;
  status?: number;
  error?: string;
  message?: string;
  path?: string;
}
