package com.example.taisiia.ms.service;

import com.example.taisiia.ms.domain.dao.Item;
import com.example.taisiia.ms.domain.dao.Priority;
import com.example.taisiia.ms.domain.dao.User;
import com.example.taisiia.ms.domain.dao.Wishlist;
import com.example.taisiia.ms.domain.dto.ItemSort;
import com.example.taisiia.ms.domain.dto.SharedItemDto;
import com.example.taisiia.ms.exception.WishlistNotFoundException;
import com.example.taisiia.ms.repository.ItemRepository;
import com.example.taisiia.ms.repository.WishlistRepository;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class SharedWishlistServiceTest {

    private final WishlistRepository wishlistRepository = mock(WishlistRepository.class);
    private final ItemRepository itemRepository = mock(ItemRepository.class);
    private final SharedWishlistService sharedWishlistService = new SharedWishlistService(wishlistRepository, itemRepository);

    @Test
    void shouldReturnTheListSortedWithoutOwnerData() {
        var user = new User(UUID.randomUUID(), "owner@gmail.com", "Password12!");
        var wishlist = Wishlist.builder().id(UUID.randomUUID()).user(user).title("My 30th birthday")
                .occasion("Birthday").eventDate(LocalDate.parse("2027-01-12")).shareToken("k3x9q2m7a1zp").publicLink(true).build();
        var cheap = wish(user, wishlist, "Book", "59.00", 1);
        var expensive = wish(user, wishlist, "Headphones", "899.00", 2);
        when(wishlistRepository.findByShareTokenAndPublicLinkTrue("k3x9q2m7a1zp")).thenReturn(Optional.of(wishlist));
        when(itemRepository.findByWishlist(wishlist)).thenReturn(List.of(expensive, cheap));

        var result = sharedWishlistService.getSharedWishlist("k3x9q2m7a1zp", ItemSort.PRICE);

        assertThat(result.title()).isEqualTo("My 30th birthday");
        assertThat(result.occasion()).isEqualTo("Birthday");
        assertThat(result.eventDate()).isEqualTo(LocalDate.parse("2027-01-12"));
        assertThat(result.items()).extracting(SharedItemDto::name).containsExactly("Book", "Headphones");
    }

    @Test
    void shouldHideUnknownOrClosedLinks() {
        when(wishlistRepository.findByShareTokenAndPublicLinkTrue("nope")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> sharedWishlistService.getSharedWishlist("nope", ItemSort.PRIORITY))
                .isInstanceOf(WishlistNotFoundException.class)
                .hasMessage("This wishlist is not available.");
    }

    private Item wish(User user, Wishlist wishlist, String name, String price, int day) {
        return Item.builder().id(UUID.randomUUID()).user(user).wishlist(wishlist).name(name)
                .price(new BigDecimal(price)).priority(Priority.NICE_TO_HAVE)
                .createdAt(Instant.parse("2026-12-01T10:00:00Z").plusSeconds(86_400L * day)).build();
    }
}
