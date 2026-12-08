package com.example.taisiia.ms.service;

import com.example.taisiia.ms.domain.dto.ItemSort;
import com.example.taisiia.ms.domain.dto.SharedItemDto;
import com.example.taisiia.ms.domain.dto.SharedWishlistDto;
import com.example.taisiia.ms.exception.WishlistNotFoundException;
import com.example.taisiia.ms.repository.ItemRepository;
import com.example.taisiia.ms.repository.WishlistRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class SharedWishlistService {
    private final WishlistRepository wishlistRepository;
    private final ItemRepository itemRepository;

    public SharedWishlistDto getSharedWishlist(String token, ItemSort sort) {
        var wishlist = wishlistRepository.findByShareTokenAndPublicLinkTrue(token)
                .orElseThrow(WishlistNotFoundException::shared);
        var items = itemRepository.findByWishlist(wishlist).stream()
                .sorted(sort.comparator())
                .map(SharedItemDto::from)
                .toList();
        return new SharedWishlistDto(wishlist.getTitle(), wishlist.getOccasion(), wishlist.getEventDate(), items);
    }
}
