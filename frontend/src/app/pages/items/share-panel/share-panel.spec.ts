import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Wishlist } from '../../../core/models';
import { SharePanel } from './share-panel';

const LIST: Wishlist = {
  id: 'w1',
  title: 'Birthday',
  occasion: null,
  eventDate: null,
  shareToken: 'k3x9q2m7a1zp',
  publicLink: true,
  surpriseMode: false,
  wishCount: 2,
  reservedCount: 1,
  totalPrice: 100,
  createdAt: '2026-12-08T10:00:00Z',
};

describe('SharePanel', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    vi.restoreAllMocks();
  });

  async function render() {
    const fixture = TestBed.createComponent(SharePanel);
    fixture.componentRef.setInput('wishlist', LIST);
    const saved: Wishlist[] = [];
    fixture.componentInstance.saved.subscribe((w) => saved.push(w));
    fixture.detectChanges();
    await fixture.whenStable();
    return { fixture, root: fixture.nativeElement as HTMLElement, saved };
  }

  it('shows the link and a preview of the friend page', async () => {
    const { root } = await render();

    expect(root.querySelector<HTMLInputElement>('input[aria-label="Share link"]')!.value).toBe(
      `${location.origin}/w/k3x9q2m7a1zp`,
    );
    const preview = root.querySelector<HTMLAnchorElement>('a.preview')!;
    expect(preview.getAttribute('href')).toBe('/w/k3x9q2m7a1zp');
    expect(preview.target).toBe('_blank');
  });

  it('copies the link', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const { fixture, root } = await render();

    root.querySelector<HTMLButtonElement>('.copy')!.click();
    await fixture.whenStable();

    expect(writeText).toHaveBeenCalledWith(`${location.origin}/w/k3x9q2m7a1zp`);
    expect(root.querySelector('.copy')?.textContent).toContain('Copied');
  });

  it('saves Surprise mode at once and reports the saved list', async () => {
    const { root, saved } = await render();
    const box = root.querySelector<HTMLInputElement>('input[name=surpriseMode]')!;
    box.checked = true;
    box.dispatchEvent(new Event('change'));

    const update = http.expectOne({ method: 'PUT', url: '/api/wishlists/w1' });
    expect(update.request.body).toEqual({
      title: 'Birthday',
      occasion: null,
      eventDate: null,
      surpriseMode: true,
    });
    update.flush({ ...LIST, surpriseMode: true });

    expect(saved[0].surpriseMode).toBe(true);
  });

  it('makes a new link only after confirmation', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const { root } = await render();
    const newLink = () =>
      Array.from(root.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
        b.textContent?.includes('New link'),
      )!;

    newLink().click();
    http.expectNone({ method: 'POST' });

    confirmSpy.mockReturnValue(true);
    newLink().click();
    http
      .expectOne({ method: 'POST', url: '/api/wishlists/w1/share-token' })
      .flush({ ...LIST, shareToken: 'fresh0000001' });
  });
});
