import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { SLOW_REQUEST_MS } from './core/server-status';
import {
  GIVE_UP_AFTER_MS,
  RETRY_EVERY_MS,
  serverWakeInterceptor,
} from './core/server-wake.interceptor';
import { testRoutes } from './testing/test-helpers';

const WAKE_URL = '/api/v3/api-docs';
const ASLEEP = { status: 503, statusText: 'Service Unavailable' };

describe('App while the server wakes up', () => {
  let http: HttpTestingController;
  let fixture: ComponentFixture<App>;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideHttpClient(withInterceptors([serverWakeInterceptor])),
        provideHttpClientTesting(),
        provideRouter(testRoutes),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(App);
    fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
    vi.useRealTimers();
  });

  function bannerShown(): boolean {
    fixture.detectChanges();
    return fixture.nativeElement.textContent.includes('The server is waking up, please wait.');
  }

  it('shows no banner when the server answers quickly', () => {
    vi.advanceTimersByTime(SLOW_REQUEST_MS - 1);
    http.expectOne(WAKE_URL).flush('{}');
    vi.advanceTimersByTime(SLOW_REQUEST_MS);

    expect(bannerShown()).toBe(false);
  });

  it('shows the banner for a slow answer and hides it when the answer comes', () => {
    vi.advanceTimersByTime(SLOW_REQUEST_MS);
    expect(bannerShown()).toBe(true);

    http.expectOne(WAKE_URL).flush('{}');
    expect(bannerShown()).toBe(false);
  });

  it('keeps the banner until every slow request has ended', () => {
    TestBed.inject(HttpClient).get('/api/wishlists').subscribe();
    vi.advanceTimersByTime(SLOW_REQUEST_MS);

    http.expectOne(WAKE_URL).flush('{}');
    expect(bannerShown()).toBe(true);

    http.expectOne('/api/wishlists').flush([]);
    expect(bannerShown()).toBe(false);
  });

  it('tries again while the server cannot be reached', () => {
    http.expectOne(WAKE_URL).flush('', ASLEEP);
    vi.advanceTimersByTime(RETRY_EVERY_MS);
    expect(bannerShown()).toBe(true);

    http.expectOne(WAKE_URL).flush('{}');
    expect(bannerShown()).toBe(false);
  });

  it('gives up after the time limit and hides the banner', () => {
    vi.advanceTimersByTime(GIVE_UP_AFTER_MS);
    http.expectOne(WAKE_URL).flush('', ASLEEP);

    vi.advanceTimersByTime(RETRY_EVERY_MS);
    http.expectNone(WAKE_URL);
    expect(bannerShown()).toBe(false);
  });

  it('repeats signing in but never a request that changes data', () => {
    http.expectOne(WAKE_URL).flush('{}');
    const client = TestBed.inject(HttpClient);
    const addFailed = vi.fn();
    client.post('/api/login', {}).subscribe();
    client.post('/api/items', {}).subscribe({ error: addFailed });

    http.expectOne('/api/login').flush('', ASLEEP);
    http.expectOne('/api/items').flush('', ASLEEP);
    expect(addFailed).toHaveBeenCalledOnce();

    vi.advanceTimersByTime(RETRY_EVERY_MS);
    http.expectOne('/api/login').flush({ token: 't' });
    http.expectNone('/api/items');
  });

  it('does not repeat a wrong password', () => {
    http.expectOne(WAKE_URL).flush('{}');
    const failed = vi.fn();
    TestBed.inject(HttpClient).post('/api/login', {}).subscribe({ error: failed });

    http.expectOne('/api/login').flush('', { status: 401, statusText: 'Unauthorized' });

    expect(failed).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(RETRY_EVERY_MS);
  });
});
