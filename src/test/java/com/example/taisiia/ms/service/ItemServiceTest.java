package com.example.taisiia.ms.service;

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
    private final ItemService itemService = new ItemService(itemRepository, userRepository);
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
                "https://example-electronics.pl/x", new BigDecimal("899.00"), Priority.MUST_HAVE);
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

        itemService.createItem(new RegisterItemRequest("Book", null, null, null, null));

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

        var result = itemService.getItemsByUser(ItemSort.PRIORITY);

        assertThat(result).containsExactly(new ItemDto(item.getId(), "Book", "https://example-books.pl/ddia",
                new BigDecimal("189.00"), Priority.NICE_TO_HAVE, "Paperback", createdAt));
    }

    // Four wishes, created a day apart: cheapNice (oldest), noPriceMust, expensiveMust, cheapMust (newest).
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
        return itemService.getItemsByUser(sort).stream().map(ItemDto::name).toList();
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
                "https://shop.pl/a", new BigDecimal("10.50"), Priority.MUST_HAVE));

        assertThat(result.name()).isEqualTo("New");
        assertThat(result.price()).isEqualByComparingTo("10.50");
        assertThat(result.priority()).isEqualTo(Priority.MUST_HAVE);
        verify(itemRepository).save(item);
    }

    @Test
    void shouldNotUpdateItemOfAnotherUser() {
        var id = UUID.randomUUID();
        when(itemRepository.findByIdAndUserLogin(id, LOGIN)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> itemService.updateItem(id, new RegisterItemRequest("New", null, null, null, null)))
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
}
