import { Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faSpinner } from '@fortawesome/free-solid-svg-icons';
import { AuthService } from '../../services/auth/auth.service';

@Component({
  selector: 'app-auth-callback',
  standalone: true,
  imports: [FontAwesomeModule],
  template: `
    <main class="min-h-screen flex items-center justify-center p-5">
      <div class="ui-card p-8 max-w-[380px] w-full flex flex-col items-center text-center gap-4">
        <div class="ui-brand-mark" aria-hidden="true">
          <fa-icon [icon]="faSpinner" animation="spin" class="text-sm"></fa-icon>
        </div>
        <div>
          <h1 class="ui-heading text-lg font-bold m-0">Completing sign-in</h1>
          <p class="text-sm text-slate-500 mt-1 mb-0">
            Completing Pocket ID sign-in…
          </p>
        </div>
      </div>
    </main>
  `
})
export class AuthCallbackComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly faSpinner = faSpinner;

  ngOnInit(): void {
    this.authService.refresh().subscribe(ok => {
      if (ok) {
        void this.router.navigate(['/admin'], { replaceUrl: true });
      } else {
        void this.router.navigate(['/login'], {
          queryParams: { error: 'oidc_failed' },
          replaceUrl: true
        });
      }
    });
  }
}
