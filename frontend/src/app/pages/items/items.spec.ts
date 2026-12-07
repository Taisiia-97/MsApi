import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { authInterceptor } from '../../core/auth.interceptor';
import { fakeJwt, testRoutes } from '../../testing/test-helpers';
import { Item } from '../../core/models';
import { Items } from './items';

const ITEMS: Item[] = [
  { id: '1', name: 'My item 1', description: null },
  { id: '2', name: 'My item 2', description: 'Second item' },
  { id: '3', name: 'Winter jacket', description: 'Warm' },
];

describe('Items', () => {
  let http: HttpTestingController;
  let token: string;

  beforeEach(() => {
    token = fakeJwt({ sub: 'user1@gmail.com', exp: Math.floor(Date.now() / 1000) + 3600 });
    localStorage.clear();
    localStorage.setItem('msapi.token', token);
    TestBed.configureTestingModule({
      imports: [Items],
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter(testRoutes),
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  async function render(items: Item[] = ITEMS) {
    const fixture = TestBed.createComponent(Items);
    fixture.detectChanges();
    const request = http.expectOne('/api/items');
    expect(request.request.headers.get('Authorization')).toBe(`Bearer ${token}`);
    request.flush(items);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const cards = () => Array.from(root.querySelectorAll('.item h3')).map((h) => h.textContent);
    return { fixture, root, cards };
  }

  it('lists the items with the token and shows the session info', async () => {
    const { root, cards } = await render();

    expect(cards()).toEqual(['My item 1', 'My item 2', 'Winter jacket']);
    expect(root.querySelector('.count')?.textContent).toContain('3 items');
    expect(root.querySelector('.item .none')?.textContent).toContain('No description');
    expect(root.querySelector('.user')?.textContent).toContain('user1@gmail.com');
    expect(root.querySelector('.status')?.textContent).toContain('60 min left');
  });

  it('filters by name', async () => {
    const { fixture, root, cards } = await render();
    const search = root.querySelector<HTMLInputElement>('input[type=search]')!;

    search.value = 'jacket';
    search.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(cards()).toEqual(['Winter jacket']);
    expect(root.querySelector('.count')?.textContent).toContain('1 of 3 items');
  });

  it('shows an empty state when there are no items', async () => {
    const { root } = await render([]);
    expect(root.querySelector('.empty')?.textContent).toContain('No items yet');
  });

  it('creates an item, omitting an empty description, then reloads the list', async () => {
    const { fixture, root } = await render();
    const name = root.querySelector<HTMLInputElement>('input[name=name]')!;
    name.value = '  Gloves  ';
    name.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    root.querySelector('aside form')!.dispatchEvent(new Event('submit'));

    const create = http.expectOne({ method: 'POST', url: '/api/items' });
    expect(create.request.body).toEqual({ name: 'Gloves' });
    create.flush(null, { status: 204, statusText: 'No Content' });
    http.expectOne({ method: 'GET', url: '/api/items' }).flush([...ITEMS]);
    await fixture.whenStable();

    expect(root.querySelector('aside [role=status]')?.textContent).toContain('Gloves');
    expect(name.value).toBe('');
  });

  it('does not send the form without a name', async () => {
    const { fixture, root } = await render();
    root.querySelector('aside form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    http.expectNone({ method: 'POST', url: '/api/items' });
    expect(root.querySelector('aside .field-error')?.textContent).toContain('Name is required');
  });
});
