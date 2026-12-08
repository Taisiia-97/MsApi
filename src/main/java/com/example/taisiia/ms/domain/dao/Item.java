package com.example.taisiia.ms.domain.dao;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "items")
@NoArgsConstructor
@AllArgsConstructor
@Data
@Builder
public class Item {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    UUID id;
    @ManyToOne
    User user;
    @ManyToOne
    Wishlist wishlist;
    String name;
    @Column(columnDefinition = "BLOB")
    String description;
    String url;
    BigDecimal price;
    @Enumerated(EnumType.STRING)
    Priority priority;
    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    Instant createdAt;
    @Column(name = "reserved_by")
    String reservedBy;
    @Column(name = "reserved_at")
    Instant reservedAt;
    @Column(name = "reservation_code_hash")
    String reservationCodeHash;
}
