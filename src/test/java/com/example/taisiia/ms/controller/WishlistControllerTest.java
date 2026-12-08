package com.example.taisiia.ms.controller;

import com.example.taisiia.ms.domain.dto.WishlistDto;
import com.example.taisiia.ms.domain.dto.WishlistRequest;
import com.example.taisiia.ms.exception.WishlistNotFoundException;
import com.example.taisiia.ms.service.WishlistService;
import com.example.taisiia.ms.config.SecurityConfig;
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
import java.time.LocalDate;
import java.util.*;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(WishlistController.class)
@Import(SecurityConfig.class)
class WishlistControllerTest {

    private static final String LOGIN = "user29@gmail.com";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private WishlistService wishlistService;

    @MockitoBean
    private UserDetailsService userDetailsService;

    private String token;

    private final UUID id = UUID.randomUUID();
    private final WishlistDto birthday = new WishlistDto(id, "My 30th birthday", "Birthday", LocalDate.parse("2027-01-12"),
            "k3x9q2m7a1zp", true, false, 5, 2, new BigDecimal("1856.50"), Instant.parse("2026-12-08T10:15:00Z"));

    @BeforeEach
    void signIn() {
        token = generateToken(LOGIN);
        when(userDetailsService.loadUserByUsername(LOGIN)).thenReturn(
                new User(LOGIN, "Kotttkkkkkktttt2!", Set.of(new SimpleGrantedAuthority("USER"))));
    }

    @Test
    void shouldListWishlists() throws Exception {
        when(wishlistService.getWishlists()).thenReturn(List.of(birthday));

        mockMvc.perform(get("/wishlists").header("Authorization", token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(id.toString()))
                .andExpect(jsonPath("$[0].title").value("My 30th birthday"))
                .andExpect(jsonPath("$[0].occasion").value("Birthday"))
                .andExpect(jsonPath("$[0].eventDate").value("2027-01-12"))
                .andExpect(jsonPath("$[0].shareToken").value("k3x9q2m7a1zp"))
                .andExpect(jsonPath("$[0].publicLink").value(true))
                .andExpect(jsonPath("$[0].wishCount").value(5))
                .andExpect(jsonPath("$[0].totalPrice").value(1856.50));
    }

    @Test
    void shouldNotListWishlistsWithoutToken() throws Exception {
        mockMvc.perform(get("/wishlists")).andExpect(status().isUnauthorized());
    }

    @Test
    void shouldCreateWishlist() throws Exception {
        var request = new WishlistRequest("My 30th birthday", "Birthday", LocalDate.parse("2027-01-12"), null, null);
        when(wishlistService.createWishlist(request)).thenReturn(birthday);

        mockMvc.perform(post("/wishlists")
                        .header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(id.toString()));
    }

    @Test
    void shouldRejectBlankTitle() throws Exception {
        mockMvc.perform(post("/wishlists")
                        .header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\": \" \"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$[0].field").value("title"));
        verify(wishlistService, never()).createWishlist(any());
    }

    @Test
    void shouldRejectInvalidDate() throws Exception {
        mockMvc.perform(post("/wishlists")
                        .header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\": \"Birthday\", \"eventDate\": \"12.01.2027\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void shouldGetOneWishlist() throws Exception {
        when(wishlistService.getWishlist(id)).thenReturn(birthday);

        mockMvc.perform(get("/wishlists/{id}", id).header("Authorization", token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("My 30th birthday"));
    }

    @Test
    void shouldUpdateWishlist() throws Exception {
        var request = new WishlistRequest("My 30th birthday", "Birthday", LocalDate.parse("2027-01-12"), false, null);
        when(wishlistService.updateWishlist(id, request)).thenReturn(birthday);

        mockMvc.perform(put("/wishlists/{id}", id)
                        .header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk());
        verify(wishlistService).updateWishlist(id, request);
    }

    @Test
    void shouldReturnNotFoundForAnotherUsersWishlist() throws Exception {
        when(wishlistService.getWishlist(id)).thenThrow(WishlistNotFoundException.byId(id));
        when(wishlistService.updateWishlist(eq(id), any())).thenThrow(WishlistNotFoundException.byId(id));
        doThrow(WishlistNotFoundException.byId(id)).when(wishlistService).deleteWishlist(id);
        when(wishlistService.regenerateShareToken(id)).thenThrow(WishlistNotFoundException.byId(id));

        mockMvc.perform(get("/wishlists/{id}", id).header("Authorization", token))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Wishlist " + id + " not found."));
        mockMvc.perform(put("/wishlists/{id}", id)
                        .header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\": \"X\"}"))
                .andExpect(status().isNotFound());
        mockMvc.perform(delete("/wishlists/{id}", id).header("Authorization", token))
                .andExpect(status().isNotFound());
        mockMvc.perform(post("/wishlists/{id}/share-token", id).header("Authorization", token))
                .andExpect(status().isNotFound());
    }

    @Test
    void shouldDeleteWishlist() throws Exception {
        mockMvc.perform(delete("/wishlists/{id}", id).header("Authorization", token))
                .andExpect(status().isNoContent());
        verify(wishlistService).deleteWishlist(id);
    }

    @Test
    void shouldMakeNewShareToken() throws Exception {
        when(wishlistService.regenerateShareToken(id)).thenReturn(birthday);

        mockMvc.perform(post("/wishlists/{id}/share-token", id).header("Authorization", token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.shareToken").value("k3x9q2m7a1zp"));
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
}
