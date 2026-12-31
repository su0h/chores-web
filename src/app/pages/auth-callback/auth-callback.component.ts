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
    <div class="min-h-screen bg-stone-100 flex items-center justify-center px-4">
      <div class="bg-white border-2 border-stone-950 rounded-2xl shadow-lg px-8 py-10 text-center max-w-sm w-full">
        <fa-icon [icon]="faSpinner" [spin]="true" class="text-3xl text-stone-950 mb-4"></fa-icon>
        <p class="text-sm font-medium text-stone-700 m-0">
          Completing Pocket ID sign-in…
        </p>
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
