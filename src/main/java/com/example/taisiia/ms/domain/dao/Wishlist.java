package com.example.taisiia.ms.domain.dao;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "wishlists")
@NoArgsConstructor
@AllArgsConstructor
@Data
@Builder
public class Wishlist {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    UUID id;
    @ManyToOne
    User user;
    String title;
    String occasion;
    @Column(name = "event_date")
    LocalDate eventDate;
    @Column(name = "share_token")
    String shareToken;
    @Column(name = "public_link")
    boolean publicLink;
    @Column(name = "surprise_mode")
    boolean surpriseMode;
    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    Instant createdAt;
}
