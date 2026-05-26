package com.example.demohttps.start.spring.io;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface EpicRepository extends JpaRepository<Epic, Long> {
    // Знайти всі епіки конкретного користувача
    List<Epic> findByUserId(Long userId);
}