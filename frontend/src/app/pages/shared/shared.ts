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
import { ItemSort, SharedWishlist } from '../../core/models';
import { SharedService } from '../../core/shared.service';
import { Logo } from '../../shared/logo';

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

  protected readonly wishlist = signal<SharedWishlist | null>(null);
  protected readonly loading = signal(true);
  protected readonly notAvailable = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly sort = signal<ItemSort>('priority');

  protected readonly occasion = computed(() => {
    const list = this.wishlist();
    return list ? occasionLine(list.occasion, list.eventDate) : '';
  });
  protected readonly countLabel = computed(() =>
    wishCountLabel(this.wishlist()?.items.length ?? 0),
  );

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    const token = this.route.snapshot.paramMap.get('token') ?? '';
    this.loading.set(true);
    this.loadError.set(null);
    this.sharedService.getSharedWishlist(token, this.sort()).subscribe({
      next: (wishlist) => {
        this.wishlist.set(wishlist);
        this.loading.set(false);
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
}
