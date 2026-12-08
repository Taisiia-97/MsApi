import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { authInterceptor } from '../../core/auth.interceptor';
import { Item, Wishlist } from '../../core/models';
import { fakeJwt, testRoutes } from '../../testing/test-helpers';
import { Items } from './items';

const item = (overrides: Partial<Item> & Pick<Item, 'id' | 'name'>): Item => ({
  wishlistId: 'w1',
  url: null,
  price: null,
  priority: 'NICE_TO_HAVE',
  description: null,
  reserved: false,
  reservedBy: null,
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
    reserved: true,
    reservedBy: 'Anna',
  }),
  item({ id: '2', name: 'My item 2', description: 'Second item', price: 1856.5 }),
  item({ id: '3', name: 'Winter jacket' }),
];

const wishlist = (overrides: Partial<Wishlist> & Pick<Wishlist, 'id' | 'title'>): Wishlist => ({
  occasion: null,
  eventDate: null,
  shareToken: 'k3x9q2m7a1zp',
  publicLink: true,
  surpriseMode: false,
  wishCount: 0,
  reservedCount: 0,
  totalPrice: 0,
  createdAt: '2026-12-08T10:00:00Z',
  ...overrides,
});

const LISTS: Wishlist[] = [
  wishlist({ id: 'w1', title: 'My wishlist', wishCount: 3, reservedCount: 1, totalPrice: 2755.5 }),
  wishlist({
    id: 'w2',
    title: 'My 30th birthday',
    occasion: 'Birthday',
    eventDate: '2027-01-12',
    shareToken: 'bday00000001',
  }),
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

  const flushLists = (lists: Wishlist[] = LISTS) => {
    const request = http.expectOne('/api/wishlists');
    expect(request.request.headers.get('Authorization')).toBe(`Bearer ${token}`);
    request.flush(lists);
  };
  const flushItems = (items: Item[] = ITEMS, wishlistId = 'w1', sort = 'priority') => {
    const request = http.expectOne(`/api/items?wishlistId=${wishlistId}&sort=${sort}`);
    expect(request.request.headers.get('Authorization')).toBe(`Bearer ${token}`);
    request.flush(items);
  };

  async function render(items: Item[] = ITEMS, lists: Wishlist[] = LISTS) {
    const fixture = TestBed.createComponent(Items);
    fixture.detectChanges();
    flushLists(lists);
    flushItems(items, lists[0].id);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const cards = () =>
      Array.from(root.querySelectorAll('.item h3')).map((h) => h.textContent?.trim());
    const type = async (selector: string, value: string) => {
      const input = root.querySelector<HTMLInputElement | HTMLTextAreaElement>(selector)!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
      await fixture.whenStable();
    };
    const submit = () => root.querySelector('aside form')!.dispatchEvent(new Event('submit'));
    const button = (text: string) =>
      Array.from(root.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
        b.textContent?.includes(text),
      )!;
    return { fixture, root, cards, type, submit, button };
  }

  it('shows the lists as tabs and the wishes of the first list', async () => {
    const { root, cards } = await render();

    const tabs = Array.from(root.querySelectorAll('.tab:not(.new)')).map((t) =>
      t.textContent?.replace(/\s+/g, ' ').trim(),
    );
    expect(tabs).toEqual(['My wishlist 3', 'My 30th birthday 0']);
    expect(root.querySelector('.tab.active')?.textContent).toContain('My wishlist');
    expect(root.querySelector('h1')?.textContent).toContain('My wishlist');
    expect(cards()).toEqual(['Headphones', 'My item 2', 'Winter jacket']);
    expect(root.querySelector('.count')?.textContent).toContain('3 wishes · 1 reserved by friends');
    expect(root.querySelector('.total')?.textContent).toContain('Total 2755,5 zł');
    expect(root.querySelector<HTMLAnchorElement>('.view[href]')?.getAttribute('href')).toBe(
      '/w/k3x9q2m7a1zp',
    );
    expect(root.querySelector('.user')?.textContent).toContain('user1@gmail.com');
    expect(root.querySelector('.status')?.textContent).toContain('60 min left');
  });

  it('shows priority, price, note and the shop link', async () => {
    const { root } = await render();
    const [first, second, third] = Array.from(root.querySelectorAll('.item'));

    expect(first.querySelector('.badge')?.textContent).toContain('Must have');
    expect(first.querySelector('.price')?.textContent?.replace(/\s/g, ' ')).toContain('899 zł');
    expect(first.querySelector<HTMLAnchorElement>('.shop')?.href).toBe(
      'https://www.example-electronics.pl/x',
    );
    expect(first.querySelector('.domain')?.textContent).toContain('example-electronics.pl');
    expect(second.querySelector('.price')?.textContent?.replace(/\s/g, ' ')).toContain('1856,5 zł');
    expect(third.querySelector('.badge')?.textContent).toContain('Nice to have');
    expect(third.querySelector('.price')).toBeNull();
    expect(third.querySelector('.shop')).toBeNull();
    expect(third.querySelector('.none')?.textContent).toContain('No note');
  });

  it('switches to another list and shows its occasion and date', async () => {
    const { fixture, root, cards, button } = await render();

    button('My 30th birthday').click();
    flushItems([item({ id: '9', name: 'Board game', wishlistId: 'w2' })], 'w2');
    await fixture.whenStable();

    expect(root.querySelector('.tab.active')?.textContent).toContain('My 30th birthday');
    expect(root.querySelector('.occasion')?.textContent).toContain('BIRTHDAY · 12 JANUARY');
    expect(root.querySelector('aside .subtitle')?.textContent).toContain('“My 30th birthday”');
    expect(cards()).toEqual(['Board game']);
  });

  it('reloads the list with the chosen sort', async () => {
    const { fixture, root, button } = await render();
    const chip = button('Price: low to high');

    chip.click();
    flushItems([...ITEMS].reverse(), 'w1', 'price');
    await fixture.whenStable();

    expect(chip.classList).toContain('active');
    expect(root.querySelector('.item h3')?.textContent).toContain('Winter jacket');
  });

  it('filters by name', async () => {
    const { root, cards, type } = await render();

    await type('input[type=search]', 'jacket');

    expect(cards()).toEqual(['Winter jacket']);
    expect(root.querySelector('.count')?.textContent).toContain('1 of 3 wishes');
  });

  it('shows an empty state when the list has no wishes', async () => {
    const { root } = await render([]);
    expect(root.querySelector('.empty')?.textContent).toContain('No wishes in this list yet');
  });

  it('adds a wish to the chosen list, omitting empty fields, then reloads', async () => {
    const { fixture, root, type, submit } = await render();
    await type('input[name=name]', '  Gloves  ');
    submit();

    const create = http.expectOne({ method: 'POST', url: '/api/items' });
    expect(create.request.body).toEqual({ name: 'Gloves', wishlistId: 'w1' });
    create.flush(null, { status: 204, statusText: 'No Content' });
    flushLists();
    flushItems();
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
      wishlistId: 'w1',
      url: 'https://example-outdoor.pl/b',
      price: 349.99,
      priority: 'MUST_HAVE',
      description: 'Any colour except orange.',
    });
    create.flush(null, { status: 204, statusText: 'No Content' });
    flushLists();
    flushItems();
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
    const errors = Array.from(root.querySelectorAll('aside .field-error')).map(
      (e) => e.textContent,
    );
    expect(errors.join(' ')).toContain('http://');
    expect(errors.join(' ')).toContain('159');
  });

  it('edits a wish in the dialog with PUT and sends every field', async () => {
    const { fixture, root, type } = await render();
    root.querySelector<HTMLButtonElement>('[aria-label="Edit Headphones"]')!.click();
    await fixture.whenStable();

    expect(root.querySelector('dialog h2')?.textContent).toContain('Edit wish');
    expect(root.querySelector<HTMLDialogElement>('dialog')!.open).toBe(true);
    expect(root.querySelector<HTMLInputElement>('dialog input[name=price]')!.value).toBe('899');
    await type('dialog input[name=price]', '799');
    await type('dialog input[name=url]', '');
    root.querySelector('dialog form')!.dispatchEvent(new Event('submit'));

    const update = http.expectOne({ method: 'PUT', url: '/api/items/1' });
    expect(update.request.body).toEqual({
      name: 'Headphones',
      description: 'Black',
      url: null,
      price: 799,
      priority: 'MUST_HAVE',
      wishlistId: 'w1',
    });
    update.flush({ ...ITEMS[0], price: 799, url: null });
    flushLists();
    flushItems();
    await fixture.whenStable();

    expect(root.querySelector('.page-notice')?.textContent).toContain('was updated');
    expect(root.querySelector<HTMLDialogElement>('dialog')!.open).toBe(false);
    expect(root.querySelector('dialog form')).toBeNull();
  });

  it('closes the edit dialog on Cancel without saving', async () => {
    const { fixture, root } = await render();
    root.querySelector<HTMLButtonElement>('[aria-label="Edit Headphones"]')!.click();
    await fixture.whenStable();

    Array.from(root.querySelectorAll<HTMLButtonElement>('dialog button'))
      .find((b) => b.textContent?.includes('Cancel'))!
      .click();
    await fixture.whenStable();

    http.expectNone({ method: 'PUT' });
    expect(root.querySelector('dialog form')).toBeNull();
  });

  it('moves a wish to another list', async () => {
    const { fixture, root } = await render();
    root.querySelector<HTMLButtonElement>('[aria-label="Edit Winter jacket"]')!.click();
    await fixture.whenStable();
    const select = root.querySelector<HTMLSelectElement>('dialog select[name=wishlistId]')!;
    expect(select.value).toBe('w1');
    select.value = 'w2';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    root.querySelector('dialog form')!.dispatchEvent(new Event('submit'));

    const update = http.expectOne({ method: 'PUT', url: '/api/items/3' });
    expect(update.request.body.wishlistId).toBe('w2');
    update.flush({ ...ITEMS[2], wishlistId: 'w2' });
    flushLists();
    flushItems(ITEMS.slice(0, 2));
    await fixture.whenStable();

    expect(root.querySelector('.page-notice')?.textContent).toContain(
      'was moved to “My 30th birthday”',
    );
    expect(root.querySelectorAll('.item')).toHaveLength(2);
  });

  it('deletes a wish after confirmation', async () => {
    const { fixture, root } = await render();
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);

    root.querySelector<HTMLButtonElement>('[aria-label="Delete Winter jacket"]')!.click();

    expect(confirmSpy).toHaveBeenCalledWith('Delete “Winter jacket”?');
    http
      .expectOne({ method: 'DELETE', url: '/api/items/3' })
      .flush(null, { status: 204, statusText: 'No Content' });
    flushLists();
    flushItems(ITEMS.slice(0, 2));
    await fixture.whenStable();

    expect(root.querySelectorAll('.item')).toHaveLength(2);
  });

  it('does not delete when the confirmation is cancelled', async () => {
    const { root } = await render();
    vi.spyOn(window, 'confirm').mockReturnValue(false);

    root.querySelector<HTMLButtonElement>('[aria-label="Delete Winter jacket"]')!.click();

    http.expectNone({ method: 'DELETE' });
  });

  it('creates a new list, opens it and lets you name it', async () => {
    const { fixture, root, button, type } = await render();

    button('+ New list').click();
    const create = http.expectOne({ method: 'POST', url: '/api/wishlists' });
    expect(create.request.body).toEqual({ title: 'New list' });
    const created = wishlist({ id: 'w3', title: 'New list', shareToken: 'newlist00001' });
    create.flush(created);
    flushLists([...LISTS, created]);
    flushItems([], 'w3');
    await fixture.whenStable();

    expect(root.querySelector('.tab.active')?.textContent).toContain('New list');
    expect(root.querySelector<HTMLInputElement>('input[name=title]')!.value).toBe('New list');

    await type('input[name=title]', 'Wedding');
    await type('input[name=occasion]', 'Wedding');
    await type('input[name=eventDate]', '2027-06-20');
    root.querySelector('form[aria-label="Edit list"]')!.dispatchEvent(new Event('submit'));

    const update = http.expectOne({ method: 'PUT', url: '/api/wishlists/w3' });
    expect(update.request.body).toEqual({
      title: 'Wedding',
      occasion: 'Wedding',
      eventDate: '2027-06-20',
    });
    update.flush({ ...created, title: 'Wedding', occasion: 'Wedding', eventDate: '2027-06-20' });
    await fixture.whenStable();

    expect(root.querySelector('form[aria-label="Edit list"]')).toBeNull();
    expect(root.querySelector('h1')?.textContent).toContain('Wedding');
    expect(root.querySelector('.occasion')?.textContent).toContain('WEDDING · 20 JUNE');
    expect(root.querySelector('.tab.active')?.textContent).toContain('Wedding');
  });

  it('does not save a list without a name', async () => {
    const { fixture, root, button, type } = await render();
    button('Edit list').click();
    await fixture.whenStable();

    await type('input[name=title]', '   ');
    root.querySelector('form[aria-label="Edit list"]')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    http.expectNone({ method: 'PUT' });
    expect(root.querySelector('.list-form .field-error')?.textContent).toContain(
      'List name is required',
    );
  });

  it('deletes a list after confirmation and opens the next one', async () => {
    const { fixture, root, button } = await render();
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);

    button('Delete list').click();

    expect(confirmSpy).toHaveBeenCalledWith('Delete “My wishlist” and its 3 wishes?');
    http
      .expectOne({ method: 'DELETE', url: '/api/wishlists/w1' })
      .flush(null, { status: 204, statusText: 'No Content' });
    flushLists([LISTS[1]]);
    flushItems([], 'w2');
    await fixture.whenStable();

    expect(root.querySelector('h1')?.textContent).toContain('My 30th birthday');
  });

  it('shows the share link and copies it', async () => {
    const { fixture, root, button } = await render();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

    const link = root.querySelector<HTMLInputElement>('input[aria-label="Share link"]')!;
    expect(link.value).toBe(`${location.origin}/w/k3x9q2m7a1zp`);

    button('Copy').click();
    await fixture.whenStable();

    expect(writeText).toHaveBeenCalledWith(`${location.origin}/w/k3x9q2m7a1zp`);
    expect(button('Copied')).toBeTruthy();
  });

  it('switches link access off', async () => {
    const { fixture, root } = await render();
    const box = root.querySelector<HTMLInputElement>('input[name=publicLink]')!;
    expect(box.checked).toBe(true);

    box.checked = false;
    box.dispatchEvent(new Event('change'));

    const update = http.expectOne({ method: 'PUT', url: '/api/wishlists/w1' });
    expect(update.request.body).toEqual({
      title: 'My wishlist',
      occasion: null,
      eventDate: null,
      publicLink: false,
    });
    update.flush({ ...LISTS[0], publicLink: false });
    await fixture.whenStable();

    expect(root.querySelector<HTMLInputElement>('input[name=publicLink]')!.checked).toBe(false);
  });

  it('shows who reserved each wish and how many are reserved', async () => {
    const { root } = await render();
    const statuses = Array.from(root.querySelectorAll('.item .reservation')).map((s) =>
      s.textContent?.trim(),
    );

    expect(statuses).toEqual(['Reserved by Anna', 'Not reserved yet', 'Not reserved yet']);
    expect(root.querySelector('.item .reservation')?.classList).toContain('reserved');
    expect(root.querySelector('.count')?.textContent).toContain('3 wishes · 1 reserved by friends');
  });

  it('turns on Surprise mode and hides the reservations', async () => {
    const { fixture, root } = await render();
    const box = root.querySelector<HTMLInputElement>('input[name=surpriseMode]')!;
    expect(box.checked).toBe(false);

    box.checked = true;
    box.dispatchEvent(new Event('change'));

    const update = http.expectOne({ method: 'PUT', url: '/api/wishlists/w1' });
    expect(update.request.body).toEqual({
      title: 'My wishlist',
      occasion: null,
      eventDate: null,
      surpriseMode: true,
    });
    update.flush({ ...LISTS[0], surpriseMode: true, reservedCount: null });
    flushItems(ITEMS.map((i) => ({ ...i, reserved: null, reservedBy: null })));
    await fixture.whenStable();

    expect(root.querySelector<HTMLInputElement>('input[name=surpriseMode]')!.checked).toBe(true);
    expect(root.querySelector('.item .reservation')).toBeNull();
    expect(root.querySelector('.count')?.textContent).not.toContain('reserved');
  });

  it('makes a new share link after confirmation', async () => {
    const { fixture, root, button } = await render();
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    button('New link').click();
    http
      .expectOne({ method: 'POST', url: '/api/wishlists/w1/share-token' })
      .flush({ ...LISTS[0], shareToken: 'fresh0000001' });
    await fixture.whenStable();

    expect(root.querySelector<HTMLInputElement>('input[aria-label="Share link"]')!.value).toContain(
      '/w/fresh0000001',
    );
  });
});
