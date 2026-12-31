import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { TaskAssignmentStatus } from '../../models/admin.models';

export interface TaskAcknowledgeResponse {
  taskId: number;
  taskName: string;
  personName: string | null;
  status: TaskAssignmentStatus;
}

@Injectable({
  providedIn: 'root'
})
export class CheckInService {
  private readonly http = inject(HttpClient);
  private readonly acknowledgeBase = `${environment.API_BASE_URL}/api/v1.0/task-assignments/acknowledge`;

  public getCheckInInfo(taskId: string): Observable<TaskAcknowledgeResponse> {
    return this.http.get<TaskAcknowledgeResponse>(
      `${this.acknowledgeBase}/${encodeURIComponent(taskId)}`
    );
  }

  public acknowledgeTask(taskId: string): Observable<TaskAcknowledgeResponse> {
    return this.http.post<TaskAcknowledgeResponse>(
      `${this.acknowledgeBase}/${encodeURIComponent(taskId)}`,
      {}
    );
  }
}
