package br.com.mypet.controller;

import br.com.mypet.model.Usuario;
import br.com.mypet.repository.UsuarioRepository;
import br.com.mypet.service.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthController(UsuarioRepository usuarioRepository, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public record LoginRequest(String email, String senha) {}

    public record RegisterRequest(String email, String senha, String nome) {}

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody RegisterRequest req) {
        if (req == null || req.email() == null || req.email().isBlank()
                || req.senha() == null || req.senha().length() < 6) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Informe um e-mail válido e uma senha com pelo menos 6 caracteres."));
        }

        String emailNorm = req.email().trim().toLowerCase();
        if (!emailNorm.contains("@")) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Informe um e-mail válido."));
        }

        if (usuarioRepository.findByEmailIgnoreCase(emailNorm).isPresent()) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", "Este e-mail já está cadastrado. Clique em \"Entrar\"."));
        }

        Usuario usuario = new Usuario();
        usuario.setEmail(emailNorm);
        usuario.setSenha(passwordEncoder.encode(req.senha()));
        usuario.setNome(req.nome() == null ? null : req.nome().trim());
        usuario.setProvedor("email");
        usuarioRepository.save(usuario);

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "email", usuario.getEmail(),
                "token", jwtService.gerarToken(usuario.getEmail()),
                "message", "Conta criada com sucesso!"
        ));
    }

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
        String senhaSalva = usuario.getSenha();
        boolean senhaOk;

        if (senhaSalva != null && senhaSalva.startsWith("$2")) {
            senhaOk = passwordEncoder.matches(req.senha(), senhaSalva);
        } else {
            // Legado: senhas antigas salvas em texto plano
            senhaOk = req.senha().equals(senhaSalva);
            if (senhaOk) {
                usuario.setSenha(passwordEncoder.encode(req.senha()));
                usuarioRepository.save(usuario);
            }
        }

        if (!senhaOk) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Senha incorreta. Tente novamente."));
        }

        return ResponseEntity.ok(Map.of(
                "email", usuario.getEmail(),
                "token", jwtService.gerarToken(usuario.getEmail()),
                "message", "Login realizado com sucesso!"
        ));
    }
}