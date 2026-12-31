import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  ActivatedRoute,
  Router,
  convertToParamMap,
  provideRouter
} from '@angular/router';
import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { CheckInComponent } from './check-in.component';
import {
  CheckInService,
  TaskAcknowledgeResponse
} from '../../services/check-in/check-in.service';
import { routes } from '../../app.routes';

describe('CheckInComponent', () => {
  let fixture: ComponentFixture<CheckInComponent>;
  let checkInServiceSpy: jasmine.SpyObj<CheckInService>;
  let paramMap$: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  let queryParamMap$: BehaviorSubject<ReturnType<typeof convertToParamMap>>;

  const setup = async (
    params: Record<string, string> = {},
    queryParams: Record<string, string> = {}
  ) => {
    paramMap$ = new BehaviorSubject(convertToParamMap(params));
    queryParamMap$ = new BehaviorSubject(convertToParamMap(queryParams));
    checkInServiceSpy = jasmine.createSpyObj<CheckInService>('CheckInService', [
      'getCheckInInfo',
      'acknowledgeTask'
    ]);

    await TestBed.configureTestingModule({
      imports: [CheckInComponent],
      providers: [
        { provide: CheckInService, useValue: checkInServiceSpy },
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: paramMap$.asObservable(),
            queryParamMap: queryParamMap$.asObservable()
          }
        }
      ]
    }).compileComponents();
  };

  it('shows an error when taskId is missing', async () => {
    await setup();
    fixture = TestBed.createComponent(CheckInComponent);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Missing Chore ID');
    expect(checkInServiceSpy.getCheckInInfo).not.toHaveBeenCalled();
  });

  it('loads pending chore from query param and marks it done on click', async () => {
    await setup({}, { taskId: '7' });
    const pendingChore: TaskAcknowledgeResponse = {
      taskId: 7,
      taskName: 'Wash dishes',
      personName: 'Sam',
      status: 'PENDING'
    };
    const doneChore: TaskAcknowledgeResponse = {
      ...pendingChore,
      status: 'DONE'
    };
    checkInServiceSpy.getCheckInInfo.and.returnValue(of(pendingChore));
    checkInServiceSpy.acknowledgeTask.and.returnValue(of(doneChore));

    fixture = TestBed.createComponent(CheckInComponent);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(checkInServiceSpy.getCheckInInfo).toHaveBeenCalledWith('7');
    expect(el.textContent).toContain('Wash dishes');
    expect(el.textContent).toContain('Sam');
    expect(el.textContent).toContain('Mark as Done');

    const btn = el.querySelector('button') as HTMLButtonElement;
    btn.click();
    fixture.detectChanges();

    expect(checkInServiceSpy.acknowledgeTask).toHaveBeenCalledWith('7');
    expect(el.textContent).toContain('Completed');
    expect(el.textContent).toContain('All set! This chore has been marked as done.');
  });

  it('loads chore from path param /check-in/:taskId when already DONE', async () => {
    await setup({ taskId: '12' }, {});
    checkInServiceSpy.getCheckInInfo.and.returnValue(
      of({
        taskId: 12,
        taskName: 'Vacuum living room',
        personName: 'Jordan',
        status: 'DONE'
      })
    );

    fixture = TestBed.createComponent(CheckInComponent);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(checkInServiceSpy.getCheckInInfo).toHaveBeenCalledWith('12');
    expect(text).toContain('Vacuum living room');
    expect(text).toContain('Completed');
    expect(text).not.toContain('Mark as Done');
  });

  it('shows not found message on 404 response', async () => {
    await setup({}, { taskId: '999' });
    checkInServiceSpy.getCheckInInfo.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 404 }))
    );

    fixture = TestBed.createComponent(CheckInComponent);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Chore Not Found');
  });

  it('redirects /check-in.html?taskId=5 to /check-in?taskId=5', async () => {
    await TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    }).compileComponents();

    const router = TestBed.inject(Router);
    await router.navigateByUrl('/check-in.html?taskId=5');
    expect(router.url).toBe('/check-in?taskId=5');
  });
});
