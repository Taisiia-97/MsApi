import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { testRoutes } from '../../testing/test-helpers';
import { provideRouter, Router } from '@angular/router';
import { Register } from './register';

describe('Register', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [Register],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter(testRoutes)],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  async function render() {
    const fixture = TestBed.createComponent(Register);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const type = async (name: string, value: string) => {
      const input = root.querySelector<HTMLInputElement>(`input[name=${name}]`)!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
      await fixture.whenStable();
    };
    const metRules = () =>
      Array.from(root.querySelectorAll('.rules li.met')).map((li) => li.textContent!.trim());
    const button = () => root.querySelector<HTMLButtonElement>('button[type=submit]')!;
    return { fixture, root, type, metRules, button };
  }

  it('turns each rule green as the password meets it', async () => {
    const { type, metRules } = await render();

    await type('password', 'abc1');
    expect(metRules()).toEqual([
      expect.stringContaining('Lowercase letter'),
      expect.stringContaining('Digit'),
    ]);

    await type('password', 'Abcdefg1!');
    expect(metRules()).toHaveLength(5);
  });

  it('enables the button only for a valid email and password', async () => {
    const { type, button } = await render();
    expect(button().disabled).toBe(true);

    await type('login', 'new@test.com');
    await type('password', 'weak');
    expect(button().disabled).toBe(true);

    await type('password', 'Postman123!');
    expect(button().disabled).toBe(false);
  });

  it('goes to sign-in with the login prefilled after the account is created', async () => {
    const { root, type } = await render();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    await type('login', 'new@test.com');
    await type('password', 'Postman123!');
    root.querySelector('form')!.dispatchEvent(new Event('submit'));

    const request = http.expectOne('/api/register');
    expect(request.request.body).toEqual({ login: 'new@test.com', password: 'Postman123!' });
    request.flush(null, { status: 204, statusText: 'No Content' });

    expect(navigate).toHaveBeenCalledWith(['/sign-in'], {
      queryParams: { login: 'new@test.com', registered: 1 },
    });
  });

  it('explains when the login is already taken', async () => {
    const { fixture, root, type } = await render();

    await type('login', 'user1@gmail.com');
    await type('password', 'Postman123!');
    root.querySelector('form')!.dispatchEvent(new Event('submit'));
    http
      .expectOne('/api/register')
      .flush(
        { message: "Duplicate entry 'user1@gmail.com' for key 'users.login'" },
        { status: 400, statusText: 'Bad Request' },
      );
    await fixture.whenStable();

    expect(root.querySelector('[role=alert]')?.textContent).toContain('already taken');
  });
});
