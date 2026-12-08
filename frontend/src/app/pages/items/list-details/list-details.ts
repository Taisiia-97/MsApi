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
import { occasionLine } from '../../../core/format';
import { fieldErrors, isServerUnreachable } from '../../../core/http-errors';
import { Wishlist, WishlistRequest } from '../../../core/models';
import { WishlistsService } from '../../../core/wishlists.service';

@Component({
  selector: 'app-list-details',
  templateUrl: './list-details.html',
  styleUrl: './list-details.scss',
})
export class ListDetails {
  private readonly wishlistsService = inject(WishlistsService);

  readonly wishlist = input.required<Wishlist>();
  readonly editOnOpen = input(false);
  readonly saved = output<Wishlist>();
  readonly deleted = output<Wishlist>();

  private readonly wishlistId = computed(() => this.wishlist().id);

  protected readonly occasion = computed(() =>
    occasionLine(this.wishlist().occasion, this.wishlist().eventDate),
  );
  protected readonly shareLink = computed(
    () => `${location.origin}/w/${this.wishlist().shareToken}`,
  );

  protected readonly editing = signal(false);
  protected readonly title = signal('');
  protected readonly occasionInput = signal('');
  protected readonly eventDate = signal('');
  protected readonly titleTouched = signal(false);
  protected readonly titleMissing = computed(() => this.title().trim().length === 0);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly copied = signal(false);

  constructor() {
    effect(() => {
      this.wishlistId();
      const open = this.editOnOpen();
      untracked(() => {
        this.error.set(null);
        this.copied.set(false);
        if (open) {
          this.startEdit();
        } else {
          this.editing.set(false);
        }
      });
    });
  }

  protected startEdit(): void {
    const wishlist = this.wishlist();
    this.title.set(wishlist.title);
    this.occasionInput.set(wishlist.occasion ?? '');
    this.eventDate.set(wishlist.eventDate ?? '');
    this.titleTouched.set(false);
    this.error.set(null);
    this.editing.set(true);
  }

  protected saveEdit(event: Event): void {
    event.preventDefault();
    this.titleTouched.set(true);
    if (this.titleMissing() || this.busy()) {
      return;
    }
    this.update(
      {
        title: this.title().trim(),
        occasion: this.occasionInput().trim() || null,
        eventDate: this.eventDate() || null,
        publicLink: this.wishlist().publicLink,
      },
      'Could not save the list.',
      () => this.editing.set(false),
    );
  }

  protected setPublic(publicLink: boolean): void {
    const wishlist = this.wishlist();
    this.update(
      {
        title: wishlist.title,
        occasion: wishlist.occasion,
        eventDate: wishlist.eventDate,
        publicLink,
      },
      'Could not change link access.',
    );
  }

  protected setSurprise(surpriseMode: boolean): void {
    const wishlist = this.wishlist();
    this.update(
      {
        title: wishlist.title,
        occasion: wishlist.occasion,
        eventDate: wishlist.eventDate,
        surpriseMode,
      },
      'Could not change Surprise mode.',
    );
  }

  protected newLink(): void {
    if (!confirm('Make a new link? The old link will stop working.')) {
      return;
    }
    this.run(
      this.wishlistsService.newShareLink(this.wishlistId()),
      'Could not make a new link.',
      (wishlist) => this.saved.emit(wishlist),
    );
  }

  protected deleteList(): void {
    const wishlist = this.wishlist();
    const wishes = wishlist.wishCount === 1 ? '1 wish' : `${wishlist.wishCount} wishes`;
    if (!confirm(`Delete “${wishlist.title}” and its ${wishes}?`)) {
      return;
    }
    this.run(this.wishlistsService.deleteWishlist(wishlist.id), 'Could not delete the list.', () =>
      this.deleted.emit(wishlist),
    );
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

  private update(request: WishlistRequest, fallback: string, done?: () => void): void {
    this.run(
      this.wishlistsService.updateWishlist(this.wishlistId(), request),
      fallback,
      (wishlist) => {
        done?.();
        this.saved.emit(wishlist);
      },
    );
  }

  private run<T>(request: Observable<T>, fallback: string, next: (value: T) => void): void {
    this.busy.set(true);
    this.error.set(null);
    request.subscribe({
      next: (value) => {
        this.busy.set(false);
        next(value);
      },
      error: (err: unknown) => {
        this.busy.set(false);
        const first = Object.entries(fieldErrors(err))[0];
        if (first) {
          this.error.set(`${first[0]}: ${first[1]}`);
        } else if (isServerUnreachable(err)) {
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
