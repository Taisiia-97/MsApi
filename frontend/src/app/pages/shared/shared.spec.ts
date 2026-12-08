import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { authInterceptor } from '../../core/auth.interceptor';
import { SharedWishlist } from '../../core/models';
import { testRoutes } from '../../testing/test-helpers';
import { Shared } from './shared';

const LIST: SharedWishlist = {
  title: 'My 30th birthday',
  occasion: 'Birthday',
  eventDate: '2027-01-12',
  items: [
    {
      id: '1',
      name: 'Headphones',
      url: 'https://www.example-electronics.pl/x',
      price: 899,
      priority: 'MUST_HAVE',
      description: 'Black',
    },
    {
      id: '2',
      name: 'Board game',
      url: null,
      price: null,
      priority: 'NICE_TO_HAVE',
      description: null,
    },
  ],
};

describe('Shared', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [Shared],
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter(testRoutes),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ token: 'k3x9q2m7a1zp' }) } },
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  async function render() {
    const fixture = TestBed.createComponent(Shared);
    fixture.detectChanges();
    return { fixture, root: fixture.nativeElement as HTMLElement };
  }

  it('shows the shared list without signing in', async () => {
    const { fixture, root } = await render();
    const request = http.expectOne('/api/shared/k3x9q2m7a1zp?sort=priority');
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush(LIST);
    await fixture.whenStable();

    expect(root.querySelector('.occasion')?.textContent).toContain('BIRTHDAY · 12 JANUARY');
    expect(root.querySelector('h1')?.textContent).toContain('My 30th birthday');
    expect(root.querySelector('.count')?.textContent).toContain('2 wishes');
    expect(Array.from(root.querySelectorAll('.item h3')).map((h) => h.textContent?.trim())).toEqual(
      ['Headphones', 'Board game'],
    );
    expect(root.querySelector<HTMLAnchorElement>('.shop')?.href).toBe(
      'https://www.example-electronics.pl/x',
    );
    expect(root.querySelector('[aria-label^="Edit"], [aria-label^="Delete"]')).toBeNull();
  });

  it('reloads with the chosen sort', async () => {
    const { fixture, root } = await render();
    http.expectOne('/api/shared/k3x9q2m7a1zp?sort=priority').flush(LIST);
    await fixture.whenStable();

    Array.from(root.querySelectorAll<HTMLButtonElement>('.chip'))
      .find((b) => b.textContent?.includes('Newest'))!
      .click();
    http.expectOne('/api/shared/k3x9q2m7a1zp?sort=newest').flush(LIST);
  });

  it('says the list is not available for an unknown or closed link', async () => {
    const { fixture, root } = await render();
    http
      .expectOne('/api/shared/k3x9q2m7a1zp?sort=priority')
      .flush(
        { message: 'This wishlist is not available.' },
        { status: 404, statusText: 'Not Found' },
      );
    await fixture.whenStable();

    expect(root.querySelector('.empty')?.textContent).toContain('This wishlist is not available');
  });
});
