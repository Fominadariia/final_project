package com.example.demohttps.start.spring.io;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface TaskRepository extends JpaRepository<Task, Long> {
    
    // Пошук усіх задач користувача
    List<Task> findByUserId(Long userId);
    
    // Пошук задач у проміжку дат за допомогою явного JPQL-запиту
    @Query("SELECT t FROM Task t WHERE t.user.id = :userId AND t.taskDate BETWEEN :startDate AND :endDate")
    List<Task> findByUserIdAndTaskDateBetween(
        @Param("userId") Long userId, 
        @Param("startDate") String startDate, 
        @Param("endDate") String endDate
    );
}