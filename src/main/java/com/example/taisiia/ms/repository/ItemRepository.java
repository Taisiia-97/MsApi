package com.example.taisiia.ms.repository;

import com.example.taisiia.ms.domain.dao.Item;
import com.example.taisiia.ms.domain.dao.Wishlist;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ItemRepository extends JpaRepository<Item, UUID> {

    List<Item> findByUserLogin(String login);

    List<Item> findByWishlist(Wishlist wishlist);

    Optional<Item> findByIdAndUserLogin(UUID id, String login);

    Optional<Item> findByIdAndWishlist(UUID id, Wishlist wishlist);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            update Item i set i.reservedBy = :name, i.reservedAt = :now, i.reservationCodeHash = :hash
            where i.id = :id and i.wishlist = :wishlist and i.reservedAt is null""")
    int reserve(@Param("id") UUID id, @Param("wishlist") Wishlist wishlist, @Param("name") String name,
                @Param("now") Instant now, @Param("hash") String hash);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            update Item i set i.reservedBy = null, i.reservedAt = null, i.reservationCodeHash = null
            where i.id = :id and i.wishlist = :wishlist and i.reservationCodeHash = :hash""")
    int cancelReservation(@Param("id") UUID id, @Param("wishlist") Wishlist wishlist, @Param("hash") String hash);
}
