import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { combineLatest } from 'rxjs';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faCheck,
  faCheckCircle,
  faClock,
  faExclamationTriangle,
  faRedo,
  faSpinner,
  faUser
} from '@fortawesome/free-solid-svg-icons';
import {
  CheckInService,
  TaskAcknowledgeResponse
} from '../../services/check-in/check-in.service';

export type CheckInViewState = 'loading' | 'pending' | 'done' | 'error';

@Component({
  selector: 'app-check-in',
  standalone: true,
  imports: [CommonModule, FontAwesomeModule],
  templateUrl: './check-in.component.html',
  styleUrl: './check-in.component.css'
})
export class CheckInComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly checkInService = inject(CheckInService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly faCheck = faCheck;
  protected readonly faCheckCircle = faCheckCircle;
  protected readonly faClock = faClock;
  protected readonly faExclamationTriangle = faExclamationTriangle;
  protected readonly faRedo = faRedo;
  protected readonly faSpinner = faSpinner;
  protected readonly faUser = faUser;

  protected readonly taskId = signal<string | null>(null);
  protected readonly viewState = signal<CheckInViewState>('loading');
  protected readonly chore = signal<TaskAcknowledgeResponse | null>(null);
  protected readonly errorTitle = signal<string>('Something went wrong');
  protected readonly errorMessage = signal<string>('');
  protected readonly canRetryLoad = signal(false);
  protected readonly submitting = signal(false);
  protected readonly submitError = signal<string | null>(null);
  protected readonly currentTime = signal(this.formatClock());

  ngOnInit(): void {
    const timer = setInterval(() => {
      this.currentTime.set(this.formatClock());
    }, 1000);
    this.destroyRef.onDestroy(() => clearInterval(timer));

    combineLatest([this.route.paramMap, this.route.queryParamMap])
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(([params, queryParams]) => {
        const rawId = params.get('taskId') ?? queryParams.get('taskId');
        const normalizedId = rawId?.trim() || null;
        this.taskId.set(normalizedId);
        this.loadChore(normalizedId);
      });
  }

  protected retryLoad(): void {
    this.loadChore(this.taskId());
  }

  protected onMarkDone(): void {
    const id = this.taskId();
    if (!id || this.submitting() || this.viewState() !== 'pending') {
      return;
    }

    this.submitting.set(true);
    this.submitError.set(null);

    this.checkInService.acknowledgeTask(id).subscribe({
      next: data => {
        this.submitting.set(false);
        this.chore.set(data);
        this.viewState.set('done');
      },
      error: () => {
        this.submitting.set(false);
        this.submitError.set('Could not mark this chore as done. Please try again.');
      }
    });
  }

  private loadChore(id: string | null): void {
    this.submitError.set(null);
    this.submitting.set(false);

    if (!id) {
      this.chore.set(null);
      this.errorTitle.set('Missing Chore ID');
      this.errorMessage.set('Please scan a valid chore QR code to check in.');
      this.canRetryLoad.set(false);
      this.viewState.set('error');
      return;
    }

    this.viewState.set('loading');
    this.checkInService.getCheckInInfo(id).subscribe({
      next: data => {
        this.chore.set(data);
        this.viewState.set(data.status === 'DONE' ? 'done' : 'pending');
      },
      error: (err: HttpErrorResponse) => {
        this.chore.set(null);
        if (err.status === 404 || err.status === 400) {
          this.errorTitle.set('Chore Not Found');
          this.errorMessage.set('This chore QR code is unrecognized or no longer active.');
          this.canRetryLoad.set(false);
        } else {
          this.errorTitle.set('Connection Failed');
          this.errorMessage.set('Unable to reach chores-host. Please check your connection and try again.');
          this.canRetryLoad.set(true);
        }
        this.viewState.set('error');
      }
    });
  }

  private formatClock(): string {
    return new Date().toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit'
    });
  }
}
