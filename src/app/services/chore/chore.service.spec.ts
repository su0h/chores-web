import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { ChoreService } from './chore.service';
import { environment } from '../../../environments/environment';

describe('ChoreService', () => {
  let service: ChoreService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(ChoreService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created and fetch task assignments from API_BASE_URL', () => {
    const req = httpMock.expectOne(`${environment.API_BASE_URL}/api/v1.0/task-assignments`);
    expect(req.request.method).toBe('GET');
    req.flush({ lastModified: '2026-12-30T10:00:00', taskAssignments: [] });
    expect(service).toBeTruthy();
  });
});
