package br.com.mypet.controller;

import br.com.mypet.model.Usuario;
import br.com.mypet.service.UsuarioService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api")
public class UsuarioGoogleController {

    private final UsuarioService usuarioService;

    public UsuarioGoogleController(UsuarioService usuarioService) {
        this.usuarioService = usuarioService;
    }

    public record GoogleLoginRequest(String email, String nome) {}

    public record UsuarioGoogleDTO(
        Long id,
        String email,
        String nome,
        String provedor,
        LocalDateTime ultimoAcesso,
        int totalPets
    ) {}

    @PostMapping("/auth/google")
    public ResponseEntity<UsuarioGoogleDTO> registrarLoginGoogle(@RequestBody GoogleLoginRequest req) {
        Usuario salvo = usuarioService.registrarAcessoGoogle(req.email(), req.nome());
        return ResponseEntity.ok(toDTO(salvo));
    }

    @GetMapping("/usuarios/google")
    public ResponseEntity<List<UsuarioGoogleDTO>> listarUsuariosGoogle() {
        List<UsuarioGoogleDTO> usuarios = usuarioService.listarAcessosGoogle()
            .stream()
            .map(this::toDTO)
            .toList();
        return ResponseEntity.ok(usuarios);
    }

    private UsuarioGoogleDTO toDTO(Usuario u) {
        return new UsuarioGoogleDTO(
            u.getId(),
            u.getEmail(),
            u.getNome(),
            u.getProvedor(),
            u.getUltimoAcesso(),
            u.getPets() == null ? 0 : u.getPets().size()
        );
    }
}