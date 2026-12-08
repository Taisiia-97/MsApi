package com.example.taisiia.ms.controller;

import com.example.taisiia.ms.domain.dao.Priority;
import com.example.taisiia.ms.domain.dto.ItemSort;
import com.example.taisiia.ms.domain.dto.SharedItemDto;
import com.example.taisiia.ms.domain.dto.SharedWishlistDto;
import com.example.taisiia.ms.exception.WishlistNotFoundException;
import com.example.taisiia.ms.service.SharedWishlistService;
import com.example.taisiia.ms.config.SecurityConfig;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(SharedWishlistController.class)
@Import(SecurityConfig.class)
class SharedWishlistControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private SharedWishlistService sharedWishlistService;

    @MockitoBean
    private UserDetailsService userDetailsService;

    @Test
    void shouldShowTheSharedListWithoutSigningIn() throws Exception {
        var itemId = UUID.randomUUID();
        when(sharedWishlistService.getSharedWishlist("k3x9q2m7a1zp", ItemSort.PRICE)).thenReturn(new SharedWishlistDto(
                "My 30th birthday", "Birthday", LocalDate.parse("2027-01-12"),
                List.of(new SharedItemDto(itemId, "Headphones", "https://shop.pl/a", new BigDecimal("899.00"),
                        Priority.MUST_HAVE, "Black"))));

        mockMvc.perform(get("/shared/{token}", "k3x9q2m7a1zp").param("sort", "price"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("My 30th birthday"))
                .andExpect(jsonPath("$.eventDate").value("2027-01-12"))
                .andExpect(jsonPath("$.items[0].id").value(itemId.toString()))
                .andExpect(jsonPath("$.items[0].name").value("Headphones"))
                .andExpect(jsonPath("$.shareToken").doesNotExist())
                .andExpect(jsonPath("$.publicLink").doesNotExist())
                .andExpect(jsonPath("$.user").doesNotExist());
    }

    @Test
    void shouldReturnNotFoundForUnknownOrClosedLink() throws Exception {
        when(sharedWishlistService.getSharedWishlist("nope", ItemSort.PRIORITY)).thenThrow(WishlistNotFoundException.shared());

        mockMvc.perform(get("/shared/{token}", "nope"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("This wishlist is not available."));
    }

    @Test
    void shouldRejectUnknownSort() throws Exception {
        mockMvc.perform(get("/shared/{token}", "k3x9q2m7a1zp").param("sort", "cheapest"))
                .andExpect(status().isBadRequest());
    }
}
