import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { isServerUnreachable } from '../../core/http-errors';
import { Logo } from '../../shared/logo';

@Component({
  selector: 'app-sign-in',
  imports: [RouterLink, Logo],
  templateUrl: './sign-in.html',
  styleUrl: './sign-in.scss',
})
export class SignIn implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  /** Query params set by the register page after an account is created. */
  readonly registeredLogin = input<string | undefined>(undefined, { alias: 'login' });
  readonly registered = input<string | undefined>();

  protected readonly login = signal('');
  protected readonly password = signal('');
  protected readonly submitting = signal(false);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.login.set(this.registeredLogin() ?? '');
  }

  protected submit(event: Event): void {
    event.preventDefault();
    const login = this.login().trim();
    const password = this.password();
    if (!login || !password) {
      this.error.set('Enter your login and password.');
      return;
    }

    this.submitting.set(true);
    this.error.set(null);
    this.auth.signIn({ login, password }).subscribe({
      next: () => void this.router.navigate(['/items']),
      error: (err: unknown) => {
        this.submitting.set(false);
        if (err instanceof HttpErrorResponse && err.status === 401) {
          this.error.set('Wrong login or password. Please try again.');
        } else if (isServerUnreachable(err)) {
          this.error.set('Cannot reach the server. Is the backend running on port 3000?');
        } else {
          this.error.set('Something went wrong. Please try again.');
        }
      },
    });
  }
}
