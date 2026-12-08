package com.example.taisiia.ms.controller;

import com.example.taisiia.ms.exception.WishlistNotFoundException;
import com.example.taisiia.ms.config.SecurityConfig;
import com.example.taisiia.ms.domain.dao.Priority;
import com.example.taisiia.ms.domain.dto.ItemDto;
import com.example.taisiia.ms.domain.dto.ItemSort;
import com.example.taisiia.ms.domain.dto.RegisterItemRequest;
import com.example.taisiia.ms.exception.ItemNotFoundException;
import com.example.taisiia.ms.service.ItemService;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(ItemController.class)
@Import(SecurityConfig.class)
class ItemControllerTest {

    private static final String LOGIN = "user29@gmail.com";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private ItemService itemService;

    @MockitoBean
    private UserDetailsService userDetailsService;

    private String token;

    @BeforeEach
    void signIn() {
        token = generateToken(LOGIN);
        when(userDetailsService.loadUserByUsername(LOGIN)).thenReturn(
                new User(LOGIN, "Kotttkkkkkktttt2!", Set.of(new SimpleGrantedAuthority("USER"))));
    }

    @Test
    void shouldGetItemsSortedByPriorityByDefault() throws Exception {
        var itemUuid = UUID.randomUUID();
        var item = new ItemDto(itemUuid, null, "My item", "https://shop.pl/a", new BigDecimal("899.00"),
                Priority.MUST_HAVE, "My item description", true, "Anna", Instant.parse("2026-12-08T10:15:00Z"));
        when(itemService.getItems(null, ItemSort.PRIORITY)).thenReturn(List.of(item));

        mockMvc.perform(get("/items").header("Authorization", token))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$[0].id").value(itemUuid.toString()))
                .andExpect(jsonPath("$[0].name").value("My item"))
                .andExpect(jsonPath("$[0].reserved").value(true))
                .andExpect(jsonPath("$[0].reservedBy").value("Anna"))
                .andExpect(jsonPath("$[0].url").value("https://shop.pl/a"))
                .andExpect(jsonPath("$[0].price").value(899.00))
                .andExpect(jsonPath("$[0].priority").value("MUST_HAVE"))
                .andExpect(jsonPath("$[0].description").value("My item description"))
                .andExpect(jsonPath("$[0].createdAt").value("2026-12-08T10:15:00Z"));
    }

    @Test
    void shouldPassTheSortParameter() throws Exception {
        when(itemService.getItems(null, ItemSort.NEWEST)).thenReturn(List.of());

        mockMvc.perform(get("/items").param("sort", "newest").header("Authorization", token))
                .andExpect(status().isOk());

        verify(itemService).getItems(null, ItemSort.NEWEST);
    }

    @Test
    void shouldRejectUnknownSort() throws Exception {
        mockMvc.perform(get("/items").param("sort", "cheapest").header("Authorization", token))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Unknown sort 'cheapest'. Use priority, price or newest."));
    }

    @Test
    void shouldNotGetItemsIfTokenIsInvalid() throws Exception {
        mockMvc.perform(get("/items").header("Authorization", "Empty "))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void shouldCreateItem() throws Exception {
        var request = new RegisterItemRequest("My item", "My item description",
                "https://shop.pl/a", new BigDecimal("10.00"), Priority.NICE_TO_HAVE, null);

        mockMvc.perform(post("/items")
                        .header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isNoContent());

        verify(itemService).createItem(request);
    }

    @Test
    void shouldRejectInvalidUrlAndNegativePrice() throws Exception {
        var request = new RegisterItemRequest("My item", null, "shop.pl", new BigDecimal("-5"), null, null);

        mockMvc.perform(post("/items")
                        .header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$[?(@.field == 'url')]").exists())
                .andExpect(jsonPath("$[?(@.field == 'price')]").exists());

        verify(itemService, never()).createItem(any());
    }

    @Test
    void shouldRejectUnknownPriority() throws Exception {
        mockMvc.perform(post("/items")
                        .header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"My item\",\"priority\":\"URGENT\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void shouldNotCreateItemsIfTokenIsInvalid() throws Exception {
        var request = new RegisterItemRequest("My item", null, null, null, null, null);
        mockMvc.perform(post("/items")
                        .header("Authorization", "Empty ")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void shouldUpdateItem() throws Exception {
        var id = UUID.randomUUID();
        var request = new RegisterItemRequest("New name", null, null, new BigDecimal("15.00"), Priority.MUST_HAVE, null);
        var updated = new ItemDto(id, null, "New name", null, new BigDecimal("15.00"), Priority.MUST_HAVE, null,
                false, null, Instant.parse("2026-12-08T10:15:00Z"));
        when(itemService.updateItem(id, request)).thenReturn(updated);

        mockMvc.perform(put("/items/{id}", id)
                        .header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("New name"))
                .andExpect(jsonPath("$.priority").value("MUST_HAVE"));
    }

    @Test
    void shouldReturnNotFoundWhenUpdatingMissingItem() throws Exception {
        var id = UUID.randomUUID();
        when(itemService.updateItem(eq(id), any())).thenThrow(new ItemNotFoundException(id));

        mockMvc.perform(put("/items/{id}", id)
                        .header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"New name\"}"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Item " + id + " not found."));
    }

    @Test
    void shouldDeleteItem() throws Exception {
        var id = UUID.randomUUID();

        mockMvc.perform(delete("/items/{id}", id).header("Authorization", token))
                .andExpect(status().isNoContent());

        verify(itemService).deleteItem(id);
    }

    @Test
    void shouldReturnNotFoundWhenDeletingMissingItem() throws Exception {
        var id = UUID.randomUUID();
        doThrow(new ItemNotFoundException(id)).when(itemService).deleteItem(id);

        mockMvc.perform(delete("/items/{id}", id).header("Authorization", token))
                .andExpect(status().isNotFound());
    }

    @Test
    void shouldNotDeleteItemIfTokenIsInvalid() throws Exception {
        mockMvc.perform(delete("/items/{id}", UUID.randomUUID()).header("Authorization", "Empty "))
                .andExpect(status().isUnauthorized());
    }

    private String generateToken(String login) {
        String secret = "uSeNh1Y+V+v8U8WztPz8uX58Nd7JHjz8Fid4jVwFJxE=";
        var secretKey = Keys.hmacShaKeyFor(Decoders.BASE64.decode(secret));
        Map<String, Object> claims = new HashMap<>();
        return "Bearer " + Jwts.builder()
                .header()
                .type("JWT")
                .and()
                .claims()
                .add(claims)
                .subject(login)
                .issuedAt(new Date(System.currentTimeMillis()))
                .expiration(new Date(System.currentTimeMillis() + 1000 * 60 * 60))
                .and()
                .signWith(secretKey)
                .compact();
    }

    @Test
    void shouldPassTheWishlistIdParameter() throws Exception {
        var wishlistId = UUID.randomUUID();
        when(itemService.getItems(wishlistId, ItemSort.PRIORITY)).thenReturn(List.of());

        mockMvc.perform(get("/items").param("wishlistId", wishlistId.toString()).header("Authorization", token))
                .andExpect(status().isOk());

        verify(itemService).getItems(wishlistId, ItemSort.PRIORITY);
    }

    @Test
    void shouldReturnNotFoundForAnotherUsersWishlist() throws Exception {
        var wishlistId = UUID.randomUUID();
        doThrow(WishlistNotFoundException.byId(wishlistId)).when(itemService).createItem(any());
        var request = new RegisterItemRequest("My item", null, null, null, null, wishlistId);

        mockMvc.perform(post("/items")
                        .header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Wishlist " + wishlistId + " not found."));
    }
}
