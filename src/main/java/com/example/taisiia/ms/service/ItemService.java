package com.example.taisiia.ms.service;

import com.example.taisiia.ms.domain.dao.Item;
import com.example.taisiia.ms.domain.dao.Priority;
import com.example.taisiia.ms.domain.dao.User;
import com.example.taisiia.ms.domain.dto.ItemDto;
import com.example.taisiia.ms.domain.dto.ItemSort;
import com.example.taisiia.ms.domain.dto.RegisterItemRequest;
import com.example.taisiia.ms.exception.ItemNotFoundException;
import com.example.taisiia.ms.repository.ItemRepository;
import com.example.taisiia.ms.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ItemService {
    private final ItemRepository itemRepository;
    private final UserRepository userRepository;

    public void createItem(RegisterItemRequest request) {
        var item = Item.builder()
                .user(currentUser())
                .build();
        applyRequest(item, request);
        itemRepository.save(item);
    }

    public List<ItemDto> getItemsByUser(ItemSort sort) {
        return itemRepository.findByUserLogin(currentLogin())
                .stream()
                .sorted(sort.comparator())
                .map(ItemDto::from)
                .toList();
    }

    @Transactional
    public ItemDto updateItem(UUID id, RegisterItemRequest request) {
        var item = findOwnItem(id);
        applyRequest(item, request);
        return ItemDto.from(itemRepository.save(item));
    }

    @Transactional
    public void deleteItem(UUID id) {
        itemRepository.delete(findOwnItem(id));
    }

    private Item findOwnItem(UUID id) {
        return itemRepository.findByIdAndUserLogin(id, currentLogin())
                .orElseThrow(() -> new ItemNotFoundException(id));
    }

    private static void applyRequest(Item item, RegisterItemRequest request) {
        item.setName(request.name());
        item.setDescription(request.description());
        item.setUrl(request.url());
        item.setPrice(request.price());
        item.setPriority(request.priority() != null ? request.priority() : Priority.NICE_TO_HAVE);
    }

    private User currentUser() {
        var login = currentLogin();
        return userRepository.findByLogin(login)
                .orElseThrow(() -> new UsernameNotFoundException("User " + login + " not found."));
    }

    private static String currentLogin() {
        return SecurityContextHolder.getContext().getAuthentication().getName();
    }
}
