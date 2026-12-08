package com.example.taisiia.ms.controller;

import com.example.taisiia.ms.domain.dao.Priority;
import com.example.taisiia.ms.domain.dto.ItemSort;
import com.example.taisiia.ms.domain.dto.ReservationDto;
import com.example.taisiia.ms.domain.dto.ReservationRequest;
import com.example.taisiia.ms.domain.dto.SharedItemDto;
import com.example.taisiia.ms.domain.dto.SharedWishlistDto;
import com.example.taisiia.ms.exception.AlreadyReservedException;
import com.example.taisiia.ms.exception.NotReservedException;
import com.example.taisiia.ms.exception.WishlistNotFoundException;
import com.example.taisiia.ms.exception.WrongCancelCodeException;
import com.example.taisiia.ms.service.ReservationService;
import com.example.taisiia.ms.service.SharedWishlistService;
import com.example.taisiia.ms.config.SecurityConfig;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(SharedWishlistController.class)
@Import(SecurityConfig.class)
class SharedWishlistControllerTest {
    private static final String RESERVATION = "/shared/{token}/items/{itemId}/reservation";

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private SharedWishlistService sharedWishlistService;

    @MockitoBean
    private ReservationService reservationService;

    @MockitoBean
    private UserDetailsService userDetailsService;

    private final UUID itemId = UUID.randomUUID();

    @Test
    void shouldShowTheSharedListWithoutSigningIn() throws Exception {
        var itemId = UUID.randomUUID();
        when(sharedWishlistService.getSharedWishlist("k3x9q2m7a1zp", ItemSort.PRICE)).thenReturn(new SharedWishlistDto(
                "My 30th birthday", "Birthday", LocalDate.parse("2027-01-12"),
                List.of(new SharedItemDto(itemId, "Headphones", "https://shop.pl/a", new BigDecimal("899.00"),
                        Priority.MUST_HAVE, "Black", true))));

        mockMvc.perform(get("/shared/{token}", "k3x9q2m7a1zp").param("sort", "price"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("My 30th birthday"))
                .andExpect(jsonPath("$.eventDate").value("2027-01-12"))
                .andExpect(jsonPath("$.items[0].id").value(itemId.toString()))
                .andExpect(jsonPath("$.items[0].name").value("Headphones"))
                .andExpect(jsonPath("$.items[0].reserved").value(true))
                .andExpect(jsonPath("$.items[0].reservedBy").doesNotExist())
                .andExpect(jsonPath("$.items[0].reservationCodeHash").doesNotExist())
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

    @Test
    void shouldReserveWithoutSigningIn() throws Exception {
        when(reservationService.reserve("k3x9q2m7a1zp", itemId, new ReservationRequest("Anna")))
                .thenReturn(new ReservationDto("pQ7tR2vX9kLm4NcB8sWz3HyD"));

        mockMvc.perform(post(RESERVATION, "k3x9q2m7a1zp", itemId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\": \"Anna\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.cancelCode").value("pQ7tR2vX9kLm4NcB8sWz3HyD"));
    }

    @Test
    void shouldRequireAName() throws Exception {
        mockMvc.perform(post(RESERVATION, "k3x9q2m7a1zp", itemId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\": \"  \"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$[0].field").value("name"));
        verifyNoInteractions(reservationService);
    }

    @Test
    void shouldReturnConflictWhenAlreadyReserved() throws Exception {
        when(reservationService.reserve(eq("k3x9q2m7a1zp"), eq(itemId), any())).thenThrow(new AlreadyReservedException());

        mockMvc.perform(post(RESERVATION, "k3x9q2m7a1zp", itemId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\": \"Ola\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Someone has already reserved this wish."));
    }

    @Test
    void shouldReturnNotFoundWhenReservingOnAClosedLink() throws Exception {
        when(reservationService.reserve(eq("nope"), eq(itemId), any())).thenThrow(WishlistNotFoundException.shared());

        mockMvc.perform(post(RESERVATION, "nope", itemId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\": \"Anna\"}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void shouldCancelWithTheCode() throws Exception {
        mockMvc.perform(delete(RESERVATION, "k3x9q2m7a1zp", itemId).header("X-Cancel-Code", "pQ7tR2vX9kLm4NcB8sWz3HyD"))
                .andExpect(status().isNoContent());
        verify(reservationService).cancel("k3x9q2m7a1zp", itemId, "pQ7tR2vX9kLm4NcB8sWz3HyD");
    }

    @Test
    void shouldRefuseAWrongCode() throws Exception {
        doThrow(new WrongCancelCodeException()).when(reservationService).cancel("k3x9q2m7a1zp", itemId, "wrong");

        mockMvc.perform(delete(RESERVATION, "k3x9q2m7a1zp", itemId).header("X-Cancel-Code", "wrong"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("The cancel code does not match this reservation."));
    }

    @Test
    void shouldReturnNotFoundWhenCancellingAFreeWish() throws Exception {
        doThrow(new NotReservedException()).when(reservationService).cancel("k3x9q2m7a1zp", itemId, "code");

        mockMvc.perform(delete(RESERVATION, "k3x9q2m7a1zp", itemId).header("X-Cancel-Code", "code"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("This wish is not reserved."));
    }
}
