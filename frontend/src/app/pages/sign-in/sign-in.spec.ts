import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { testRoutes } from '../../testing/test-helpers';
import { provideRouter } from '@angular/router';
import { SignIn } from './sign-in';

describe('SignIn', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [SignIn],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter(testRoutes)],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function type(root: HTMLElement, selector: string, value: string): void {
    const input = root.querySelector<HTMLInputElement>(selector)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  it('shows an error when the backend rejects the credentials', async () => {
    const fixture = TestBed.createComponent(SignIn);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;

    type(root, 'input[name=login]', 'user1@gmail.com');
    type(root, 'input[name=password]', 'WrongPassword1!');
    root.querySelector('form')!.dispatchEvent(new Event('submit'));

    http
      .expectOne('/api/login')
      .flush({ message: 'Bad credentials' }, { status: 401, statusText: 'Unauthorized' });
    await fixture.whenStable();

    expect(root.querySelector('[role=alert]')?.textContent).toContain('Wrong login or password');
  });

  it('asks for both fields before calling the backend', async () => {
    const fixture = TestBed.createComponent(SignIn);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;

    root.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    http.expectNone('/api/login');
    expect(root.querySelector('[role=alert]')?.textContent).toContain(
      'Enter your login and password',
    );
  });

  it('prefills the login and confirms the new account after registering', async () => {
    const fixture = TestBed.createComponent(SignIn);
    fixture.componentRef.setInput('login', 'new@test.com');
    fixture.componentRef.setInput('registered', '1');
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector<HTMLInputElement>('input[name=login]')!.value).toBe('new@test.com');
    expect(root.querySelector('[role=status]')?.textContent).toContain('Account created');
  });
});
