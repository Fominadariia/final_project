package com.example.demohttps.start.spring.io;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserController {

    @Autowired
    private AuthenticationManager authenticationManager;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    // Реєстрація нового користувача з шифруванням пароля
    @PostMapping("/register")
    public ResponseEntity<?> registerUser(@RequestBody User user) {
        try {
            if (userRepository.findByEmail(user.getEmail()).isPresent()) {
                return ResponseEntity.badRequest().body("Користувач з таким email вже існує!");
            }

            String hashedPassword = passwordEncoder.encode(user.getPassword());
            user.setPassword(hashedPassword);

            User savedUser = userRepository.save(user);
            savedUser.setPassword(null); // Безпека: приховуємо пароль у відповіді
            
            return ResponseEntity.ok(savedUser);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Помилка реєстрації: " + e.getMessage());
        }
    }

    // Вхід користувача та примусове збереження контексту автентифікації в сесію
    @PostMapping("/check")
    public ResponseEntity<?> loginUser(@RequestBody Map<String, String> loginRequest, jakarta.servlet.http.HttpServletRequest request) {
        String email = loginRequest.get("email");
        String password = loginRequest.get("password");

        try {
            // Перевірка через AuthenticationManager
            Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(email, password)
            );

            // Записуємо автентифікацію в глобальний контекст безпеки
            org.springframework.security.core.context.SecurityContextHolder.getContext().setAuthentication(authentication);
            
            // Примусово зберігаємо контекст у сесії сервлета, щоб Spring Boot не втрачав його на наступних POST-запитах
            jakarta.servlet.http.HttpSession session = request.getSession(true);
            session.setAttribute("SPRING_SECURITY_CONTEXT", org.springframework.security.core.context.SecurityContextHolder.getContext());

            // Дістаємо дані користувача з бази
            User user = userRepository.findByEmail(email).get();
            user.setPassword(null); // Зануляємо пароль
            
            return ResponseEntity.ok(user);

        } catch (Exception e) {
            return ResponseEntity.status(401).body("Невірний email або пароль");
        }
    }
}