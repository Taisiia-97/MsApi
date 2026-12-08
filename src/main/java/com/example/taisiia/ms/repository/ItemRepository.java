package com.example.taisiia.ms.repository;

import com.example.taisiia.ms.domain.dao.Item;
import com.example.taisiia.ms.domain.dao.Wishlist;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ItemRepository extends JpaRepository<Item, UUID> {

    List<Item> findByUserLogin(String login);

    List<Item> findByWishlist(Wishlist wishlist);

    Optional<Item> findByIdAndUserLogin(UUID id, String login);
}
