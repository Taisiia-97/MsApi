import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { formatPrice, shopDomain, SORT_OPTIONS, wishCountLabel } from '../../core/format';
import { fieldErrors, isServerUnreachable } from '../../core/http-errors';
import { ItemsService } from '../../core/items.service';
import { Item, ItemSort, NewItem, Priority, Wishlist } from '../../core/models';
import { WishlistsService } from '../../core/wishlists.service';
import { Logo } from '../../shared/logo';
import { ListDetails } from './list-details/list-details';

/** Same limit as @Size(max = 65535) on RegisterItemRequest.description. */
export const DESCRIPTION_MAX_LENGTH = 65535;

const URL_PATTERN = /^https?:\/\/.+/;
const PRICE_PATTERN = /^\d{1,8}([.,]\d{1,2})?$/;

@Component({
  selector: 'app-items',
  imports: [Logo, ListDetails],
  templateUrl: './items.html',
  styleUrl: './items.scss',
})
export class Items implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly itemsService = inject(ItemsService);
  private readonly wishlistsService = inject(WishlistsService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly descriptionMaxLength = DESCRIPTION_MAX_LENGTH;
  protected readonly sortOptions = SORT_OPTIONS;
  protected readonly formatPrice = formatPrice;
  protected readonly shopDomain = shopDomain;

  // Wishlists
  protected readonly wishlists = signal<Wishlist[]>([]);
  protected readonly selectedId = signal<string | null>(null);
  protected readonly current = computed(
    () => this.wishlists().find((list) => list.id === this.selectedId()) ?? null,
  );
  protected readonly editNewList = signal(false);
  protected readonly creatingList = signal(false);

  // Wishes of the chosen list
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
    const count = shown === total ? wishCountLabel(total) : `${shown} of ${wishCountLabel(total)}`;
    const reserved = this.current()?.reservedCount;
    const withReserved = reserved ? `${count} · ${reserved} reserved` : count;
    const totalPrice = this.current()?.totalPrice ?? 0;
    return totalPrice > 0 ? `${withReserved} · Total ${formatPrice(totalPrice)}` : withReserved;
  });

  protected readonly editingId = signal<string | null>(null);
  protected readonly name = signal('');
  protected readonly description = signal('');
  protected readonly url = signal('');
  protected readonly price = signal('');
  protected readonly priority = signal<Priority>('NICE_TO_HAVE');
  protected readonly formWishlistId = signal<string | null>(null);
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
    this.loadWishlists(this.route.snapshot.queryParamMap.get('list'));
  }

  protected loadWishlists(preferId: string | null = null): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.wishlistsService.getWishlists().subscribe({
      next: (lists) => {
        this.wishlists.set(lists);
        const exists = (id: string | null) => id !== null && lists.some((list) => list.id === id);
        const id = [preferId, this.selectedId()].find(exists) ?? lists[0]?.id ?? null;
        if (id !== this.selectedId()) {
          this.selectedId.set(id);
          this.rememberList(id);
        }
        this.loadItems();
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.loadError.set(this.describeError(err, 'Could not load your wishlists.'));
      },
    });
  }

  protected loadItems(): void {
    const wishlistId = this.selectedId();
    if (!wishlistId) {
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    this.loadError.set(null);
    this.itemsService.getItems(wishlistId, this.sort()).subscribe({
      next: (items) => {
        this.items.set(items);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.loadError.set(this.describeError(err, 'Could not load your wishes.'));
      },
    });
  }

  protected selectList(id: string): void {
    if (id === this.selectedId()) {
      return;
    }
    this.selectedId.set(id);
    this.editNewList.set(false);
    this.search.set('');
    this.listMessage.set(null);
    this.savedMessage.set(null);
    this.resetForm();
    this.rememberList(id);
    this.items.set([]);
    this.loadItems();
  }

  protected createList(): void {
    if (this.creatingList()) {
      return;
    }
    this.creatingList.set(true);
    this.listMessage.set(null);
    this.wishlistsService.createWishlist({ title: 'New list' }).subscribe({
      next: (created) => {
        this.creatingList.set(false);
        this.resetForm();
        this.editNewList.set(true);
        this.loadWishlists(created.id);
      },
      error: (err: unknown) => {
        this.creatingList.set(false);
        this.listMessage.set(this.describeError(err, 'Could not create the list.'));
      },
    });
  }

  protected onListSaved(saved: Wishlist): void {
    this.editNewList.set(false);
    const surpriseChanged =
      this.wishlists().find((list) => list.id === saved.id)?.surpriseMode !== saved.surpriseMode;
    this.wishlists.update((lists) => lists.map((list) => (list.id === saved.id ? saved : list)));
    if (surpriseChanged) {
      this.loadItems();
    }
  }

  protected onListDeleted(): void {
    this.editNewList.set(false);
    this.resetForm();
    this.selectedId.set(null);
    this.loadWishlists();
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
    this.formWishlistId.set(item.wishlistId);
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
    const moved = editingId !== null && body.wishlistId !== this.selectedId();
    const request: Observable<unknown> = editingId
      ? this.itemsService.updateItem(editingId, body)
      : this.itemsService.createItem(body);

    this.saving.set(true);
    this.formError.set(null);
    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.resetForm();
        const target = this.wishlists().find((list) => list.id === body.wishlistId)?.title;
        this.savedMessage.set(
          moved
            ? `“${body.name}” was moved to “${target}”.`
            : editingId
              ? `“${body.name}” was updated.`
              : `“${body.name}” was added.`,
        );
        this.loadWishlists();
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.reloadIfGone(err);
        const fields = fieldErrors(err);
        const firstFieldError = Object.entries(fields)[0];
        this.formError.set(
          firstFieldError
            ? `${firstFieldError[0]}: ${firstFieldError[1]}`
            : this.describeError(
                err,
                editingId ? 'Could not save the wish.' : 'Could not create the wish.',
              ),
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
        this.loadWishlists();
      },
      error: (err: unknown) => {
        this.reloadIfGone(err);
        this.listMessage.set(this.describeError(err, `Could not delete “${item.name}”.`));
      },
    });
  }

  private reloadIfGone(err: unknown): void {
    if (err instanceof HttpErrorResponse && err.status === 404) {
      this.loadWishlists();
    }
  }

  private rememberList(id: string | null): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { list: id },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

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
      wishlistId: this.formWishlistId() ?? this.selectedId(),
    };
    if (this.editingId()) {
      return values;
    }
    const body: NewItem = { name: values.name, wishlistId: this.selectedId() };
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
    this.formWishlistId.set(null);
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
      return 'This wish or list no longer exists. The page was reloaded.';
    }
    return `${fallback} Please try again.`;
  }
}
