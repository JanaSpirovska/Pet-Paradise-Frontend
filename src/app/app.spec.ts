import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { AuthService } from './core/services/authService';
import { StoreService } from './core/services/storeService';

describe('App', () => {
  let fixture: ComponentFixture<App>;
  const globalError = signal<string | null>('Access denied: Staff role required.');

  beforeEach(async () => {
    globalError.set('Access denied: Staff role required.');
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            isLoggedIn: () => true,
            isStaff: () => false,
            userName: () => 'Marko',
            role: () => 'ADOPTER',
            globalError,
            setGlobalError: (message: string | null) => globalError.set(message),
            logout: vi.fn()
          }
        },
        { provide: StoreService, useValue: { totalItems: () => 0 } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(App);
    fixture.detectChanges();
  });

  it('shows and dismisses global access messages outside the login page', () => {
    const alert = fixture.nativeElement.querySelector('[role="alert"]') as HTMLElement;
    expect(alert.textContent).toContain('Access denied');

    const dismissButton = alert.querySelector('button') as HTMLButtonElement;
    dismissButton.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
  });
});
