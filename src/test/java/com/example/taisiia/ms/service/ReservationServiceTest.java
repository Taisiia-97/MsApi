package com.example.taisiia.ms.service;

import com.example.taisiia.ms.domain.dao.Item;
import com.example.taisiia.ms.domain.dao.User;
import com.example.taisiia.ms.domain.dao.Wishlist;
import com.example.taisiia.ms.domain.dto.ReservationRequest;
import com.example.taisiia.ms.exception.AlreadyReservedException;
import com.example.taisiia.ms.exception.ItemNotFoundException;
import com.example.taisiia.ms.exception.NotReservedException;
import com.example.taisiia.ms.exception.WishlistNotFoundException;
import com.example.taisiia.ms.exception.WrongCancelCodeException;
import com.example.taisiia.ms.repository.ItemRepository;
import com.example.taisiia.ms.repository.WishlistRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

class ReservationServiceTest {
    private static final String TOKEN = "k3x9q2m7a1zp";

    private final WishlistRepository wishlistRepository = mock(WishlistRepository.class);
    private final ItemRepository itemRepository = mock(ItemRepository.class);
    private final ReservationService reservationService = new ReservationService(wishlistRepository, itemRepository);

    private final User owner = new User(UUID.randomUUID(), "owner@gmail.com", "Password12!");
    private final Wishlist wishlist = Wishlist.builder().id(UUID.randomUUID()).user(owner).title("Birthday")
            .shareToken(TOKEN).publicLink(true).build();
    private final UUID itemId = UUID.randomUUID();

    @BeforeEach
    void openLink() {
        when(wishlistRepository.findByShareTokenAndPublicLinkTrue(TOKEN)).thenReturn(Optional.of(wishlist));
    }

    @Test
    void shouldReserveAndStoreOnlyTheHashOfTheCode() {
        when(itemRepository.reserve(eq(itemId), eq(wishlist), anyString(), any(Instant.class), anyString())).thenReturn(1);

        var result = reservationService.reserve(TOKEN, itemId, new ReservationRequest("  Anna "));

        var hash = ArgumentCaptor.forClass(String.class);
        verify(itemRepository).reserve(eq(itemId), eq(wishlist), eq("Anna"), any(Instant.class), hash.capture());
        assertThat(result.cancelCode()).matches("[A-Za-z0-9]{24}");
        assertThat(hash.getValue()).matches("[0-9a-f]{64}")
                .isEqualTo(ReservationService.hash(result.cancelCode()))
                .isNotEqualTo(result.cancelCode());
    }

    @Test
    void shouldRefuseAWishThatIsAlreadyReserved() {
        when(itemRepository.reserve(eq(itemId), eq(wishlist), anyString(), any(Instant.class), anyString())).thenReturn(0);
        when(itemRepository.findByIdAndWishlist(itemId, wishlist)).thenReturn(Optional.of(reservedItem()));

        assertThatThrownBy(() -> reservationService.reserve(TOKEN, itemId, new ReservationRequest("Ola")))
                .isInstanceOf(AlreadyReservedException.class);
    }

    @Test
    void shouldNotReserveAWishFromAnotherList() {
        when(itemRepository.reserve(eq(itemId), eq(wishlist), anyString(), any(Instant.class), anyString())).thenReturn(0);
        when(itemRepository.findByIdAndWishlist(itemId, wishlist)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> reservationService.reserve(TOKEN, itemId, new ReservationRequest("Anna")))
                .isInstanceOf(ItemNotFoundException.class);
    }

    @Test
    void shouldNotReserveOnAClosedLink() {
        when(wishlistRepository.findByShareTokenAndPublicLinkTrue("closed")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> reservationService.reserve("closed", itemId, new ReservationRequest("Anna")))
                .isInstanceOf(WishlistNotFoundException.class);
        verify(itemRepository, never()).reserve(any(), any(), any(), any(), any());
    }

    @Test
    void shouldCancelWithTheRightCode() {
        when(itemRepository.cancelReservation(itemId, wishlist, ReservationService.hash("code"))).thenReturn(1);

        reservationService.cancel(TOKEN, itemId, "code");

        verify(itemRepository).cancelReservation(itemId, wishlist, ReservationService.hash("code"));
    }

    @Test
    void shouldRefuseAWrongCode() {
        when(itemRepository.cancelReservation(itemId, wishlist, ReservationService.hash("wrong"))).thenReturn(0);
        when(itemRepository.findByIdAndWishlist(itemId, wishlist)).thenReturn(Optional.of(reservedItem()));

        assertThatThrownBy(() -> reservationService.cancel(TOKEN, itemId, "wrong"))
                .isInstanceOf(WrongCancelCodeException.class);
    }

    @Test
    void shouldRefuseAMissingCode() {
        when(itemRepository.findByIdAndWishlist(itemId, wishlist)).thenReturn(Optional.of(reservedItem()));

        assertThatThrownBy(() -> reservationService.cancel(TOKEN, itemId, null))
                .isInstanceOf(WrongCancelCodeException.class);
        verify(itemRepository, never()).cancelReservation(any(), any(), any());
    }

    @Test
    void shouldSayWhenTheWishIsNotReserved() {
        when(itemRepository.cancelReservation(any(), any(), any())).thenReturn(0);
        when(itemRepository.findByIdAndWishlist(itemId, wishlist))
                .thenReturn(Optional.of(Item.builder().id(itemId).wishlist(wishlist).name("Book").build()));

        assertThatThrownBy(() -> reservationService.cancel(TOKEN, itemId, "code"))
                .isInstanceOf(NotReservedException.class);
    }

    private Item reservedItem() {
        return Item.builder().id(itemId).wishlist(wishlist).name("Book").reservedBy("Anna")
                .reservedAt(Instant.parse("2026-12-08T10:15:00Z")).reservationCodeHash("a".repeat(64)).build();
    }
}
