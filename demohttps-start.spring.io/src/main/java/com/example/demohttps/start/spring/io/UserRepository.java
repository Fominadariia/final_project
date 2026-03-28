package com.example.demohttps.start.spring.io;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository; // Цей імпорт обов'язковий для пошуку

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    /**
     * Знаходить користувача за його електронною поштою.
     * Spring Data JPA автоматично створить SQL-запит: 
     * SELECT * FROM users WHERE email = ?
     */
    Optional<User> findByEmail(String email);
    
}