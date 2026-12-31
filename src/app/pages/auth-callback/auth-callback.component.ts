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
    <div class="min-h-screen flex items-center justify-center p-5">
      <div class="retro-card p-6 pb-7 max-w-[400px] w-full flex flex-col gap-5 text-center">
        <div class="retro-status-bar">
          <span>OIDC</span>
          <span>[ AUTH CALLBACK ]</span>
        </div>

        <div class="retro-nav-header">POCKET ID AUTH</div>

        <div class="retro-block p-7 flex flex-col items-center justify-center gap-3 min-h-[150px]">
          <fa-icon [icon]="faSpinner" [spin]="true" class="text-4xl text-black"></fa-icon>
          <p class="text-2xl m-0">
            Completing Pocket ID sign-in…
          </p>
        </div>

        <div class="text-lg">PLEASE WAIT...</div>
      </div>
    </div>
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
