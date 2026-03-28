package com.example.demohttps.start.spring.io;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface TaskRepository extends JpaRepository<Task, Long> {
    // Має бути findByUserId, а не findByUser_Id або щось інше
    List<Task> findByUserId(Long userId);
}