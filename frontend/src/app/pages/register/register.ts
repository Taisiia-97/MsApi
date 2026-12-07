import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { errorMessage, fieldErrors, isServerUnreachable } from '../../core/http-errors';
import {
  hasOnlyAllowedCharacters,
  isValidPassword,
  PASSWORD_RULES,
  SPECIAL_CHARACTERS,
} from '../../core/password-rules';
import { Logo } from '../../shared/logo';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

@Component({
  selector: 'app-register',
  imports: [RouterLink, Logo],
  templateUrl: './register.html',
  styleUrl: './register.scss',
})
export class Register {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly specialCharacters = SPECIAL_CHARACTERS;

  protected readonly login = signal('');
  protected readonly password = signal('');
  protected readonly submitting = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly serverFieldErrors = signal<Record<string, string>>({});

  /** Each password rule with whether the current password meets it. */
  protected readonly rules = computed(() =>
    PASSWORD_RULES.map((rule) => ({ ...rule, met: rule.test(this.password()) })),
  );

  protected readonly invalidCharacters = computed(() => !hasOnlyAllowedCharacters(this.password()));

  protected readonly loginValid = computed(() => EMAIL_PATTERN.test(this.login().trim()));

  protected readonly canSubmit = computed(
    () => this.loginValid() && isValidPassword(this.password()) && !this.submitting(),
  );

  protected setLogin(value: string): void {
    this.login.set(value);
    this.serverFieldErrors.update(({ login: _, ...rest }) => rest);
  }

  protected setPassword(value: string): void {
    this.password.set(value);
    this.serverFieldErrors.update(({ password: _, ...rest }) => rest);
  }

  protected submit(event: Event): void {
    event.preventDefault();
    if (!this.canSubmit()) {
      return;
    }
    const login = this.login().trim();

    this.submitting.set(true);
    this.error.set(null);
    this.serverFieldErrors.set({});
    this.auth.register({ login, password: this.password() }).subscribe({
      next: () =>
        void this.router.navigate(['/sign-in'], { queryParams: { login, registered: 1 } }),
      error: (err: unknown) => {
        this.submitting.set(false);
        const fields = fieldErrors(err);
        if (Object.keys(fields).length > 0) {
          this.serverFieldErrors.set(fields);
        } else if (isServerUnreachable(err)) {
          this.error.set('Cannot reach the server. Is the backend running on port 3000?');
        } else if (errorMessage(err)?.toLowerCase().includes('duplicate')) {
          this.error.set('This login is already taken. Sign in or use another email.');
        } else {
          this.error.set('Could not create the account. Please try again.');
        }
      },
    });
  }
}
