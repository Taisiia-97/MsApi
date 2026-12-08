import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  formatPrice,
  occasionLine,
  shopDomain,
  SORT_OPTIONS,
  wishCountLabel,
} from '../../core/format';
import { isServerUnreachable } from '../../core/http-errors';
import { ItemSort, SharedItem, SharedWishlist } from '../../core/models';
import { loadMyReservations, MyReservations, saveMyReservations } from '../../core/my-reservations';
import { SharedService } from '../../core/shared.service';
import { Logo } from '../../shared/logo';

const NAME_MAX = 100;

@Component({
  selector: 'app-shared',
  imports: [Logo, RouterLink],
  templateUrl: './shared.html',
  styleUrl: './shared.scss',
})
export class Shared implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly sharedService = inject(SharedService);

  protected readonly sortOptions = SORT_OPTIONS;
  protected readonly formatPrice = formatPrice;
  protected readonly shopDomain = shopDomain;
  protected readonly nameMax = NAME_MAX;

  protected readonly wishlist = signal<SharedWishlist | null>(null);
  protected readonly loading = signal(true);
  protected readonly notAvailable = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly sort = signal<ItemSort>('priority');

  protected readonly mine = signal<MyReservations>({});
  protected readonly reservingId = signal<string | null>(null);
  protected readonly reserveName = signal('');
  protected readonly nameError = signal<string | null>(null);
  protected readonly busyId = signal<string | null>(null);
  protected readonly notice = signal<{ itemId: string; text: string } | null>(null);
  protected readonly actionError = signal<string | null>(null);

  protected readonly occasion = computed(() => {
    const list = this.wishlist();
    return list ? occasionLine(list.occasion, list.eventDate) : '';
  });
  protected readonly countLabel = computed(() =>
    wishCountLabel(this.wishlist()?.items.length ?? 0),
  );

  private get token(): string {
    return this.route.snapshot.paramMap.get('token') ?? '';
  }

  ngOnInit(): void {
    this.mine.set(loadMyReservations(this.token));
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.sharedService.getSharedWishlist(this.token, this.sort()).subscribe({
      next: (wishlist) => {
        this.wishlist.set(wishlist);
        this.loading.set(false);
        this.forgetFreedReservations(wishlist);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        if (err instanceof HttpErrorResponse && err.status === 404) {
          this.notAvailable.set(true);
        } else if (isServerUnreachable(err)) {
          this.loadError.set('Cannot reach the server. Please try again in a minute.');
        } else {
          this.loadError.set('Could not load this wishlist. Please try again.');
        }
      },
    });
  }

  protected setSort(sort: ItemSort): void {
    if (sort !== this.sort()) {
      this.sort.set(sort);
      this.load();
    }
  }

  protected isMine(item: SharedItem): boolean {
    return item.reserved && !!this.mine()[item.id];
  }

  protected startReserve(itemId: string): void {
    this.reservingId.set(itemId);
    this.nameError.set(null);
    this.notice.set(null);
    this.actionError.set(null);
  }

  protected closeReserve(): void {
    this.reservingId.set(null);
    this.nameError.set(null);
  }

  protected reserve(event: Event, item: SharedItem): void {
    event.preventDefault();
    const name = this.reserveName().trim();
    if (!name) {
      this.nameError.set('Please enter your name.');
      return;
    }
    this.busyId.set(item.id);
    this.sharedService.reserve(this.token, item.id, name).subscribe({
      next: ({ cancelCode }) => {
        this.busyId.set(null);
        this.reservingId.set(null);
        this.remember(item.id, cancelCode);
        this.load();
      },
      error: (err: unknown) => {
        this.busyId.set(null);
        if (err instanceof HttpErrorResponse && err.status === 409) {
          this.reservingId.set(null);
          this.notice.set({ itemId: item.id, text: 'Someone reserved this a moment ago.' });
          this.load();
        } else if (err instanceof HttpErrorResponse && err.status === 404) {
          this.reservingId.set(null);
          this.load();
        } else {
          this.actionError.set(
            this.errorText(err, 'Could not reserve this wish. Please try again.'),
          );
        }
      },
    });
  }

  protected cancelReservation(item: SharedItem): void {
    const code = this.mine()[item.id];
    if (!code || !confirm('Cancel your reservation?')) {
      return;
    }
    this.actionError.set(null);
    this.busyId.set(item.id);
    this.sharedService.cancelReservation(this.token, item.id, code).subscribe({
      next: () => {
        this.busyId.set(null);
        this.forget(item.id);
        this.load();
      },
      error: (err: unknown) => {
        this.busyId.set(null);
        if (err instanceof HttpErrorResponse && (err.status === 403 || err.status === 404)) {
          this.forget(item.id);
          this.load();
        } else {
          this.actionError.set(
            this.errorText(err, 'Could not cancel the reservation. Please try again.'),
          );
        }
      },
    });
  }

  protected onNameInput(event: Event): void {
    this.reserveName.set((event.target as HTMLInputElement).value);
    this.nameError.set(null);
  }

  private remember(itemId: string, cancelCode: string): void {
    const next = { ...this.mine(), [itemId]: cancelCode };
    this.mine.set(next);
    saveMyReservations(this.token, next);
  }

  private forget(itemId: string): void {
    const { [itemId]: _removed, ...rest } = this.mine();
    this.mine.set(rest);
    saveMyReservations(this.token, rest);
  }

  /** Drops codes of wishes that are no longer reserved or no longer in the list. */
  private forgetFreedReservations(wishlist: SharedWishlist): void {
    const reserved = new Set(wishlist.items.filter((item) => item.reserved).map((item) => item.id));
    const kept = Object.fromEntries(Object.entries(this.mine()).filter(([id]) => reserved.has(id)));
    if (Object.keys(kept).length !== Object.keys(this.mine()).length) {
      this.mine.set(kept);
      saveMyReservations(this.token, kept);
    }
  }

  private errorText(err: unknown, fallback: string): string {
    return isServerUnreachable(err)
      ? 'Cannot reach the server. Please try again in a minute.'
      : fallback;
  }
}
