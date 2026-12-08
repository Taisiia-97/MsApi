import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { Observable } from 'rxjs';
import { isServerUnreachable } from '../../../core/http-errors';
import { Wishlist, WishlistRequest } from '../../../core/models';
import { WishlistsService } from '../../../core/wishlists.service';

/** "Share with friends": the link, who can open it, Surprise mode and a preview of the friend page. */
@Component({
  selector: 'app-share-panel',
  templateUrl: './share-panel.html',
  styleUrl: './share-panel.scss',
})
export class SharePanel {
  private readonly wishlistsService = inject(WishlistsService);

  readonly wishlist = input.required<Wishlist>();
  readonly saved = output<Wishlist>();

  protected readonly sharePath = computed(() => `/w/${this.wishlist().shareToken}`);
  protected readonly shareLink = computed(() => `${location.origin}${this.sharePath()}`);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly copied = signal(false);

  constructor() {
    effect(() => {
      this.wishlist().id;
      untracked(() => {
        this.error.set(null);
        this.copied.set(false);
      });
    });
  }

  protected copy(): void {
    navigator.clipboard?.writeText(this.shareLink()).then(
      () => {
        this.copied.set(true);
        setTimeout(() => this.copied.set(false), 2000);
      },
      () => this.error.set('Could not copy. Select the link and copy it yourself.'),
    );
  }

  protected setPublic(publicLink: boolean): void {
    this.update({ ...this.base(), publicLink }, 'Could not change link access.');
  }

  protected setSurprise(surpriseMode: boolean): void {
    this.update({ ...this.base(), surpriseMode }, 'Could not change Surprise mode.');
  }

  protected newLink(): void {
    if (!confirm('Make a new link? The old link will stop working.')) {
      return;
    }
    this.run(this.wishlistsService.newShareLink(this.wishlist().id), 'Could not make a new link.');
  }

  private base(): WishlistRequest {
    const wishlist = this.wishlist();
    return { title: wishlist.title, occasion: wishlist.occasion, eventDate: wishlist.eventDate };
  }

  private update(request: WishlistRequest, fallback: string): void {
    this.run(this.wishlistsService.updateWishlist(this.wishlist().id, request), fallback);
  }

  private run(request: Observable<Wishlist>, fallback: string): void {
    this.busy.set(true);
    this.error.set(null);
    request.subscribe({
      next: (wishlist) => {
        this.busy.set(false);
        this.saved.emit(wishlist);
      },
      error: (err: unknown) => {
        this.busy.set(false);
        if (isServerUnreachable(err)) {
          this.error.set('Cannot reach the server. Is the backend running on port 3000?');
        } else if (err instanceof HttpErrorResponse && err.status === 404) {
          this.error.set('This list no longer exists. Reload the page.');
        } else {
          this.error.set(`${fallback} Please try again.`);
        }
      },
    });
  }
}
