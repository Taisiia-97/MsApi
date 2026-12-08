import { TestBed } from '@angular/core/testing';
import { Item, NewItem } from '../../../core/models';
import { WishForm } from './wish-form';

const ITEM: Item = {
  id: '1',
  wishlistId: 'w1',
  name: 'Headphones',
  url: 'https://shop.pl/a',
  price: 899,
  priority: 'MUST_HAVE',
  description: 'Black',
  reserved: false,
  reservedBy: null,
  createdAt: '2026-12-08T10:00:00Z',
};

describe('WishForm', () => {
  async function render(inputs: Record<string, unknown> = {}) {
    const fixture = TestBed.createComponent(WishForm);
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    const saved: NewItem[] = [];
    fixture.componentInstance.save.subscribe((body) => saved.push(body));
    fixture.detectChanges();
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const type = async (selector: string, value: string) => {
      const input = root.querySelector<HTMLInputElement>(selector)!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
      await fixture.whenStable();
    };
    const submit = async () => {
      root.querySelector('form')!.dispatchEvent(new Event('submit'));
      await fixture.whenStable();
    };
    return { fixture, root, saved, type, submit };
  }

  it('adds with only the filled-in fields and the target list', async () => {
    const { saved, type, submit, root } = await render({ wishlistId: 'w1' });
    await type('input[name=name]', ' Gloves ');
    await type('input[name=price]', '19,5');
    await submit();

    expect(saved).toEqual([{ name: 'Gloves', wishlistId: 'w1', price: 19.5 }]);
    expect(root.querySelector('button[type=submit]')?.textContent).toContain('Add to list');
    expect(root.querySelector('select[name=wishlistId]')).toBeNull();
  });

  it('shows the rules and sends nothing when the fields are wrong', async () => {
    const { saved, type, submit, root } = await render();
    await submit();
    await type('input[name=url]', 'shop.pl');
    await type('input[name=price]', 'abc');
    await submit();

    const errors = Array.from(root.querySelectorAll('.field-error')).map((e) => e.textContent);
    expect(errors.join(' ')).toContain('Name is required');
    expect(errors.join(' ')).toContain('http://');
    expect(errors.join(' ')).toContain('159');
    expect(saved).toEqual([]);
  });

  it('edits a wish: fills the fields and sends every field', async () => {
    const { saved, submit, root } = await render({ item: ITEM, lists: [] });

    expect(root.querySelector<HTMLInputElement>('input[name=name]')!.value).toBe('Headphones');
    expect(root.querySelector('button[type=submit]')?.textContent).toContain('Save changes');
    await submit();

    expect(saved).toEqual([
      {
        name: 'Headphones',
        description: 'Black',
        url: 'https://shop.pl/a',
        price: 899,
        priority: 'MUST_HAVE',
        wishlistId: 'w1',
      },
    ]);
  });

  it('shows the error from the API', async () => {
    const { root } = await render({ error: 'name: must not be blank' });
    expect(root.querySelector('[role=alert]')?.textContent).toContain('must not be blank');
  });
});
