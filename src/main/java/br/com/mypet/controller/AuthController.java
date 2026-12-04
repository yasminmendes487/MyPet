package br.com.mypet.controller;

import br.com.mypet.model.Usuario;
import br.com.mypet.repository.UsuarioRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UsuarioRepository usuarioRepository;

    public AuthController(UsuarioRepository usuarioRepository) {
        this.usuarioRepository = usuarioRepository;
    }

    public record LoginRequest(String email, String senha) {}

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest req) {
        if (req == null || req.email() == null || req.email().isBlank()
                || req.senha() == null || req.senha().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Informe e-mail e senha."));
        }

        String emailNorm = req.email().trim().toLowerCase();
        Optional<Usuario> optUser = usuarioRepository.findByEmailIgnoreCase(emailNorm);

        if (optUser.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Conta não encontrada. Clique na aba \"Criar conta\" para se cadastrar."));
        }

        Usuario usuario = optUser.get();
        if (!usuario.getSenha().equals(req.senha())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Senha incorreta. Tente novamente."));
        }

        return ResponseEntity.ok(Map.of(
                "email", usuario.getEmail(),
                "message", "Login realizado com sucesso!"
        ));
    }
}