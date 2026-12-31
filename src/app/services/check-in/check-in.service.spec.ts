import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { CheckInService, TaskAcknowledgeResponse } from './check-in.service';

describe('CheckInService', () => {
  let service: CheckInService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });

    service = TestBed.inject(CheckInService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('fetches check-in info via GET /api/v1.0/task-assignments/acknowledge/:taskId', () => {
    const mockResponse: TaskAcknowledgeResponse = {
      taskId: 42,
      taskName: 'Take out trash',
      personName: 'Alex',
      status: 'PENDING'
    };

    let result: TaskAcknowledgeResponse | undefined;
    service.getCheckInInfo('42').subscribe(res => (result = res));

    const req = httpMock.expectOne('/api/v1.0/task-assignments/acknowledge/42');
    expect(req.request.method).toBe('GET');
    req.flush(mockResponse);

    expect(result).toEqual(mockResponse);
  });

  it('acknowledges a task via POST /api/v1.0/task-assignments/acknowledge/:taskId', () => {
    const mockResponse: TaskAcknowledgeResponse = {
      taskId: 42,
      taskName: 'Take out trash',
      personName: 'Alex',
      status: 'DONE'
    };

    let result: TaskAcknowledgeResponse | undefined;
    service.acknowledgeTask('42').subscribe(res => (result = res));

    const req = httpMock.expectOne('/api/v1.0/task-assignments/acknowledge/42');
    expect(req.request.method).toBe('POST');
    req.flush(mockResponse);

    expect(result).toEqual(mockResponse);
  });
});
