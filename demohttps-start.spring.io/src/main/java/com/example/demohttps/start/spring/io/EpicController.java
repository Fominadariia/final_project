package com.example.demohttps.start.spring.io;

import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/epics")
@CrossOrigin(origins = "http://localhost:3000", allowCredentials = "true")
public class EpicController {

    @Autowired
    private EpicRepository epicRepository;

    @Autowired
    private UserRepository userRepository;

    // 1. Отримати всі Епіки користувача разом із їхніми підзадачами
    @GetMapping
    public List<Epic> getAllEpics(@RequestParam Long userId) {
        return epicRepository.findByUserId(userId);
    }

    // 2. Створити новий Епік
    @PostMapping
    public ResponseEntity<?> createEpic(@RequestBody Epic epic) {
        if (epic.getUser() != null && epic.getUser().getId() != null) {
            User existingUser = userRepository.findById(epic.getUser().getId()).orElse(null);
            if (existingUser != null) {
                epic.setUser(existingUser);
                Epic savedEpic = epicRepository.save(epic);
                return ResponseEntity.ok(savedEpic);
            }
        }
        return ResponseEntity.badRequest().body("Користувача не знайдено");
    }

    // 3. Видалити Епік (і всі його підзадачі автоматично за рахунок cascade)
    @DeleteMapping("/{id}")
    public void deleteEpic(@PathVariable Long id) {
        epicRepository.deleteById(id);
    }
}