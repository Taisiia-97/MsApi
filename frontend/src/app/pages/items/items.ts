import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, ElementRef, inject, OnInit, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { formatPrice, SORT_OPTIONS, wishCountLabel } from '../../core/format';
import { fieldErrors, isServerUnreachable } from '../../core/http-errors';
import { ItemsService } from '../../core/items.service';
import { Item, ItemSort, NewItem, Wishlist } from '../../core/models';
import { WishlistsService } from '../../core/wishlists.service';
import { Logo } from '../../shared/logo';
import { WishCard } from '../../shared/wish-card/wish-card';
import { ListDetails } from './list-details/list-details';
import { SharePanel } from './share-panel/share-panel';
import { WishForm } from './wish-form/wish-form';

@Component({
  selector: 'app-items',
  imports: [Logo, ListDetails, SharePanel, WishCard, WishForm],
  templateUrl: './items.html',
  styleUrl: './items.scss',
})
export class Items implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly itemsService = inject(ItemsService);
  private readonly wishlistsService = inject(WishlistsService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  private readonly addForm = viewChild<WishForm>('addForm');
  private readonly editDialog = viewChild<ElementRef<HTMLDialogElement>>('editDialog');

  protected readonly sortOptions = SORT_OPTIONS;

  // Wishlists
  protected readonly wishlists = signal<Wishlist[]>([]);
  protected readonly selectedId = signal<string | null>(null);
  protected readonly current = computed(
    () => this.wishlists().find((list) => list.id === this.selectedId()) ?? null,
  );
  protected readonly friendViewLink = computed(() => {
    const token = this.current()?.shareToken;
    return token ? `/w/${token}` : null;
  });
  protected readonly editNewList = signal(false);
  protected readonly creatingList = signal(false);

  // Wishes of the chosen list
  protected readonly items = signal<Item[]>([]);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly search = signal('');
  protected readonly sort = signal<ItemSort>('priority');
  protected readonly listMessage = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);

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
    return reserved ? `${count} · ${reserved} reserved by friends` : count;
  });
  protected readonly totalLabel = computed(() => {
    const total = this.current()?.totalPrice ?? 0;
    return total > 0 ? `Total ${formatPrice(total)}` : null;
  });

  // Add form
  protected readonly adding = signal(false);
  protected readonly addError = signal<string | null>(null);
  protected readonly addedMessage = signal<string | null>(null);

  // Edit dialog
  protected readonly editingItem = signal<Item | null>(null);
  protected readonly editSaving = signal(false);
  protected readonly editError = signal<string | null>(null);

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
    this.notice.set(null);
    this.clearAddForm();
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
        this.clearAddForm();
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
    this.clearAddForm();
    this.selectedId.set(null);
    this.loadWishlists();
  }

  protected setSort(sort: ItemSort): void {
    if (sort !== this.sort()) {
      this.sort.set(sort);
      this.loadItems();
    }
  }

  protected addWish(body: NewItem): void {
    this.adding.set(true);
    this.addError.set(null);
    this.addedMessage.set(null);
    this.itemsService.createItem({ ...body, wishlistId: this.selectedId() }).subscribe({
      next: () => {
        this.adding.set(false);
        this.addForm()?.reset();
        this.addedMessage.set(`“${body.name}” was added.`);
        this.loadWishlists();
      },
      error: (err: unknown) => {
        this.adding.set(false);
        this.reloadIfGone(err);
        this.addError.set(this.formErrorText(err, 'Could not create the wish.'));
      },
    });
  }

  protected startEdit(item: Item): void {
    this.editingItem.set(item);
    this.editError.set(null);
    this.notice.set(null);
    this.addedMessage.set(null);
    const dialog = this.editDialog()?.nativeElement;
    if (dialog && !dialog.open) {
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    }
  }

  protected closeEdit(): void {
    const dialog = this.editDialog()?.nativeElement;
    if (dialog?.open) {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }
    this.editingItem.set(null);
    this.editError.set(null);
  }

  protected saveEdit(body: NewItem): void {
    const item = this.editingItem();
    if (!item) {
      return;
    }
    const moved = body.wishlistId !== this.selectedId();
    this.editSaving.set(true);
    this.editError.set(null);
    this.itemsService.updateItem(item.id, body).subscribe({
      next: () => {
        this.editSaving.set(false);
        this.closeEdit();
        const target = this.wishlists().find((list) => list.id === body.wishlistId)?.title;
        this.notice.set(
          moved ? `“${body.name}” was moved to “${target}”.` : `“${body.name}” was updated.`,
        );
        this.loadWishlists();
      },
      error: (err: unknown) => {
        this.editSaving.set(false);
        this.reloadIfGone(err);
        this.editError.set(this.formErrorText(err, 'Could not save the wish.'));
      },
    });
  }

  protected deleteItem(item: Item): void {
    if (!confirm(`Delete “${item.name}”?`)) {
      return;
    }
    this.listMessage.set(null);
    this.notice.set(null);
    this.itemsService.deleteItem(item.id).subscribe({
      next: () => this.loadWishlists(),
      error: (err: unknown) => {
        this.reloadIfGone(err);
        this.listMessage.set(this.describeError(err, `Could not delete “${item.name}”.`));
      },
    });
  }

  private clearAddForm(): void {
    this.addForm()?.reset();
    this.addError.set(null);
    this.addedMessage.set(null);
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

  private formErrorText(err: unknown, fallback: string): string {
    const first = Object.entries(fieldErrors(err))[0];
    return first ? `${first[0]}: ${first[1]}` : this.describeError(err, fallback);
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
