package com.example.demohttps.start.spring.io;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;


@RestController
@RequestMapping("/api/users")
@CrossOrigin(origins = "http://localhost:3000")
public class UserController {

    @Autowired
    private UserRepository userRepository;

    // 1. Крок: Перевірка при вході
    @GetMapping("/check")
    public User checkUser(@RequestParam String email, @RequestParam String password) {
        return userRepository.findByEmail(email)
                .filter(u -> u.getPassword().equals(password)) // Перевірка пароля
                .orElseThrow(() -> new RuntimeException("Користувача не знайдено або пароль невірний"));
    }

    // 2. Крок: Реєстрація, якщо користувача не існує
    @PostMapping("/register")
    public User registerUser(@RequestBody User user) {
        if (userRepository.findByEmail(user.getEmail()).isPresent()) {
            throw new RuntimeException("Цей Email вже зайнятий!");
        }
        return userRepository.save(user);
    }
}