import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { authInterceptor } from '../../core/auth.interceptor';
import { fakeJwt, testRoutes } from '../../testing/test-helpers';
import { Item } from '../../core/models';
import { Items } from './items';

const item = (overrides: Partial<Item> & Pick<Item, 'id' | 'name'>): Item => ({
  url: null,
  price: null,
  priority: 'NICE_TO_HAVE',
  description: null,
  createdAt: '2026-12-08T10:00:00Z',
  ...overrides,
});

const ITEMS: Item[] = [
  item({
    id: '1',
    name: 'Headphones',
    priority: 'MUST_HAVE',
    price: 899,
    url: 'https://www.example-electronics.pl/x',
    description: 'Black',
  }),
  item({ id: '2', name: 'My item 2', description: 'Second item', price: 1856.5 }),
  item({ id: '3', name: 'Winter jacket' }),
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

  afterEach(() => {
    http.verify();
    vi.restoreAllMocks();
  });

  async function render(items: Item[] = ITEMS) {
    const fixture = TestBed.createComponent(Items);
    fixture.detectChanges();
    const request = http.expectOne('/api/items?sort=priority');
    expect(request.request.headers.get('Authorization')).toBe(`Bearer ${token}`);
    request.flush(items);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const cards = () => Array.from(root.querySelectorAll('.item h3')).map((h) => h.textContent?.trim());
    const type = async (selector: string, value: string) => {
      const input = root.querySelector<HTMLInputElement | HTMLTextAreaElement>(selector)!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
      await fixture.whenStable();
    };
    const submit = () => root.querySelector('aside form')!.dispatchEvent(new Event('submit'));
    return { fixture, root, cards, type, submit };
  }

  it('lists the items with the token and shows the session info', async () => {
    const { root, cards } = await render();

    expect(cards()).toEqual(['Headphones', 'My item 2', 'Winter jacket']);
    expect(root.querySelector('.count')?.textContent).toContain('3 items');
    expect(root.querySelector('.user')?.textContent).toContain('user1@gmail.com');
    expect(root.querySelector('.status')?.textContent).toContain('60 min left');
  });

  it('shows priority, price, note and the shop link', async () => {
    const { root } = await render();
    const [first, second, third] = Array.from(root.querySelectorAll('.item'));

    expect(first.querySelector('.badge')?.textContent).toContain('Must have');
    expect(first.querySelector('.price')?.textContent?.replace(/\s/g, ' ')).toContain('899 zł');
    expect(first.querySelector<HTMLAnchorElement>('.shop')?.href).toBe('https://www.example-electronics.pl/x');
    expect(first.querySelector('.domain')?.textContent).toContain('example-electronics.pl');
    expect(second.querySelector('.price')?.textContent?.replace(/\s/g, ' ')).toContain('1856,5 zł');
    expect(third.querySelector('.badge')?.textContent).toContain('Nice to have');
    expect(third.querySelector('.price')).toBeNull();
    expect(third.querySelector('.shop')).toBeNull();
    expect(third.querySelector('.none')?.textContent).toContain('No note');
  });

  it('reloads the list with the chosen sort', async () => {
    const { fixture, root } = await render();
    const chip = Array.from(root.querySelectorAll<HTMLButtonElement>('.chip')).find((b) =>
      b.textContent?.includes('Price'),
    )!;

    chip.click();
    http.expectOne('/api/items?sort=price').flush([...ITEMS].reverse());
    await fixture.whenStable();

    expect(chip.classList).toContain('active');
    expect(root.querySelector('.item h3')?.textContent).toContain('Winter jacket');
  });

  it('filters by name', async () => {
    const { root, cards, type } = await render();

    await type('input[type=search]', 'jacket');

    expect(cards()).toEqual(['Winter jacket']);
    expect(root.querySelector('.count')?.textContent).toContain('1 of 3 items');
  });

  it('shows an empty state when there are no items', async () => {
    const { root } = await render([]);
    expect(root.querySelector('.empty')?.textContent).toContain('No items yet');
  });

  it('creates an item, omitting empty fields, then reloads the list', async () => {
    const { fixture, root, type, submit } = await render();
    await type('input[name=name]', '  Gloves  ');
    submit();

    const create = http.expectOne({ method: 'POST', url: '/api/items' });
    expect(create.request.body).toEqual({ name: 'Gloves' });
    create.flush(null, { status: 204, statusText: 'No Content' });
    http.expectOne('/api/items?sort=priority').flush([...ITEMS]);
    await fixture.whenStable();

    expect(root.querySelector('aside [role=status]')?.textContent).toContain('Gloves');
    expect(root.querySelector<HTMLInputElement>('input[name=name]')!.value).toBe('');
  });

  it('sends link, price, priority and note when they are filled in', async () => {
    const { fixture, root, type, submit } = await render();
    await type('input[name=name]', 'Backpack');
    await type('input[name=url]', 'https://example-outdoor.pl/b');
    await type('input[name=price]', '349,99');
    await type('textarea[name=description]', 'Any colour except orange.');
    const select = root.querySelector<HTMLSelectElement>('select[name=priority]')!;
    select.value = 'MUST_HAVE';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    submit();

    const create = http.expectOne({ method: 'POST', url: '/api/items' });
    expect(create.request.body).toEqual({
      name: 'Backpack',
      url: 'https://example-outdoor.pl/b',
      price: 349.99,
      priority: 'MUST_HAVE',
      description: 'Any colour except orange.',
    });
    create.flush(null, { status: 204, statusText: 'No Content' });
    http.expectOne('/api/items?sort=priority').flush([...ITEMS]);
  });

  it('does not send the form without a name or with an invalid link or price', async () => {
    const { fixture, root, type, submit } = await render();
    submit();
    await fixture.whenStable();
    expect(root.querySelector('aside .field-error')?.textContent).toContain('Name is required');

    await type('input[name=name]', 'Gloves');
    await type('input[name=url]', 'example.pl');
    await type('input[name=price]', '-5');
    submit();
    await fixture.whenStable();

    http.expectNone({ method: 'POST', url: '/api/items' });
    const errors = Array.from(root.querySelectorAll('aside .field-error')).map((e) => e.textContent);
    expect(errors.join(' ')).toContain('http://');
    expect(errors.join(' ')).toContain('159');
  });

  it('edits an item with PUT and sends every field', async () => {
    const { fixture, root, type, submit } = await render();
    root.querySelector<HTMLButtonElement>('[aria-label="Edit Headphones"]')!.click();
    await fixture.whenStable();

    expect(root.querySelector('aside h2')?.textContent).toContain('Edit item');
    expect(root.querySelector<HTMLInputElement>('input[name=price]')!.value).toBe('899');
    await type('input[name=price]', '799');
    await type('input[name=url]', '');
    submit();

    const update = http.expectOne({ method: 'PUT', url: '/api/items/1' });
    expect(update.request.body).toEqual({
      name: 'Headphones',
      description: 'Black',
      url: null,
      price: 799,
      priority: 'MUST_HAVE',
    });
    update.flush({ ...ITEMS[0], price: 799, url: null });
    http.expectOne('/api/items?sort=priority').flush([...ITEMS]);
    await fixture.whenStable();

    expect(root.querySelector('aside [role=status]')?.textContent).toContain('was updated');
    expect(root.querySelector('aside h2')?.textContent).toContain('Add an item');
  });

  it('deletes an item after confirmation', async () => {
    const { fixture, root } = await render();
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);

    root.querySelector<HTMLButtonElement>('[aria-label="Delete Winter jacket"]')!.click();

    expect(confirmSpy).toHaveBeenCalledWith('Delete “Winter jacket”?');
    http.expectOne({ method: 'DELETE', url: '/api/items/3' }).flush(null, { status: 204, statusText: 'No Content' });
    http.expectOne('/api/items?sort=priority').flush(ITEMS.slice(0, 2));
    await fixture.whenStable();

    expect(root.querySelectorAll('.item')).toHaveLength(2);
  });

  it('does not delete when the confirmation is cancelled', async () => {
    const { root } = await render();
    vi.spyOn(window, 'confirm').mockReturnValue(false);

    root.querySelector<HTMLButtonElement>('[aria-label="Delete Winter jacket"]')!.click();

    http.expectNone({ method: 'DELETE' });
  });
});
