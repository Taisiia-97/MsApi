import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { cardTint, WishCard, WishCardData } from './wish-card';

@Component({
  imports: [WishCard],
  template: `
    <app-wish-card [wish]="wish()" emptyNote="No note">
      <p status class="test-status">Reserved by Anna</p>
      <button actions type="button">Edit</button>
    </app-wish-card>
  `,
})
class Host {
  readonly wish = signal<WishCardData>({
    name: 'Headphones',
    url: 'https://www.example-electronics.pl/x',
    price: 899,
    priority: 'MUST_HAVE',
    description: null,
  });
}

describe('WishCard', () => {
  it('shows priority, shop, name, price and the page parts', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('.badge')?.textContent).toContain('Must have');
    expect(root.querySelector('.badge')?.classList).toContain('must');
    expect(root.querySelector('.domain')?.textContent).toContain('example-electronics.pl');
    expect(root.querySelector('h3')?.textContent).toContain('Headphones');
    expect(root.querySelector('.price')?.textContent).toContain('899');
    expect(root.querySelector('.description.none')?.textContent).toContain('No note');
    expect(root.querySelector('.shop')?.getAttribute('href')).toBe(
      'https://www.example-electronics.pl/x',
    );
    expect(root.querySelector('.test-status')?.textContent).toContain('Reserved by Anna');
    expect(root.querySelector('.item-actions button')?.textContent).toContain('Edit');
  });

  it('has no shop link or price when they are missing', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.wish.set({
      name: 'Board game',
      url: null,
      price: null,
      priority: 'NICE_TO_HAVE',
      description: 'Any',
    });
    fixture.detectChanges();
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('.shop')).toBeNull();
    expect(root.querySelector('.price')).toBeNull();
    expect(root.querySelector('.domain')?.textContent).toContain('No shop link');
  });

  it('gives the same shop the same colour', () => {
    expect(cardTint('example-books.pl')).toBe(cardTint('example-books.pl'));
    expect(cardTint(null)).toBe('#eef0f3');
    const tints = new Set(['a.pl', 'b.pl', 'c.pl', 'shop.com', 'x.de', 'allegro.pl'].map(cardTint));
    expect(tints.size).toBeGreaterThan(1);
  });
});
