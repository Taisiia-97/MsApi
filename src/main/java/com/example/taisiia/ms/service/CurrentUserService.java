package com.example.taisiia.ms.service;

import com.example.taisiia.ms.domain.dao.User;
import com.example.taisiia.ms.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class CurrentUserService {
    private final UserRepository userRepository;

    public String login() {
        return SecurityContextHolder.getContext().getAuthentication().getName();
    }

    public User user() {
        var login = login();
        return userRepository.findByLogin(login)
                .orElseThrow(() -> new UsernameNotFoundException("User " + login + " not found."));
    }
}
