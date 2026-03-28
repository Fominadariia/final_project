package com.example.demohttps.start.spring.io;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/tasks")
@CrossOrigin(origins = "http://localhost:3000")
public class TaskController {

    @Autowired
    private TaskRepository taskRepository;

    @Autowired
    private UserRepository userRepository;

    // 1. Отримати всі завдання конкретного користувача
    @GetMapping
    public List<Task> getAllTasks(@RequestParam(required = false) Long userId) {
        if (userId != null) {
            return taskRepository.findByUserId(userId);
        }
        return taskRepository.findAll();
    }

    // 2. Створити нове завдання
    @PostMapping
    public Task createTask(@RequestBody Task task) {
        if (task.getUser() != null && task.getUser().getId() != null) {
            User existingUser = userRepository.findById(task.getUser().getId()).orElse(null);
            if (existingUser != null) {
                task.setUser(existingUser);
                return taskRepository.save(task);
            }
        }
        throw new RuntimeException("Користувача не знайдено, неможливо створити завдання");
    }

    // 3. Оновити завдання (ВИКРЕСЛЮВАННЯ ТА РЕДАГУВАННЯ)
    @PutMapping("/{id}")
    public Task updateTask(@PathVariable Long id, @RequestBody Task taskDetails) {
        return taskRepository.findById(id)
                .map(task -> {
                    task.setTitle(taskDetails.getTitle());
                    task.setTaskDate(taskDetails.getTaskDate());
                    task.setPriority(taskDetails.getPriority());
                    task.setCompleted(taskDetails.isCompleted()); // Це дозволяє викреслювати
                    return taskRepository.save(task);
                })
                .orElseThrow(() -> new RuntimeException("Завдання з ID " + id + " не знайдено"));
    }

    // 4. Видалити завдання
    @DeleteMapping("/{id}")
    public void deleteTask(@PathVariable Long id) {
        taskRepository.deleteById(id);
    }
}