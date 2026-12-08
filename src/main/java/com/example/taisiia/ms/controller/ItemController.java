package com.example.taisiia.ms.controller;

import com.example.taisiia.ms.domain.dto.ErrorDto;
import com.example.taisiia.ms.domain.dto.FieldErrorDto;
import com.example.taisiia.ms.domain.dto.ItemDto;
import com.example.taisiia.ms.domain.dto.ItemSort;
import com.example.taisiia.ms.domain.dto.RegisterItemRequest;
import com.example.taisiia.ms.service.ItemService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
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
@RequestMapping(path = "/items")
@AllArgsConstructor
public class ItemController {
    private static final String UNAUTHORIZED = "You have not provided an authentication token, the one provided has expired, was revoked or is not authentic.";
    private static final String ITEM_EXAMPLE = """
            {
              "id": "3ee09787-29ea-4adf-8570-28f1999fb17f",
              "wishlistId": "9b2f6c1e-4d1a-4c55-9a51-2f3c8f7d6a10",
              "name": "Noise-cancelling headphones",
              "url": "https://example-electronics.pl/headphones-x",
              "price": 899.00,
              "priority": "MUST_HAVE",
              "description": "Black, over-ear.",
              "reserved": true,
              "reservedBy": "Anna",
              "createdAt": "2026-12-08T10:15:00Z"
            }
            """;
    private static final String VALIDATION_EXAMPLE = """
            [
              { "field": "url", "message": "must start with http:// or https://" },
              { "field": "price", "message": "must be greater than or equal to 0.00" }
            ]
            """;
    private static final String NOT_FOUND_EXAMPLE = """
            { "message": "Item 3ee09787-29ea-4adf-8570-28f1999fb17f not found." }
            """;
    private static final String WISHLIST_NOT_FOUND_EXAMPLE = """
            { "message": "Wishlist 9b2f6c1e-4d1a-4c55-9a51-2f3c8f7d6a10 not found." }
            """;

    private final ItemService itemService;

    @Operation(description = "Get the current user's items from one wishlist, or from all lists when wishlistId is missing, sorted by priority (default), price or newest.")
    @ApiResponses({
            @ApiResponse(description = "List of items", responseCode = "200", content = @Content(
                    mediaType = MediaType.APPLICATION_JSON_VALUE,
                    array = @ArraySchema(schema = @Schema(implementation = ItemDto.class)),
                    examples = @ExampleObject(name = "Items list", value = "[" + ITEM_EXAMPLE + "]"))),
            @ApiResponse(description = "Unknown sort value.", responseCode = "400", content = @Content(
                    mediaType = MediaType.APPLICATION_JSON_VALUE,
                    schema = @Schema(implementation = ErrorDto.class),
                    examples = @ExampleObject(name = "Unknown sort",
                            value = "{ \"message\": \"Unknown sort 'cheapest'. Use priority, price or newest.\" }"))),
            @ApiResponse(description = UNAUTHORIZED, responseCode = "401"),
            @ApiResponse(description = "No wishlist with this id belongs to the current user.", responseCode = "404", content = @Content(
                    mediaType = MediaType.APPLICATION_JSON_VALUE,
                    schema = @Schema(implementation = ErrorDto.class),
                    examples = @ExampleObject(name = "Wishlist not found", value = WISHLIST_NOT_FOUND_EXAMPLE)))
    })
    @GetMapping
    public List<ItemDto> getItemsByUser(
            @Parameter(description = "Only the wishes of this wishlist; missing means all of your wishes.")
            @RequestParam(required = false) UUID wishlistId,
            @Parameter(description = "priority: Must have first, then newest; price: low to high, no price last; newest: newest first.",
                    schema = @Schema(allowableValues = {"priority", "price", "newest"}))
            @RequestParam(defaultValue = "priority") String sort) {
        return itemService.getItems(wishlistId, ItemSort.from(sort));
    }

    @Operation(description = "Create a new item. Only the name is required; priority defaults to NICE_TO_HAVE and wishlistId to your first list.")
    @ApiResponses({
            @ApiResponse(description = "Item created successfully.", responseCode = "204"),
            @ApiResponse(description = "Validation errors.", responseCode = "400", content = @Content(
                    mediaType = MediaType.APPLICATION_JSON_VALUE,
                    array = @ArraySchema(schema = @Schema(implementation = FieldErrorDto.class)),
                    examples = @ExampleObject(name = "Validation errors", value = VALIDATION_EXAMPLE))),
            @ApiResponse(description = UNAUTHORIZED, responseCode = "401"),
            @ApiResponse(description = "No wishlist with this wishlistId belongs to the current user.", responseCode = "404", content = @Content(
                    mediaType = MediaType.APPLICATION_JSON_VALUE,
                    schema = @Schema(implementation = ErrorDto.class),
                    examples = @ExampleObject(name = "Wishlist not found", value = WISHLIST_NOT_FOUND_EXAMPLE)))
    })
    @PostMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void createItem(@Valid @RequestBody RegisterItemRequest registerItemRequest) {
        itemService.createItem(registerItemRequest);
    }

    @Operation(description = "Replace all fields of one of the current user's items. A different wishlistId moves the item to that list.")
    @ApiResponses({
            @ApiResponse(description = "The updated item.", responseCode = "200", content = @Content(
                    mediaType = MediaType.APPLICATION_JSON_VALUE,
                    schema = @Schema(implementation = ItemDto.class),
                    examples = @ExampleObject(name = "Updated item", value = ITEM_EXAMPLE))),
            @ApiResponse(description = "Validation errors.", responseCode = "400", content = @Content(
                    mediaType = MediaType.APPLICATION_JSON_VALUE,
                    array = @ArraySchema(schema = @Schema(implementation = FieldErrorDto.class)),
                    examples = @ExampleObject(name = "Validation errors", value = VALIDATION_EXAMPLE))),
            @ApiResponse(description = UNAUTHORIZED, responseCode = "401"),
            @ApiResponse(description = "No item with this id, or no wishlist with this wishlistId, belongs to the current user.", responseCode = "404", content = @Content(
                    mediaType = MediaType.APPLICATION_JSON_VALUE,
                    schema = @Schema(implementation = ErrorDto.class),
                    examples = {
                            @ExampleObject(name = "Item not found", value = NOT_FOUND_EXAMPLE),
                            @ExampleObject(name = "Wishlist not found", value = WISHLIST_NOT_FOUND_EXAMPLE)}))
    })
    @PutMapping("/{id}")
    public ItemDto updateItem(@PathVariable UUID id, @Valid @RequestBody RegisterItemRequest registerItemRequest) {
        return itemService.updateItem(id, registerItemRequest);
    }

    @Operation(description = "Delete one of the current user's items.")
    @ApiResponses({
            @ApiResponse(description = "Item deleted.", responseCode = "204"),
            @ApiResponse(description = UNAUTHORIZED, responseCode = "401"),
            @ApiResponse(description = "No item with this id belongs to the current user.", responseCode = "404", content = @Content(
                    mediaType = MediaType.APPLICATION_JSON_VALUE,
                    schema = @Schema(implementation = ErrorDto.class),
                    examples = @ExampleObject(name = "Not found", value = NOT_FOUND_EXAMPLE)))
    })
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteItem(@PathVariable UUID id) {
        itemService.deleteItem(id);
    }
}
