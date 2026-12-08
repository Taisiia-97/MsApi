package com.example.taisiia.ms.domain.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record WishlistRequest(
        @NotBlank
        @Size(max = 255)
        String title,
        @Schema(description = "For example Birthday, Wedding, Holidays.")
        @Size(max = 100)
        String occasion,
        @Schema(description = "Date of the occasion, ISO format.", example = "2027-01-12")
        LocalDate eventDate,
        @Schema(description = "Whether anyone with the share link can view the list. Defaults to true on create; kept as is on update when missing.")
        Boolean publicLink,
        @Schema(description = "Hide from the owner which wishes are reserved. Defaults to false on create; kept as is on update when missing.")
        Boolean surpriseMode) {
}
