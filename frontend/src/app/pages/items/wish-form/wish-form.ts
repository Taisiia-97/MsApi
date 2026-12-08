import { Component, computed, effect, input, output, signal, untracked } from '@angular/core';
import { Item, NewItem, Priority, Wishlist } from '../../../core/models';

/** Same limit as @Size(max = 65535) on RegisterItemRequest.description. */
export const DESCRIPTION_MAX_LENGTH = 65535;

const URL_PATTERN = /^https?:\/\/.+/;
const PRICE_PATTERN = /^\d{1,8}([.,]\d{1,2})?$/;

/**
 * The wish fields with the backend's validation rules. Adds a wish (no `item`) or edits one (`item` set,
 * then it also offers the list to move it to). The page sends the request and shows the result.
 */
@Component({
  selector: 'app-wish-form',
  templateUrl: './wish-form.html',
  styleUrl: './wish-form.scss',
})
export class WishForm {
  /** The wish to edit; null adds a new one. */
  readonly item = input<Item | null>(null);
  /** The list a new wish goes to. */
  readonly wishlistId = input<string | null>(null);
  /** Lists offered when editing, to move the wish. */
  readonly lists = input<Wishlist[]>([]);
  readonly saving = input(false);
  readonly error = input<string | null>(null);
  readonly success = input<string | null>(null);

  readonly save = output<NewItem>();
  readonly cancel = output<void>();
  readonly changed = output<void>();

  protected readonly descriptionMaxLength = DESCRIPTION_MAX_LENGTH;
  protected readonly editing = computed(() => this.item() !== null);

  protected readonly name = signal('');
  protected readonly description = signal('');
  protected readonly url = signal('');
  protected readonly price = signal('');
  protected readonly priority = signal<Priority>('NICE_TO_HAVE');
  protected readonly formWishlistId = signal<string | null>(null);
  protected readonly nameTouched = signal(false);
  protected readonly submitted = signal(false);

  protected readonly nameMissing = computed(() => this.name().trim().length === 0);
  protected readonly urlInvalid = computed(() => {
    const value = this.url().trim();
    return value.length > 0 && !URL_PATTERN.test(value);
  });
  protected readonly priceInvalid = computed(() => {
    const value = this.price().trim();
    return value.length > 0 && !PRICE_PATTERN.test(value);
  });

  constructor() {
    effect(() => {
      const item = this.item();
      untracked(() => (item ? this.fill(item) : this.reset()));
    });
  }

  /** Empties the fields after a wish was added. */
  reset(): void {
    this.name.set('');
    this.description.set('');
    this.url.set('');
    this.price.set('');
    this.priority.set('NICE_TO_HAVE');
    this.formWishlistId.set(null);
    this.nameTouched.set(false);
    this.submitted.set(false);
  }

  protected setField(field: 'name' | 'description' | 'url' | 'price', value: string): void {
    this[field].set(value);
    this.changed.emit();
  }

  protected setPriority(value: string): void {
    this.priority.set(value === 'MUST_HAVE' ? 'MUST_HAVE' : 'NICE_TO_HAVE');
  }

  protected submit(event: Event): void {
    event.preventDefault();
    this.nameTouched.set(true);
    this.submitted.set(true);
    if (this.nameMissing() || this.urlInvalid() || this.priceInvalid() || this.saving()) {
      return;
    }
    this.save.emit(this.buildBody());
  }

  private fill(item: Item): void {
    this.name.set(item.name);
    this.description.set(item.description ?? '');
    this.url.set(item.url ?? '');
    this.price.set(item.price === null ? '' : String(item.price));
    this.priority.set(item.priority);
    this.formWishlistId.set(item.wishlistId);
    this.nameTouched.set(false);
    this.submitted.set(false);
  }

  /** Edit sends every field; add leaves out the empty ones and the default priority. */
  private buildBody(): NewItem {
    const description = this.description().trim();
    const url = this.url().trim();
    const price = this.price().trim();
    const name = this.name().trim();
    const priceValue = price ? Number(price.replace(',', '.')) : null;
    if (this.editing()) {
      return {
        name,
        description: description || null,
        url: url || null,
        price: priceValue,
        priority: this.priority(),
        wishlistId: this.formWishlistId(),
      };
    }
    const body: NewItem = { name, wishlistId: this.wishlistId() };
    if (description) body.description = description;
    if (url) body.url = url;
    if (priceValue !== null) body.price = priceValue;
    if (this.priority() === 'MUST_HAVE') body.priority = 'MUST_HAVE';
    return body;
  }
}
