package com.example.taisiia.ms.service;

import com.example.taisiia.ms.exception.WishlistNotFoundException;
import com.example.taisiia.ms.domain.dao.Wishlist;
import com.example.taisiia.ms.domain.dao.Item;
import com.example.taisiia.ms.domain.dao.Priority;
import com.example.taisiia.ms.domain.dao.User;
import com.example.taisiia.ms.domain.dto.ItemDto;
import com.example.taisiia.ms.domain.dto.ItemSort;
import com.example.taisiia.ms.domain.dto.RegisterItemRequest;
import com.example.taisiia.ms.exception.InvalidSortException;
import com.example.taisiia.ms.exception.ItemNotFoundException;
import com.example.taisiia.ms.repository.ItemRepository;
import com.example.taisiia.ms.repository.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class ItemServiceTest {

    private static final String LOGIN = "user29@gmail.com";

    private final ItemRepository itemRepository = mock(ItemRepository.class);
    private final UserRepository userRepository = mock(UserRepository.class);
    private final WishlistService wishlistService = mock(WishlistService.class);
    private final ItemService itemService = new ItemService(itemRepository, new CurrentUserService(userRepository), wishlistService);
    private final User user = new User(UUID.randomUUID(), LOGIN, "Password12!");

    @BeforeEach
    void signIn() {
        var securityContext = mock(SecurityContext.class);
        var authentication = mock(Authentication.class);
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.getName()).thenReturn(LOGIN);
        SecurityContextHolder.setContext(securityContext);
    }

    @AfterEach
    void signOut() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void shouldCreateItemWithAllFields() {
        var request = new RegisterItemRequest("Headphones", "Black, over-ear.",
                "https://example-electronics.pl/x", new BigDecimal("899.00"), Priority.MUST_HAVE, null);
        when(userRepository.findByLogin(LOGIN)).thenReturn(Optional.of(user));

        itemService.createItem(request);

        var itemCaptor = ArgumentCaptor.forClass(Item.class);
        verify(itemRepository).save(itemCaptor.capture());
        var saved = itemCaptor.getValue();
        assertThat(saved.getUser()).isEqualTo(user);
        assertThat(saved.getName()).isEqualTo("Headphones");
        assertThat(saved.getDescription()).isEqualTo("Black, over-ear.");
        assertThat(saved.getUrl()).isEqualTo("https://example-electronics.pl/x");
        assertThat(saved.getPrice()).isEqualByComparingTo("899.00");
        assertThat(saved.getPriority()).isEqualTo(Priority.MUST_HAVE);
    }

    @Test
    void shouldDefaultPriorityToNiceToHave() {
        when(userRepository.findByLogin(LOGIN)).thenReturn(Optional.of(user));

        itemService.createItem(new RegisterItemRequest("Book", null, null, null, null, null));

        var itemCaptor = ArgumentCaptor.forClass(Item.class);
        verify(itemRepository).save(itemCaptor.capture());
        assertThat(itemCaptor.getValue().getPriority()).isEqualTo(Priority.NICE_TO_HAVE);
    }

    @Test
    void shouldMapAllFieldsToTheDto() {
        var createdAt = Instant.parse("2026-12-08T10:15:00Z");
        var item = Item.builder().id(UUID.randomUUID()).user(user).name("Book").description("Paperback")
                .url("https://example-books.pl/ddia").price(new BigDecimal("189.00"))
                .priority(Priority.NICE_TO_HAVE).createdAt(createdAt).build();
        when(itemRepository.findByUserLogin(LOGIN)).thenReturn(List.of(item));

        var result = itemService.getItems(null, ItemSort.PRIORITY);

        assertThat(result).containsExactly(new ItemDto(item.getId(), null, "Book", "https://example-books.pl/ddia",
                new BigDecimal("189.00"), Priority.NICE_TO_HAVE, "Paperback", false, null, createdAt));
    }

    @Test
    void shouldShowWhoReservedAWish() {
        var wishlist = Wishlist.builder().id(UUID.randomUUID()).user(user).title("Birthday").build();
        var item = Item.builder().id(UUID.randomUUID()).user(user).wishlist(wishlist).name("Book")
                .reservedBy("Anna").reservedAt(Instant.parse("2026-12-08T10:15:00Z")).reservationCodeHash("a".repeat(64)).build();
        when(itemRepository.findByUserLogin(LOGIN)).thenReturn(List.of(item));

        var result = itemService.getItems(null, ItemSort.PRIORITY);

        assertThat(result).singleElement().satisfies(dto -> {
            assertThat(dto.reserved()).isTrue();
            assertThat(dto.reservedBy()).isEqualTo("Anna");
        });
    }

    @Test
    void shouldHideReservationsInSurpriseMode() {
        var wishlist = Wishlist.builder().id(UUID.randomUUID()).user(user).title("Birthday").surpriseMode(true).build();
        var item = Item.builder().id(UUID.randomUUID()).user(user).wishlist(wishlist).name("Book")
                .reservedBy("Anna").reservedAt(Instant.parse("2026-12-08T10:15:00Z")).build();
        when(itemRepository.findByUserLogin(LOGIN)).thenReturn(List.of(item));

        var result = itemService.getItems(null, ItemSort.PRIORITY);

        assertThat(result).singleElement().satisfies(dto -> {
            assertThat(dto.reserved()).isNull();
            assertThat(dto.reservedBy()).isNull();
        });
    }

    @Test
    void shouldKeepTheReservationWhenEditingAWish() {
        var id = UUID.randomUUID();
        var reservedAt = Instant.parse("2026-12-08T10:15:00Z");
        var item = Item.builder().id(id).user(user).name("Old").priority(Priority.NICE_TO_HAVE)
                .reservedBy("Anna").reservedAt(reservedAt).reservationCodeHash("a".repeat(64)).build();
        when(itemRepository.findByIdAndUserLogin(id, LOGIN)).thenReturn(Optional.of(item));
        when(itemRepository.save(any(Item.class))).thenAnswer(invocation -> invocation.getArgument(0));

        itemService.updateItem(id, new RegisterItemRequest("New", null, null, null, null, null));

        assertThat(item.getReservedBy()).isEqualTo("Anna");
        assertThat(item.getReservedAt()).isEqualTo(reservedAt);
        assertThat(item.getReservationCodeHash()).isEqualTo("a".repeat(64));
    }

    private final Item cheapNice = wish("cheapNice", Priority.NICE_TO_HAVE, "159.00", 1);
    private final Item noPriceMust = wish("noPriceMust", Priority.MUST_HAVE, null, 2);
    private final Item expensiveMust = wish("expensiveMust", Priority.MUST_HAVE, "899.00", 3);
    private final Item cheapMust = wish("cheapMust", Priority.MUST_HAVE, "159.00", 4);

    @Test
    void sortsByPriorityThenNewest() {
        assertThat(namesSortedBy(ItemSort.PRIORITY)).containsExactly("cheapMust", "expensiveMust", "noPriceMust", "cheapNice");
    }

    @Test
    void sortsByPriceWithNoPriceLastThenNewest() {
        assertThat(namesSortedBy(ItemSort.PRICE)).containsExactly("cheapMust", "cheapNice", "expensiveMust", "noPriceMust");
    }

    @Test
    void sortsByNewest() {
        assertThat(namesSortedBy(ItemSort.NEWEST)).containsExactly("cheapMust", "expensiveMust", "noPriceMust", "cheapNice");
    }

    @Test
    void parsesSortCaseInsensitively() {
        assertThat(ItemSort.from("Price")).isEqualTo(ItemSort.PRICE);
        assertThatThrownBy(() -> ItemSort.from("cheapest")).isInstanceOf(InvalidSortException.class);
    }

    private List<String> namesSortedBy(ItemSort sort) {
        when(itemRepository.findByUserLogin(LOGIN)).thenReturn(List.of(cheapNice, noPriceMust, expensiveMust, cheapMust));
        return itemService.getItems(null, sort).stream().map(ItemDto::name).toList();
    }

    private Item wish(String name, Priority priority, String price, int day) {
        return Item.builder().id(UUID.randomUUID()).user(user).name(name).priority(priority)
                .price(price == null ? null : new BigDecimal(price))
                .createdAt(Instant.parse("2026-12-01T10:00:00Z").plusSeconds(86_400L * day)).build();
    }

    @Test
    void shouldUpdateOwnItem() {
        var id = UUID.randomUUID();
        var item = Item.builder().id(id).user(user).name("Old").priority(Priority.NICE_TO_HAVE).build();
        when(itemRepository.findByIdAndUserLogin(id, LOGIN)).thenReturn(Optional.of(item));
        when(itemRepository.save(any(Item.class))).thenAnswer(invocation -> invocation.getArgument(0));

        var result = itemService.updateItem(id, new RegisterItemRequest("New", "Note",
                "https://shop.pl/a", new BigDecimal("10.50"), Priority.MUST_HAVE, null));

        assertThat(result.name()).isEqualTo("New");
        assertThat(result.price()).isEqualByComparingTo("10.50");
        assertThat(result.priority()).isEqualTo(Priority.MUST_HAVE);
        verify(itemRepository).save(item);
    }

    @Test
    void shouldNotUpdateItemOfAnotherUser() {
        var id = UUID.randomUUID();
        when(itemRepository.findByIdAndUserLogin(id, LOGIN)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> itemService.updateItem(id, new RegisterItemRequest("New", null, null, null, null, null)))
                .isInstanceOf(ItemNotFoundException.class);
        verify(itemRepository, never()).save(any());
    }

    @Test
    void shouldDeleteOwnItem() {
        var id = UUID.randomUUID();
        var item = Item.builder().id(id).user(user).name("Old").build();
        when(itemRepository.findByIdAndUserLogin(id, LOGIN)).thenReturn(Optional.of(item));

        itemService.deleteItem(id);

        verify(itemRepository).delete(item);
    }

    @Test
    void shouldNotDeleteItemOfAnotherUser() {
        var id = UUID.randomUUID();
        when(itemRepository.findByIdAndUserLogin(id, LOGIN)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> itemService.deleteItem(id)).isInstanceOf(ItemNotFoundException.class);
        verify(itemRepository, never()).delete(any());
    }

    @Test
    void shouldPutNewItemInTheChosenWishlist() {
        var wishlist = Wishlist.builder().id(UUID.randomUUID()).user(user).title("Birthday").build();
        when(userRepository.findByLogin(LOGIN)).thenReturn(Optional.of(user));
        when(wishlistService.ownOrFirst(wishlist.getId())).thenReturn(wishlist);

        itemService.createItem(new RegisterItemRequest("Book", null, null, null, null, wishlist.getId()));

        var itemCaptor = ArgumentCaptor.forClass(Item.class);
        verify(itemRepository).save(itemCaptor.capture());
        assertThat(itemCaptor.getValue().getWishlist()).isEqualTo(wishlist);
    }

    @Test
    void shouldNotCreateItemInAnotherUsersWishlist() {
        var foreignId = UUID.randomUUID();
        when(userRepository.findByLogin(LOGIN)).thenReturn(Optional.of(user));
        when(wishlistService.ownOrFirst(foreignId)).thenThrow(WishlistNotFoundException.byId(foreignId));

        assertThatThrownBy(() -> itemService.createItem(new RegisterItemRequest("Book", null, null, null, null, foreignId)))
                .isInstanceOf(WishlistNotFoundException.class);
        verify(itemRepository, never()).save(any());
    }

    @Test
    void shouldListOnlyTheItemsOfOneWishlist() {
        var wishlist = Wishlist.builder().id(UUID.randomUUID()).user(user).title("Birthday").build();
        var book = Item.builder().id(UUID.randomUUID()).user(user).wishlist(wishlist).name("Book")
                .priority(Priority.NICE_TO_HAVE).build();
        when(wishlistService.findOwn(wishlist.getId())).thenReturn(wishlist);
        when(itemRepository.findByWishlist(wishlist)).thenReturn(List.of(book));

        var result = itemService.getItems(wishlist.getId(), ItemSort.PRIORITY);

        assertThat(result).extracting(ItemDto::name).containsExactly("Book");
        assertThat(result.get(0).wishlistId()).isEqualTo(wishlist.getId());
        verify(itemRepository, never()).findByUserLogin(any());
    }

    @Test
    void shouldMoveItemToAnotherOwnWishlist() {
        var from = Wishlist.builder().id(UUID.randomUUID()).user(user).title("My wishlist").build();
        var to = Wishlist.builder().id(UUID.randomUUID()).user(user).title("Birthday").build();
        var id = UUID.randomUUID();
        var item = Item.builder().id(id).user(user).wishlist(from).name("Book").build();
        when(itemRepository.findByIdAndUserLogin(id, LOGIN)).thenReturn(Optional.of(item));
        when(wishlistService.findOwn(to.getId())).thenReturn(to);
        when(itemRepository.save(any(Item.class))).thenAnswer(invocation -> invocation.getArgument(0));

        var result = itemService.updateItem(id, new RegisterItemRequest("Book", null, null, null, null, to.getId()));

        assertThat(result.wishlistId()).isEqualTo(to.getId());
    }

    @Test
    void shouldKeepTheWishlistWhenUpdateHasNoWishlistId() {
        var list = Wishlist.builder().id(UUID.randomUUID()).user(user).title("My wishlist").build();
        var id = UUID.randomUUID();
        var item = Item.builder().id(id).user(user).wishlist(list).name("Book").build();
        when(itemRepository.findByIdAndUserLogin(id, LOGIN)).thenReturn(Optional.of(item));
        when(itemRepository.save(any(Item.class))).thenAnswer(invocation -> invocation.getArgument(0));

        var result = itemService.updateItem(id, new RegisterItemRequest("Book", null, null, null, null, null));

        assertThat(result.wishlistId()).isEqualTo(list.getId());
        verify(wishlistService, never()).findOwn(any());
    }
}
