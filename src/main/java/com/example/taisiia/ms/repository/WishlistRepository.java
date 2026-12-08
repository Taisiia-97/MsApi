package com.example.taisiia.ms.repository;

import com.example.taisiia.ms.domain.dao.Wishlist;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface WishlistRepository extends JpaRepository<Wishlist, UUID> {

    List<Wishlist> findByUserLoginOrderByCreatedAt(String login);

    Optional<Wishlist> findByIdAndUserLogin(UUID id, String login);

    Optional<Wishlist> findByShareTokenAndPublicLinkTrue(String shareToken);
}
