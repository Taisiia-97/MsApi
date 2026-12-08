package com.example.taisiia.ms.service;

import com.example.taisiia.ms.domain.dao.Wishlist;
import com.example.taisiia.ms.domain.dto.WishlistDto;
import com.example.taisiia.ms.domain.dto.WishlistRequest;
import com.example.taisiia.ms.exception.WishlistNotFoundException;
import com.example.taisiia.ms.repository.ItemRepository;
import com.example.taisiia.ms.repository.WishlistRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class WishlistService {
    static final String DEFAULT_TITLE = "My wishlist";
    private static final String TOKEN_ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";
    private static final int TOKEN_LENGTH = 12;
    private static final SecureRandom RANDOM = new SecureRandom();

    private final WishlistRepository wishlistRepository;
    private final ItemRepository itemRepository;
    private final CurrentUserService currentUserService;

    @Transactional
    public List<WishlistDto> getWishlists() {
        var wishlists = wishlistRepository.findByUserLoginOrderByCreatedAt(currentUserService.login());
        if (wishlists.isEmpty()) {
            wishlists = List.of(createDefault());
        }
        return wishlists.stream().map(this::toDto).toList();
    }

    public WishlistDto getWishlist(UUID id) {
        return toDto(findOwn(id));
    }

    @Transactional
    public WishlistDto createWishlist(WishlistRequest request) {
        var wishlist = Wishlist.builder()
                .user(currentUserService.user())
                .shareToken(newToken())
                .publicLink(request.publicLink() == null || request.publicLink())
                .surpriseMode(Boolean.TRUE.equals(request.surpriseMode()))
                .build();
        applyRequest(wishlist, request);
        return toDto(wishlistRepository.save(wishlist));
    }

    @Transactional
    public WishlistDto updateWishlist(UUID id, WishlistRequest request) {
        var wishlist = findOwn(id);
        applyRequest(wishlist, request);
        if (request.publicLink() != null) {
            wishlist.setPublicLink(request.publicLink());
        }
        if (request.surpriseMode() != null) {
            wishlist.setSurpriseMode(request.surpriseMode());
        }
        return toDto(wishlistRepository.save(wishlist));
    }

    @Transactional
    public void deleteWishlist(UUID id) {
        var wishlist = findOwn(id);
        itemRepository.deleteAll(itemRepository.findByWishlist(wishlist));
        wishlistRepository.delete(wishlist);
    }

    @Transactional
    public WishlistDto regenerateShareToken(UUID id) {
        var wishlist = findOwn(id);
        wishlist.setShareToken(newToken());
        return toDto(wishlistRepository.save(wishlist));
    }

    public Wishlist findOwn(UUID id) {
        return wishlistRepository.findByIdAndUserLogin(id, currentUserService.login())
                .orElseThrow(() -> WishlistNotFoundException.byId(id));
    }

    @Transactional
    public Wishlist ownOrFirst(UUID id) {
        if (id != null) {
            return findOwn(id);
        }
        return wishlistRepository.findByUserLoginOrderByCreatedAt(currentUserService.login()).stream()
                .findFirst()
                .orElseGet(this::createDefault);
    }

    static String newToken() {
        var token = new StringBuilder(TOKEN_LENGTH);
        for (int i = 0; i < TOKEN_LENGTH; i++) {
            token.append(TOKEN_ALPHABET.charAt(RANDOM.nextInt(TOKEN_ALPHABET.length())));
        }
        return token.toString();
    }

    private Wishlist createDefault() {
        return wishlistRepository.save(Wishlist.builder()
                .user(currentUserService.user())
                .title(DEFAULT_TITLE)
                .shareToken(newToken())
                .publicLink(true)
                .build());
    }

    private WishlistDto toDto(Wishlist wishlist) {
        return WishlistDto.from(wishlist, itemRepository.findByWishlist(wishlist));
    }

    private static void applyRequest(Wishlist wishlist, WishlistRequest request) {
        wishlist.setTitle(request.title());
        wishlist.setOccasion(request.occasion());
        wishlist.setEventDate(request.eventDate());
    }
}
