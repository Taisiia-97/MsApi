import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { fakeJwt, testRoutes } from '../testing/test-helpers';
import { AuthService, decodeJwt } from './auth.service';

describe('decodeJwt', () => {
  it('reads the subject and expiry', () => {
    expect(decodeJwt(fakeJwt({ sub: 'user1@gmail.com', exp: 1700000000 }))).toEqual({
      sub: 'user1@gmail.com',
      exp: 1700000000,
    });
  });

  it('returns null for something that is not a JWT', () => {
    expect(decodeJwt('not-a-token')).toBeNull();
    expect(decodeJwt('a.%%%.c')).toBeNull();
  });
});

describe('AuthService', () => {
  let http: HttpTestingController;

  function createService(): AuthService {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter(testRoutes)],
    });
    http = TestBed.inject(HttpTestingController);
    return TestBed.inject(AuthService);
  }

  beforeEach(() => localStorage.clear());
  afterEach(() => http.verify());

  it('is signed out without a token', () => {
    const auth = createService();
    expect(auth.isLoggedIn()).toBe(false);
    expect(auth.getToken()).toBeNull();
  });

  it('stores the token after signing in and exposes login and minutes left', () => {
    const auth = createService();
    const token = fakeJwt({ sub: 'user1@gmail.com', exp: Math.floor(Date.now() / 1000) + 3600 });

    auth.signIn({ login: 'user1@gmail.com', password: 'Kotekkkkkkkkkk12!' }).subscribe();
    const request = http.expectOne('/api/login');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      login: 'user1@gmail.com',
      password: 'Kotekkkkkkkkkk12!',
    });
    request.flush({ token });

    expect(auth.isLoggedIn()).toBe(true);
    expect(auth.login()).toBe('user1@gmail.com');
    expect(auth.minutesLeft()).toBe(60);
    expect(auth.getToken()).toBe(token);
    expect(localStorage.getItem('msapi.token')).toBe(token);
  });

  it('treats an expired stored token as signed out', () => {
    localStorage.setItem(
      'msapi.token',
      fakeJwt({ sub: 'user1@gmail.com', exp: Math.floor(Date.now() / 1000) - 10 }),
    );
    const auth = createService();
    expect(auth.isLoggedIn()).toBe(false);
    expect(auth.getToken()).toBeNull();
  });

  it('clears the token on logout', () => {
    localStorage.setItem(
      'msapi.token',
      fakeJwt({ sub: 'user1@gmail.com', exp: Math.floor(Date.now() / 1000) + 3600 }),
    );
    const auth = createService();
    expect(auth.isLoggedIn()).toBe(true);

    auth.logout();

    expect(auth.isLoggedIn()).toBe(false);
    expect(localStorage.getItem('msapi.token')).toBeNull();
  });
});
