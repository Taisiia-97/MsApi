package com.example.taisiia.ms.domain.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ReservationRequest(
        @Schema(description = "The friend's name. Only the wishlist owner sees it.", example = "Anna")
        @NotBlank
        @Size(max = 100)
        String name) {
}
