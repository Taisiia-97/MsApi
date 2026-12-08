package com.example.taisiia.ms.domain.dto;

import com.example.taisiia.ms.domain.dao.Priority;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.UUID;

public record RegisterItemRequest(
        @NotBlank
        @Size(max = 255)
        String name,
        @Schema(description = "Note for friends: size, colour, model.")
        @Size(max = 65535)
        String description,
        @Schema(description = "Link to the shop page, starting with http:// or https://.")
        @Size(max = 2048)
        @Pattern(regexp = "^https?://.+", message = "must start with http:// or https://")
        String url,
        @Schema(description = "Price in zł, up to 2 decimals.")
        @DecimalMin("0.00")
        @Digits(integer = 8, fraction = 2)
        BigDecimal price,
        @Schema(description = "Defaults to NICE_TO_HAVE when missing.")
        Priority priority,
        @Schema(description = "The wishlist to put the wish in. On create, missing means your first list; on update, a different id moves the wish and missing keeps it where it is.")
        UUID wishlistId) {
}
