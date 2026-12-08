import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { fieldErrors, isServerUnreachable } from '../../core/http-errors';
import { ItemsService } from '../../core/items.service';
import { Item, ItemSort, NewItem, Priority } from '../../core/models';
import { Logo } from '../../shared/logo';

/** Same limit as @Size(max = 65535) on RegisterItemRequest.description. */
export const DESCRIPTION_MAX_LENGTH = 65535;

/** Same rules as RegisterItemRequest.url and .price. */
const URL_PATTERN = /^https?:\/\/.+/;
const PRICE_PATTERN = /^\d{1,8}([.,]\d{1,2})?$/;

const PRICE_FORMAT = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 2 });

export const SORT_OPTIONS: { value: ItemSort; label: string }[] = [
  { value: 'priority', label: 'Priority' },
  { value: 'price', label: 'Price: low to high' },
  { value: 'newest', label: 'Newest' },
];

@Component({
  selector: 'app-items',
  imports: [Logo],
  templateUrl: './items.html',
  styleUrl: './items.scss',
})
export class Items implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly itemsService = inject(ItemsService);

  protected readonly descriptionMaxLength = DESCRIPTION_MAX_LENGTH;
  protected readonly sortOptions = SORT_OPTIONS;

  // List
  protected readonly items = signal<Item[]>([]);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly search = signal('');
  protected readonly sort = signal<ItemSort>('priority');
  protected readonly listMessage = signal<string | null>(null);

  protected readonly filteredItems = computed(() => {
    const query = this.search().trim().toLowerCase();
    const items = this.items();
    return query ? items.filter((item) => item.name.toLowerCase().includes(query)) : items;
  });

  protected readonly countLabel = computed(() => {
    const total = this.items().length;
    const shown = this.filteredItems().length;
    const word = (n: number) => (n === 1 ? 'item' : 'items');
    return shown === total ? `${total} ${word(total)}` : `${shown} of ${total} ${word(total)}`;
  });

  // Create / edit form
  protected readonly editingId = signal<string | null>(null);
  protected readonly name = signal('');
  protected readonly description = signal('');
  protected readonly url = signal('');
  protected readonly price = signal('');
  protected readonly priority = signal<Priority>('NICE_TO_HAVE');
  protected readonly nameTouched = signal(false);
  protected readonly submitted = signal(false);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly savedMessage = signal<string | null>(null);

  protected readonly nameMissing = computed(() => this.name().trim().length === 0);
  protected readonly urlInvalid = computed(() => {
    const value = this.url().trim();
    return value.length > 0 && !URL_PATTERN.test(value);
  });
  protected readonly priceInvalid = computed(() => {
    const value = this.price().trim();
    return value.length > 0 && !PRICE_PATTERN.test(value);
  });

  ngOnInit(): void {
    this.loadItems();
  }

  protected loadItems(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.itemsService.getItems(this.sort()).subscribe({
      next: (items) => {
        this.items.set(items);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.loadError.set(this.describeError(err, 'Could not load your items.'));
      },
    });
  }

  protected setSort(sort: ItemSort): void {
    if (sort !== this.sort()) {
      this.sort.set(sort);
      this.loadItems();
    }
  }

  protected setField(field: 'name' | 'description' | 'url' | 'price', value: string): void {
    this[field].set(value);
    this.savedMessage.set(null);
  }

  protected setPriority(value: string): void {
    this.priority.set(value === 'MUST_HAVE' ? 'MUST_HAVE' : 'NICE_TO_HAVE');
  }

  protected startEdit(item: Item): void {
    this.editingId.set(item.id);
    this.name.set(item.name);
    this.description.set(item.description ?? '');
    this.url.set(item.url ?? '');
    this.price.set(item.price === null ? '' : String(item.price));
    this.priority.set(item.priority);
    this.nameTouched.set(false);
    this.submitted.set(false);
    this.formError.set(null);
    this.savedMessage.set(null);
  }

  protected cancelEdit(): void {
    this.resetForm();
    this.savedMessage.set(null);
  }

  protected submit(event: Event): void {
    event.preventDefault();
    this.nameTouched.set(true);
    this.submitted.set(true);
    if (this.nameMissing() || this.urlInvalid() || this.priceInvalid() || this.saving()) {
      return;
    }
    const body = this.buildBody();
    const editingId = this.editingId();
    const request: Observable<unknown> = editingId
      ? this.itemsService.updateItem(editingId, body)
      : this.itemsService.createItem(body);

    this.saving.set(true);
    this.formError.set(null);
    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.resetForm();
        this.savedMessage.set(editingId ? `“${body.name}” was updated.` : `“${body.name}” was added.`);
        this.loadItems();
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.reloadIfGone(err);
        const fields = fieldErrors(err);
        const firstFieldError = Object.entries(fields)[0];
        this.formError.set(
          firstFieldError
            ? `${firstFieldError[0]}: ${firstFieldError[1]}`
            : this.describeError(err, editingId ? 'Could not save the item.' : 'Could not create the item.'),
        );
      },
    });
  }

  protected deleteItem(item: Item): void {
    if (!confirm(`Delete “${item.name}”?`)) {
      return;
    }
    this.listMessage.set(null);
    this.itemsService.deleteItem(item.id).subscribe({
      next: () => {
        if (this.editingId() === item.id) {
          this.resetForm();
        }
        this.loadItems();
      },
      error: (err: unknown) => {
        this.reloadIfGone(err);
        this.listMessage.set(this.describeError(err, `Could not delete “${item.name}”.`));
      },
    });
  }

  /** A 404 means the item was deleted elsewhere: show the current list. */
  private reloadIfGone(err: unknown): void {
    if (err instanceof HttpErrorResponse && err.status === 404) {
      this.loadItems();
    }
  }

  protected formatPrice(price: number): string {
    return `${PRICE_FORMAT.format(price)} zł`;
  }

  protected shopDomain(url: string): string {
    try {
      return new URL(url).hostname.replace(/^www\./, '');
    } catch {
      return url;
    }
  }

  /** Create omits empty fields; edit sends every field so cleared values are removed. */
  private buildBody(): NewItem {
    const description = this.description().trim();
    const url = this.url().trim();
    const price = this.price().trim();
    const values: NewItem = {
      name: this.name().trim(),
      description: description || null,
      url: url || null,
      price: price ? Number(price.replace(',', '.')) : null,
      priority: this.priority(),
    };
    if (this.editingId()) {
      return values;
    }
    const body: NewItem = { name: values.name };
    if (values.description) body.description = values.description;
    if (values.url) body.url = values.url;
    if (values.price !== null) body.price = values.price;
    if (values.priority === 'MUST_HAVE') body.priority = values.priority;
    return body;
  }

  private resetForm(): void {
    this.editingId.set(null);
    this.name.set('');
    this.description.set('');
    this.url.set('');
    this.price.set('');
    this.priority.set('NICE_TO_HAVE');
    this.nameTouched.set(false);
    this.submitted.set(false);
    this.formError.set(null);
  }

  private describeError(err: unknown, fallback: string): string {
    if (isServerUnreachable(err)) {
      return 'Cannot reach the server. Is the backend running on port 3000?';
    }
    if (err instanceof HttpErrorResponse && err.status === 401) {
      return 'Your session has expired. Please sign in again.';
    }
    if (err instanceof HttpErrorResponse && err.status === 404) {
      return 'This item no longer exists. The list was reloaded.';
    }
    return `${fallback} Please try again.`;
  }
}
