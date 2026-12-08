package com.example.taisiia.ms.controller;

import com.example.taisiia.ms.domain.dto.ErrorDto;
import com.example.taisiia.ms.domain.dto.FieldErrorDto;
import com.example.taisiia.ms.domain.dto.WishlistDto;
import com.example.taisiia.ms.domain.dto.WishlistRequest;
import com.example.taisiia.ms.service.WishlistService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import jakarta.validation.Valid;
import lombok.AllArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping(path = "/wishlists")
@AllArgsConstructor
public class WishlistController {
    private static final String UNAUTHORIZED = "You have not provided an authentication token, the one provided has expired, was revoked or is not authentic.";
    private static final String NOT_FOUND = "No wishlist with this id belongs to the current user.";
    private static final String WISHLIST_EXAMPLE = """
            {
              "id": "9b2f6c1e-4d1a-4c55-9a51-2f3c8f7d6a10",
              "title": "My 30th birthday",
              "occasion": "Birthday",
              "eventDate": "2027-01-12",
              "shareToken": "k3x9q2m7a1zp",
              "publicLink": true,
              "surpriseMode": false,
              "wishCount": 5,
              "reservedCount": 2,
              "totalPrice": 1856.50,
              "createdAt": "2026-12-08T10:15:00Z"
            }
            """;
    private static final String VALIDATION_EXAMPLE = """
            [
              { "field": "title", "message": "must not be blank" }
            ]
            """;
    private static final String NOT_FOUND_EXAMPLE = """
            { "message": "Wishlist 9b2f6c1e-4d1a-4c55-9a51-2f3c8f7d6a10 not found." }
            """;

    private final WishlistService wishlistService;

    @Operation(description = "Get the current user's wishlists, oldest first. A user without lists gets an empty \"My wishlist\" created.")
    @ApiResponses({
            @ApiResponse(description = "List of wishlists", responseCode = "200", content = @Content(
                    mediaType = MediaType.APPLICATION_JSON_VALUE,
                    array = @ArraySchema(schema = @Schema(implementation = WishlistDto.class)),
                    examples = @ExampleObject(name = "Wishlists", value = "[" + WISHLIST_EXAMPLE + "]"))),
            @ApiResponse(description = UNAUTHORIZED, responseCode = "401")
    })
    @GetMapping
    public List<WishlistDto> getWishlists() {
        return wishlistService.getWishlists();
    }

    @Operation(description = "Create a wishlist with its own share link. publicLink defaults to true.")
    @ApiResponses({
            @ApiResponse(description = "The new wishlist.", responseCode = "201", content = @Content(
                    mediaType = MediaType.APPLICATION_JSON_VALUE,
                    schema = @Schema(implementation = WishlistDto.class),
                    examples = @ExampleObject(name = "New wishlist", value = WISHLIST_EXAMPLE))),
            @ApiResponse(description = "Validation errors.", responseCode = "400", content = @Content(
                    mediaType = MediaType.APPLICATION_JSON_VALUE,
                    array = @ArraySchema(schema = @Schema(implementation = FieldErrorDto.class)),
                    examples = @ExampleObject(name = "Validation errors", value = VALIDATION_EXAMPLE))),
            @ApiResponse(description = UNAUTHORIZED, responseCode = "401")
    })
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public WishlistDto createWishlist(@Valid @RequestBody WishlistRequest request) {
        return wishlistService.createWishlist(request);
    }

    @Operation(description = "Get one of the current user's wishlists with its wish count and total price.")
    @ApiResponses({
            @ApiResponse(description = "The wishlist.", responseCode = "200", content = @Content(
                    mediaType = MediaType.APPLICATION_JSON_VALUE,
                    schema = @Schema(implementation = WishlistDto.class),
                    examples = @ExampleObject(name = "Wishlist", value = WISHLIST_EXAMPLE))),
            @ApiResponse(description = UNAUTHORIZED, responseCode = "401"),
            @ApiResponse(description = NOT_FOUND, responseCode = "404", content = @Content(
                    mediaType = MediaType.APPLICATION_JSON_VALUE,
                    schema = @Schema(implementation = ErrorDto.class),
                    examples = @ExampleObject(name = "Not found", value = NOT_FOUND_EXAMPLE)))
    })
    @GetMapping("/{id}")
    public WishlistDto getWishlist(@PathVariable UUID id) {
        return wishlistService.getWishlist(id);
    }

    @Operation(description = "Change a wishlist's title, occasion, date and link access. A missing publicLink keeps the current value.")
    @ApiResponses({
            @ApiResponse(description = "The updated wishlist.", responseCode = "200", content = @Content(
                    mediaType = MediaType.APPLICATION_JSON_VALUE,
                    schema = @Schema(implementation = WishlistDto.class),
                    examples = @ExampleObject(name = "Updated wishlist", value = WISHLIST_EXAMPLE))),
            @ApiResponse(description = "Validation errors.", responseCode = "400", content = @Content(
                    mediaType = MediaType.APPLICATION_JSON_VALUE,
                    array = @ArraySchema(schema = @Schema(implementation = FieldErrorDto.class)),
                    examples = @ExampleObject(name = "Validation errors", value = VALIDATION_EXAMPLE))),
            @ApiResponse(description = UNAUTHORIZED, responseCode = "401"),
            @ApiResponse(description = NOT_FOUND, responseCode = "404", content = @Content(
                    mediaType = MediaType.APPLICATION_JSON_VALUE,
                    schema = @Schema(implementation = ErrorDto.class),
                    examples = @ExampleObject(name = "Not found", value = NOT_FOUND_EXAMPLE)))
    })
    @PutMapping("/{id}")
    public WishlistDto updateWishlist(@PathVariable UUID id, @Valid @RequestBody WishlistRequest request) {
        return wishlistService.updateWishlist(id, request);
    }

    @Operation(description = "Delete one of the current user's wishlists together with its wishes.")
    @ApiResponses({
            @ApiResponse(description = "Wishlist deleted.", responseCode = "204"),
            @ApiResponse(description = UNAUTHORIZED, responseCode = "401"),
            @ApiResponse(description = NOT_FOUND, responseCode = "404", content = @Content(
                    mediaType = MediaType.APPLICATION_JSON_VALUE,
                    schema = @Schema(implementation = ErrorDto.class),
                    examples = @ExampleObject(name = "Not found", value = NOT_FOUND_EXAMPLE)))
    })
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteWishlist(@PathVariable UUID id) {
        wishlistService.deleteWishlist(id);
    }

    @Operation(description = "Make a new share link for a wishlist. The old link stops working.")
    @ApiResponses({
            @ApiResponse(description = "The wishlist with its new shareToken.", responseCode = "200", content = @Content(
                    mediaType = MediaType.APPLICATION_JSON_VALUE,
                    schema = @Schema(implementation = WishlistDto.class),
                    examples = @ExampleObject(name = "Wishlist with a new token", value = WISHLIST_EXAMPLE))),
            @ApiResponse(description = UNAUTHORIZED, responseCode = "401"),
            @ApiResponse(description = NOT_FOUND, responseCode = "404", content = @Content(
                    mediaType = MediaType.APPLICATION_JSON_VALUE,
                    schema = @Schema(implementation = ErrorDto.class),
                    examples = @ExampleObject(name = "Not found", value = NOT_FOUND_EXAMPLE)))
    })
    @PostMapping("/{id}/share-token")
    public WishlistDto regenerateShareToken(@PathVariable UUID id) {
        return wishlistService.regenerateShareToken(id);
    }
}
