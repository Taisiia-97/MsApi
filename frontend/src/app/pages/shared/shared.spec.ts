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
      reserved: false,
    },
    {
      id: '2',
      name: 'Board game',
      url: null,
      price: null,
      priority: 'NICE_TO_HAVE',
      description: null,
      reserved: true,
    },
  ],
};

const URL = '/api/shared/k3x9q2m7a1zp?sort=priority';
const RESERVATION = '/api/shared/k3x9q2m7a1zp/items/1/reservation';
const withFirst = (reserved: boolean): SharedWishlist => ({
  ...LIST,
  items: [{ ...LIST.items[0], reserved }, LIST.items[1]],
});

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

  afterEach(() => {
    http.verify();
    vi.restoreAllMocks();
  });

  async function render() {
    const fixture = TestBed.createComponent(Shared);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const card = (index: number) => root.querySelectorAll<HTMLElement>('.item')[index];
    const button = (scope: HTMLElement, text: string) =>
      Array.from(scope.querySelectorAll<HTMLButtonElement>('button')).find(
        (b) => b.textContent?.trim() === text,
      );
    return { fixture, root, card, button };
  }

  async function renderLoaded(list: SharedWishlist = LIST) {
    const rendered = await render();
    http.expectOne(URL).flush(list);
    await rendered.fixture.whenStable();
    return rendered;
  }

  async function openForm(name: string) {
    const rendered = await renderLoaded();
    rendered.button(rendered.card(0), 'Reserve')!.click();
    await rendered.fixture.whenStable();
    const input = rendered.card(0).querySelector<HTMLInputElement>('input[name=name]')!;
    input.value = name;
    input.dispatchEvent(new Event('input'));
    rendered.card(0).querySelector('form')!.dispatchEvent(new Event('submit'));
    return rendered;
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

  it('offers Reserve on free wishes and shows taken ones as already reserved', async () => {
    const { card, button } = await renderLoaded();

    expect(button(card(0), 'Reserve')).toBeDefined();
    expect(button(card(1), 'Already reserved')?.disabled).toBe(true);
    expect(card(1).textContent).not.toContain('Reserved by');
  });

  it('reserves with a name and keeps the cancel code in this browser', async () => {
    const { fixture, card } = await openForm('  Anna ');

    const request = http.expectOne({ method: 'POST', url: RESERVATION });
    expect(request.request.body).toEqual({ name: 'Anna' });
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({ cancelCode: 'secret-code' }, { status: 201, statusText: 'Created' });
    http.expectOne(URL).flush(withFirst(true));
    await fixture.whenStable();

    expect(card(0).textContent).toContain('Reserved by you');
    expect(card(0).textContent).toContain('Cancel reservation');
    expect(JSON.parse(localStorage.getItem('msapi.reservations.k3x9q2m7a1zp')!)).toEqual({
      '1': 'secret-code',
    });
  });

  it('does not reserve without a name', async () => {
    const { fixture, card } = await openForm('   ');
    await fixture.whenStable();

    http.expectNone({ method: 'POST' });
    expect(card(0).querySelector('.field-error')?.textContent).toContain('Please enter your name');
  });

  it('reloads and explains when someone else was faster', async () => {
    const { fixture, card, button } = await openForm('Ola');

    http
      .expectOne({ method: 'POST', url: RESERVATION })
      .flush(
        { message: 'Someone has already reserved this wish.' },
        { status: 409, statusText: 'Conflict' },
      );
    http.expectOne(URL).flush(withFirst(true));
    await fixture.whenStable();

    expect(card(0).querySelector('.notice')?.textContent).toContain(
      'Someone reserved this a moment ago',
    );
    expect(button(card(0), 'Already reserved')?.disabled).toBe(true);
    expect(localStorage.getItem('msapi.reservations.k3x9q2m7a1zp')).toBeNull();
  });

  it('shows your reservation after a reload and cancels it with the stored code', async () => {
    localStorage.setItem('msapi.reservations.k3x9q2m7a1zp', JSON.stringify({ '1': 'secret-code' }));
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
    const { fixture, card, button } = await renderLoaded(withFirst(true));
    expect(card(0).textContent).toContain('Reserved by you');

    button(card(0), 'Cancel reservation')!.click();

    expect(confirmSpy).toHaveBeenCalledWith('Cancel your reservation?');
    const request = http.expectOne({ method: 'DELETE', url: RESERVATION });
    expect(request.request.headers.get('X-Cancel-Code')).toBe('secret-code');
    request.flush(null, { status: 204, statusText: 'No Content' });
    http.expectOne(URL).flush(withFirst(false));
    await fixture.whenStable();

    expect(button(card(0), 'Reserve')).toBeDefined();
    expect(localStorage.getItem('msapi.reservations.k3x9q2m7a1zp')).toBeNull();
  });

  it('keeps the reservation when the cancel is not confirmed', async () => {
    localStorage.setItem('msapi.reservations.k3x9q2m7a1zp', JSON.stringify({ '1': 'secret-code' }));
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    const { card, button } = await renderLoaded(withFirst(true));

    button(card(0), 'Cancel reservation')!.click();

    http.expectNone({ method: 'DELETE' });
  });
});
