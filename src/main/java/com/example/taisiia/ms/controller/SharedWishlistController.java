package com.example.taisiia.ms.controller;

import com.example.taisiia.ms.domain.dto.ErrorDto;
import com.example.taisiia.ms.domain.dto.FieldErrorDto;
import com.example.taisiia.ms.domain.dto.ItemSort;
import com.example.taisiia.ms.domain.dto.ReservationDto;
import com.example.taisiia.ms.domain.dto.ReservationRequest;
import com.example.taisiia.ms.domain.dto.SharedWishlistDto;
import com.example.taisiia.ms.service.ReservationService;
import com.example.taisiia.ms.service.SharedWishlistService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import jakarta.validation.Valid;
import lombok.AllArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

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
                  "description": "Black, over-ear.",
              "reserved": false
                }
              ]
            }
            """;

    private static final String LINK_OR_ITEM_NOT_FOUND = "Unknown link, link access switched off, or the wish is not in this list.";

    private final SharedWishlistService sharedWishlistService;
    private final ReservationService reservationService;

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

    @Operation(description = "Public: reserve a wish so other friends don't buy the same gift. "
            + "The owner sees the name, other friends only see that it is reserved. "
            + "The response holds a cancel code, returned only once; it is needed to cancel.")
    @SecurityRequirements
    @ApiResponses({
            @ApiResponse(description = "Reserved.", responseCode = "201", content = @Content(
                    mediaType = MediaType.APPLICATION_JSON_VALUE,
                    schema = @Schema(implementation = ReservationDto.class),
                    examples = @ExampleObject(name = "Reservation",
                            value = "{ \"cancelCode\": \"pQ7tR2vX9kLm4NcB8sWz3HyD\" }"))),
            @ApiResponse(description = "Validation errors: the name is missing or longer than 100 characters.", responseCode = "400", content = @Content(
                    mediaType = MediaType.APPLICATION_JSON_VALUE,
                    array = @ArraySchema(schema = @Schema(implementation = FieldErrorDto.class)),
                    examples = @ExampleObject(name = "Validation errors",
                            value = "[ { \"field\": \"name\", \"message\": \"must not be blank\" } ]"))),
            @ApiResponse(description = LINK_OR_ITEM_NOT_FOUND, responseCode = "404", content = @Content(
                    mediaType = MediaType.APPLICATION_JSON_VALUE,
                    schema = @Schema(implementation = ErrorDto.class),
                    examples = @ExampleObject(name = "Not available", value = "{ \"message\": \"This wishlist is not available.\" }"))),
            @ApiResponse(description = "Someone has already reserved this wish.", responseCode = "409", content = @Content(
                    mediaType = MediaType.APPLICATION_JSON_VALUE,
                    schema = @Schema(implementation = ErrorDto.class),
                    examples = @ExampleObject(name = "Already reserved",
                            value = "{ \"message\": \"Someone has already reserved this wish.\" }")))
    })
    @PostMapping("/{token}/items/{itemId}/reservation")
    @ResponseStatus(HttpStatus.CREATED)
    public ReservationDto reserve(@PathVariable String token, @PathVariable UUID itemId,
                                  @Valid @RequestBody ReservationRequest request) {
        return reservationService.reserve(token, itemId, request);
    }

    @Operation(description = "Public: cancel your own reservation with the cancel code you got when reserving.")
    @SecurityRequirements
    @ApiResponses({
            @ApiResponse(description = "Reservation cancelled; the wish is free again.", responseCode = "204"),
            @ApiResponse(description = "The cancel code is missing or does not match.", responseCode = "403", content = @Content(
                    mediaType = MediaType.APPLICATION_JSON_VALUE,
                    schema = @Schema(implementation = ErrorDto.class),
                    examples = @ExampleObject(name = "Wrong code",
                            value = "{ \"message\": \"The cancel code does not match this reservation.\" }"))),
            @ApiResponse(description = LINK_OR_ITEM_NOT_FOUND + " Also when the wish is not reserved.", responseCode = "404", content = @Content(
                    mediaType = MediaType.APPLICATION_JSON_VALUE,
                    schema = @Schema(implementation = ErrorDto.class),
                    examples = @ExampleObject(name = "Not reserved", value = "{ \"message\": \"This wish is not reserved.\" }")))
    })
    @DeleteMapping("/{token}/items/{itemId}/reservation")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancelReservation(@PathVariable String token, @PathVariable UUID itemId,
                                  @Parameter(description = "The cancel code returned when reserving.")
                                  @RequestHeader(name = "X-Cancel-Code", required = false) String cancelCode) {
        reservationService.cancel(token, itemId, cancelCode);
    }
}
