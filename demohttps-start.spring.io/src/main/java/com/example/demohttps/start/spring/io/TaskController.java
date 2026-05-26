package com.example.demohttps.start.spring.io;

import java.util.List;
import java.util.Map;
import java.util.HashMap;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/tasks")
@CrossOrigin(origins = "http://localhost:3000", allowCredentials = "true")
public class TaskController {

    @Autowired
    private TaskRepository taskRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private EpicRepository epicRepository;

    // 1. Отримати всі завдання користувача
    @GetMapping
    public List<Task> getAllTasks(@RequestParam(required = false) Long userId) {
        if (userId != null) {
            return taskRepository.findByUserId(userId);
        }
        return taskRepository.findAll();
    }

    // 2. Аналітика задач за період
    @GetMapping("/report")
    public ResponseEntity<?> getTaskReport(
            @RequestParam Long userId, 
            @RequestParam String startDate, 
            @RequestParam String endDate) {
        
        List<Task> tasks = taskRepository.findByUserIdAndTaskDateBetween(userId, startDate, endDate);

        long totalTasks = tasks.size();
        long completedTasks = tasks.stream().filter(Task::isCompleted).count();
        long pendingTasks = totalTasks - completedTasks;
        long completionRate = totalTasks > 0 ? Math.round((double) completedTasks / totalTasks * 100) : 0;

        Map<String, Object> reportData = new HashMap<>();
        reportData.put("total", totalTasks);
        reportData.put("completed", completedTasks);
        reportData.put("pending", pendingTasks);
        reportData.put("rate", completionRate);

        return ResponseEntity.ok(reportData);
    }

    // 3. Створити завдання (TASK або SUBTASK)
    @PostMapping
    public ResponseEntity<?> createTask(@RequestBody Map<String, Object> payload) {
        try {
            Task task = new Task();
            task.setTitle((String) payload.get("title"));
            task.setTaskDate((String) payload.get("taskDate"));
            task.setPriority((String) payload.get("priority"));
            task.setCompleted(false);
            
            if (payload.get("taskType") != null) {
                task.setTaskType((String) payload.get("taskType"));
            }

            // Прив'язка користувача
            @SuppressWarnings("unchecked")
            Map<?, ?> userMap = (Map<?, ?>) payload.get("user");
            if (userMap == null || userMap.get("id") == null) {
                return ResponseEntity.badRequest().body("Помилка: не вказано ID користувача");
            }
            Long userId = Long.valueOf(userMap.get("id").toString());
            User user = userRepository.findById(userId).orElse(null);
            if (user == null) return ResponseEntity.badRequest().body("Користувача не знайдено");
            task.setUser(user);

            // Прив'язка до Епіка (якщо це підзадача)
            if (payload.get("epicId") != null && !payload.get("epicId").toString().isEmpty()) {
                Long epicId = Long.valueOf(payload.get("epicId").toString());
                Epic epic = epicRepository.findById(epicId).orElse(null);
                if (epic != null) {
                    task.setEpic(epic);
                }
            }

            Task savedTask = taskRepository.save(task);
            return ResponseEntity.ok(savedTask);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Помилка створення задачі: " + e.getMessage());
        }
    }

    // 4. Оновлення полів (Викреслювання/Редагування тексту) — БЕЗ зачіпання зв'язків Hibernate
    @PutMapping("/{id}")
    public ResponseEntity<?> updateTask(@PathVariable Long id, @RequestBody Map<String, Object> payload) {
        return taskRepository.findById(id)
                .map(task -> {
                    if (payload.containsKey("title")) {
                        task.setTitle((String) payload.get("title"));
                    }
                    if (payload.containsKey("taskDate")) {
                        task.setTaskDate((String) payload.get("taskDate"));
                    }
                    if (payload.containsKey("priority")) {
                        task.setPriority((String) payload.get("priority"));
                    }
                    if (payload.containsKey("completed")) {
                        task.setCompleted((Boolean) payload.get("completed"));
                    }

                    Task updated = taskRepository.save(task);
                    return ResponseEntity.ok(updated);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    // 5. Видалити завдання
    @DeleteMapping("/{id}")
    public void deleteTask(@PathVariable Long id) {
        taskRepository.deleteById(id);
    }
}