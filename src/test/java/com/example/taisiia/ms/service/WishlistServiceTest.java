package com.example.taisiia.ms.service;

import com.example.taisiia.ms.domain.dao.Item;
import com.example.taisiia.ms.domain.dao.User;
import com.example.taisiia.ms.domain.dao.Wishlist;
import com.example.taisiia.ms.domain.dto.WishlistRequest;
import com.example.taisiia.ms.exception.WishlistNotFoundException;
import com.example.taisiia.ms.repository.ItemRepository;
import com.example.taisiia.ms.repository.UserRepository;
import com.example.taisiia.ms.repository.WishlistRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class WishlistServiceTest {

    private static final String LOGIN = "user29@gmail.com";

    private final WishlistRepository wishlistRepository = mock(WishlistRepository.class);
    private final ItemRepository itemRepository = mock(ItemRepository.class);
    private final UserRepository userRepository = mock(UserRepository.class);
    private final WishlistService wishlistService =
            new WishlistService(wishlistRepository, itemRepository, new CurrentUserService(userRepository));
    private final User user = new User(UUID.randomUUID(), LOGIN, "Password12!");

    @BeforeEach
    void signIn() {
        var securityContext = mock(SecurityContext.class);
        var authentication = mock(Authentication.class);
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.getName()).thenReturn(LOGIN);
        SecurityContextHolder.setContext(securityContext);
        when(userRepository.findByLogin(LOGIN)).thenReturn(Optional.of(user));
        when(wishlistRepository.save(any(Wishlist.class))).thenAnswer(invocation -> invocation.getArgument(0));
    }

    @AfterEach
    void signOut() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void shouldCreateTheFirstWishlistForAUserWithoutLists() {
        when(wishlistRepository.findByUserLoginOrderByCreatedAt(LOGIN)).thenReturn(List.of());

        var result = wishlistService.getWishlists();

        assertThat(result).singleElement().satisfies(list -> {
            assertThat(list.title()).isEqualTo("My wishlist");
            assertThat(list.publicLink()).isTrue();
            assertThat(list.wishCount()).isZero();
            assertThat(list.shareToken()).matches("[a-z0-9]{12}");
        });
        verify(wishlistRepository).save(any(Wishlist.class));
    }

    @Test
    void shouldCountWishesAndAddUpPricesThatAreSet() {
        var wishlist = wishlist("Birthday");
        when(wishlistRepository.findByUserLoginOrderByCreatedAt(LOGIN)).thenReturn(List.of(wishlist));
        when(itemRepository.findByWishlist(wishlist)).thenReturn(List.of(
                item("899.00"), item("957.50"), item(null)));

        var result = wishlistService.getWishlists();

        assertThat(result).singleElement().satisfies(list -> {
            assertThat(list.wishCount()).isEqualTo(3);
            assertThat(list.totalPrice()).isEqualByComparingTo("1856.50");
        });
        verify(wishlistRepository, never()).save(any());
    }

    @Test
    void shouldCreateWishlistWithItsOwnToken() {
        var result = wishlistService.createWishlist(
                new WishlistRequest("Wedding", "Wedding", LocalDate.parse("2027-06-20"), null, null));

        var captor = ArgumentCaptor.forClass(Wishlist.class);
        verify(wishlistRepository).save(captor.capture());
        assertThat(captor.getValue().getUser()).isEqualTo(user);
        assertThat(result.title()).isEqualTo("Wedding");
        assertThat(result.eventDate()).isEqualTo(LocalDate.parse("2027-06-20"));
        assertThat(result.publicLink()).isTrue();
        assertThat(result.surpriseMode()).isFalse();
        assertThat(result.shareToken()).matches("[a-z0-9]{12}");
    }

    @Test
    void shouldCountReservedWishes() {
        var wishlist = wishlist("Birthday");
        var reserved = item("10.00");
        reserved.setReservedBy("Anna");
        reserved.setReservedAt(Instant.parse("2026-12-08T10:15:00Z"));
        when(wishlistRepository.findByUserLoginOrderByCreatedAt(LOGIN)).thenReturn(List.of(wishlist));
        when(itemRepository.findByWishlist(wishlist)).thenReturn(List.of(reserved, item(null)));

        var result = wishlistService.getWishlists();

        assertThat(result).singleElement().satisfies(list -> {
            assertThat(list.reservedCount()).isEqualTo(1);
            assertThat(list.surpriseMode()).isFalse();
        });
    }

    @Test
    void shouldHideTheReservedCountInSurpriseMode() {
        var wishlist = wishlist("Birthday");
        when(wishlistRepository.findByIdAndUserLogin(wishlist.getId(), LOGIN)).thenReturn(Optional.of(wishlist));

        var result = wishlistService.updateWishlist(wishlist.getId(), new WishlistRequest("Birthday", null, null, null, true));

        assertThat(result.surpriseMode()).isTrue();
        assertThat(result.reservedCount()).isNull();
        assertThat(result.publicLink()).isTrue();
    }

    @Test
    void shouldKeepSurpriseModeWhenMissing() {
        var wishlist = wishlist("Birthday");
        wishlist.setSurpriseMode(true);
        when(wishlistRepository.findByIdAndUserLogin(wishlist.getId(), LOGIN)).thenReturn(Optional.of(wishlist));

        var result = wishlistService.updateWishlist(wishlist.getId(), new WishlistRequest("Birthday", null, null, null, null));

        assertThat(result.surpriseMode()).isTrue();
    }

    @Test
    void shouldUpdateOwnWishlistAndKeepLinkAccessWhenMissing() {
        var wishlist = wishlist("Old");
        wishlist.setPublicLink(false);
        when(wishlistRepository.findByIdAndUserLogin(wishlist.getId(), LOGIN)).thenReturn(Optional.of(wishlist));

        var result = wishlistService.updateWishlist(wishlist.getId(),
                new WishlistRequest("Birthday", "Birthday", LocalDate.parse("2027-01-12"), null, null));

        assertThat(result.title()).isEqualTo("Birthday");
        assertThat(result.occasion()).isEqualTo("Birthday");
        assertThat(result.publicLink()).isFalse();
    }

    @Test
    void shouldSwitchLinkAccess() {
        var wishlist = wishlist("Birthday");
        when(wishlistRepository.findByIdAndUserLogin(wishlist.getId(), LOGIN)).thenReturn(Optional.of(wishlist));

        var result = wishlistService.updateWishlist(wishlist.getId(), new WishlistRequest("Birthday", null, null, false, null));

        assertThat(result.publicLink()).isFalse();
    }

    @Test
    void shouldNotTouchAnotherUsersWishlist() {
        var id = UUID.randomUUID();
        when(wishlistRepository.findByIdAndUserLogin(id, LOGIN)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> wishlistService.updateWishlist(id, new WishlistRequest("X", null, null, null, null)))
                .isInstanceOf(WishlistNotFoundException.class)
                .hasMessage("Wishlist " + id + " not found.");
        assertThatThrownBy(() -> wishlistService.deleteWishlist(id)).isInstanceOf(WishlistNotFoundException.class);
        assertThatThrownBy(() -> wishlistService.regenerateShareToken(id)).isInstanceOf(WishlistNotFoundException.class);
        verify(wishlistRepository, never()).save(any());
        verify(wishlistRepository, never()).delete(any());
    }

    @Test
    void shouldDeleteWishlistWithItsWishes() {
        var wishlist = wishlist("Birthday");
        var wishes = List.of(item("10.00"), item(null));
        when(wishlistRepository.findByIdAndUserLogin(wishlist.getId(), LOGIN)).thenReturn(Optional.of(wishlist));
        when(itemRepository.findByWishlist(wishlist)).thenReturn(wishes);

        wishlistService.deleteWishlist(wishlist.getId());

        verify(itemRepository).deleteAll(wishes);
        verify(wishlistRepository).delete(wishlist);
    }

    @Test
    void shouldMakeANewShareToken() {
        var wishlist = wishlist("Birthday");
        when(wishlistRepository.findByIdAndUserLogin(wishlist.getId(), LOGIN)).thenReturn(Optional.of(wishlist));

        var result = wishlistService.regenerateShareToken(wishlist.getId());

        assertThat(result.shareToken()).matches("[a-z0-9]{12}").isNotEqualTo("oldtoken0000");
    }

    @Test
    void shouldUseTheOldestWishlistWhenNoIdIsGiven() {
        var oldest = wishlist("My wishlist");
        when(wishlistRepository.findByUserLoginOrderByCreatedAt(LOGIN)).thenReturn(List.of(oldest, wishlist("Birthday")));

        assertThat(wishlistService.ownOrFirst(null)).isEqualTo(oldest);
    }

    private Wishlist wishlist(String title) {
        return Wishlist.builder().id(UUID.randomUUID()).user(user).title(title)
                .shareToken("oldtoken0000").publicLink(true).build();
    }

    private Item item(String price) {
        return Item.builder().id(UUID.randomUUID()).user(user).name("Wish")
                .price(price == null ? null : new BigDecimal(price)).build();
    }
}
