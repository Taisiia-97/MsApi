package com.example.taisiia.ms.service;

import com.example.taisiia.ms.domain.dao.Wishlist;
import com.example.taisiia.ms.domain.dto.ReservationDto;
import com.example.taisiia.ms.domain.dto.ReservationRequest;
import com.example.taisiia.ms.exception.AlreadyReservedException;
import com.example.taisiia.ms.exception.ItemNotFoundException;
import com.example.taisiia.ms.exception.NotReservedException;
import com.example.taisiia.ms.exception.WishlistNotFoundException;
import com.example.taisiia.ms.exception.WrongCancelCodeException;
import com.example.taisiia.ms.repository.ItemRepository;
import com.example.taisiia.ms.repository.WishlistRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.HexFormat;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ReservationService {
    private static final String CODE_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    private static final int CODE_LENGTH = 24;
    private static final SecureRandom RANDOM = new SecureRandom();

    private final WishlistRepository wishlistRepository;
    private final ItemRepository itemRepository;

    @Transactional
    public ReservationDto reserve(String token, UUID itemId, ReservationRequest request) {
        var wishlist = findShared(token);
        var code = newCode();
        var changed = itemRepository.reserve(itemId, wishlist, request.name().strip(), Instant.now(), hash(code));
        if (changed == 0) {
            itemRepository.findByIdAndWishlist(itemId, wishlist)
                    .orElseThrow(() -> new ItemNotFoundException(itemId));
            throw new AlreadyReservedException();
        }
        return new ReservationDto(code);
    }

    @Transactional
    public void cancel(String token, UUID itemId, String cancelCode) {
        var wishlist = findShared(token);
        var changed = cancelCode == null || cancelCode.isBlank()
                ? 0
                : itemRepository.cancelReservation(itemId, wishlist, hash(cancelCode));
        if (changed == 0) {
            var item = itemRepository.findByIdAndWishlist(itemId, wishlist)
                    .orElseThrow(() -> new ItemNotFoundException(itemId));
            if (item.getReservedAt() == null) {
                throw new NotReservedException();
            }
            throw new WrongCancelCodeException();
        }
    }

    static String hash(String code) {
        try {
            var digest = MessageDigest.getInstance("SHA-256").digest(code.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private Wishlist findShared(String token) {
        return wishlistRepository.findByShareTokenAndPublicLinkTrue(token)
                .orElseThrow(WishlistNotFoundException::shared);
    }

    private static String newCode() {
        var code = new StringBuilder(CODE_LENGTH);
        for (int i = 0; i < CODE_LENGTH; i++) {
            code.append(CODE_ALPHABET.charAt(RANDOM.nextInt(CODE_ALPHABET.length())));
        }
        return code.toString();
    }
}
