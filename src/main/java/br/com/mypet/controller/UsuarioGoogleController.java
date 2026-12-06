package br.com.mypet.controller;

import br.com.mypet.model.Usuario;
import br.com.mypet.service.JwtService;
import br.com.mypet.service.UsuarioService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;

import java.util.Map;

@RestController
@RequestMapping("/api")
public class UsuarioGoogleController {

    private final UsuarioService usuarioService;
    private final JwtService jwtService;
    private final RestClient restClient = RestClient.create();

    @Value("${mypet.google.client-id:}")
    private String googleClientId;

    public UsuarioGoogleController(UsuarioService usuarioService, JwtService jwtService) {
        this.usuarioService = usuarioService;
        this.jwtService = jwtService;
    }

    public record GoogleLoginRequest(String email, String nome, String accessToken) {}

    @PostMapping("/auth/google")
    public ResponseEntity<?> registrarLoginGoogle(@RequestBody GoogleLoginRequest req) {
        if (req.accessToken() == null || req.accessToken().isBlank()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Token do Google é obrigatório."));
        }

        Map<String, Object> info;
        try {
            info = restClient.get()
                    .uri("https://oauth2.googleapis.com/tokeninfo?access_token={token}", req.accessToken())
                    .retrieve()
                    .body(Map.class);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Token do Google inválido ou expirado."));
        }

        if (info == null
                || !"true".equalsIgnoreCase(String.valueOf(info.get("email_verified")))) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "E-mail do Google não verificado."));
        }

        String aud = String.valueOf(info.get("aud"));
        if (googleClientId == null || googleClientId.isBlank() || !googleClientId.equals(aud)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Token do Google não pertence a este aplicativo."));
        }

        String email = (String) info.get("email");
        String nome = req.nome();
        if ((nome == null || nome.isBlank()) && info.get("name") != null) {
            nome = (String) info.get("name");
        }

        try {
            Usuario salvo = usuarioService.registrarAcessoGoogle(email, nome);
            return ResponseEntity.ok(Map.of(
                "email", salvo.getEmail(),
                "nome", salvo.getNome() == null ? "" : salvo.getNome(),
                "token", jwtService.gerarToken(salvo.getEmail())
            ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }
}