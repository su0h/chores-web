import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { LoginComponent } from './login.component';
import { AuthService } from '../../services/auth/auth.service';
import { signal } from '@angular/core';

describe('LoginComponent', () => {
  let fixture: ComponentFixture<LoginComponent>;

  it('shows Pocket ID button when pocketIdEnabled is true', async () => {
    const authMock = {
      authConfig: signal({ localEnabled: true, pocketIdEnabled: true }).asReadonly(),
      login: jasmine.createSpy('login'),
      loginWithPocketId: jasmine.createSpy('loginWithPocketId')
    };

    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Sign in with Pocket ID');
  });

  it('hides Pocket ID button when pocketIdEnabled is false', async () => {
    const authMock = {
      authConfig: signal({ localEnabled: true, pocketIdEnabled: false }).asReadonly(),
      login: jasmine.createSpy('login'),
      loginWithPocketId: jasmine.createSpy('loginWithPocketId')
    };

    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).not.toContain('Sign in with Pocket ID');
  });
});
