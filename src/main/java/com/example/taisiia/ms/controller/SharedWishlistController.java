package com.example.taisiia.ms.controller;

import com.example.taisiia.ms.domain.dto.ErrorDto;
import com.example.taisiia.ms.domain.dto.ItemSort;
import com.example.taisiia.ms.domain.dto.SharedWishlistDto;
import com.example.taisiia.ms.service.SharedWishlistService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import lombok.AllArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping(path = "/shared")
@AllArgsConstructor
public class SharedWishlistController {
    private static final String SHARED_EXAMPLE = """
            {
              "title": "My 30th birthday",
              "occasion": "Birthday",
              "eventDate": "2027-01-12",
              "items": [
                {
                  "id": "3ee09787-29ea-4adf-8570-28f1999fb17f",
                  "name": "Noise-cancelling headphones",
                  "url": "https://example-electronics.pl/headphones-x",
                  "price": 899.00,
                  "priority": "MUST_HAVE",
                  "description": "Black, over-ear."
                }
              ]
            }
            """;

    private final SharedWishlistService sharedWishlistService;

    @Operation(description = "Public: the wishlist behind a share link, for friends without an account. Never includes the owner's data.")
    @SecurityRequirements
    @ApiResponses({
            @ApiResponse(description = "The shared wishlist.", responseCode = "200", content = @Content(
                    mediaType = MediaType.APPLICATION_JSON_VALUE,
                    schema = @Schema(implementation = SharedWishlistDto.class),
                    examples = @ExampleObject(name = "Shared wishlist", value = SHARED_EXAMPLE))),
            @ApiResponse(description = "Unknown sort value.", responseCode = "400", content = @Content(
                    mediaType = MediaType.APPLICATION_JSON_VALUE,
                    schema = @Schema(implementation = ErrorDto.class),
                    examples = @ExampleObject(name = "Unknown sort",
                            value = "{ \"message\": \"Unknown sort 'cheapest'. Use priority, price or newest.\" }"))),
            @ApiResponse(description = "Unknown link, or the owner switched link access off.", responseCode = "404", content = @Content(
                    mediaType = MediaType.APPLICATION_JSON_VALUE,
                    schema = @Schema(implementation = ErrorDto.class),
                    examples = @ExampleObject(name = "Not available", value = "{ \"message\": \"This wishlist is not available.\" }")))
    })
    @GetMapping("/{token}")
    public SharedWishlistDto getSharedWishlist(
            @PathVariable String token,
            @Parameter(description = "priority: Must have first, then newest; price: low to high, no price last; newest: newest first.",
                    schema = @Schema(allowableValues = {"priority", "price", "newest"}))
            @RequestParam(defaultValue = "priority") String sort) {
        return sharedWishlistService.getSharedWishlist(token, ItemSort.from(sort));
    }
}
