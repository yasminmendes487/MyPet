package br.com.mypet.controller;

import br.com.mypet.model.Pet;
import br.com.mypet.model.Usuario;
import br.com.mypet.repository.PetRepository;
import br.com.mypet.repository.UsuarioRepository;
import br.com.mypet.service.JwtService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Optional;

@RestController
@RequestMapping("/api/pets")
public class PetController {

    private final PetRepository petRepository;
    private final UsuarioRepository usuarioRepository;
    private final JwtService jwtService;

    public PetController(PetRepository petRepository, UsuarioRepository usuarioRepository, JwtService jwtService) {
        this.petRepository = petRepository;
        this.usuarioRepository = usuarioRepository;
        this.jwtService = jwtService;
    }

    @GetMapping
    public ResponseEntity<?> listarTodos(
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        Optional<Usuario> usuario = usuarioDoToken(authHeader);
        if (usuario.isEmpty()) {
            return ResponseEntity.status(401).build();
        }
        return ResponseEntity.ok(usuario.get().getPets());
    }

    @PostMapping
    public ResponseEntity<?> salvarOuAtualizar(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody Pet pet) {
        Optional<Usuario> optUsuario = usuarioDoToken(authHeader);
        if (optUsuario.isEmpty()) {
            return ResponseEntity.status(401).build();
        }
        Usuario usuario = optUsuario.get();

        // Impede que um pet de outro usuário seja sobrescrito/vinculado a esta conta
        if (pet.getId() != null) {
            boolean pertence = usuario.getPets().stream()
                    .anyMatch(p -> p.getId() != null && p.getId().equals(pet.getId()));
            if (!pertence) {
                return ResponseEntity.status(403).build();
            }
        }

        Pet salvo = petRepository.save(pet);
        boolean jaVinculado = usuario.getPets().stream()
                .anyMatch(p -> p.getId() != null && p.getId().equals(salvo.getId()));
        if (!jaVinculado) {
            usuario.getPets().add(salvo);
            usuarioRepository.save(usuario);
        }
        return ResponseEntity.ok(salvo);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long id) {
        Optional<Usuario> optUsuario = usuarioDoToken(authHeader);
        if (optUsuario.isEmpty()) {
            return ResponseEntity.status(401).build();
        }

        Usuario usuario = optUsuario.get();
        boolean pertence = usuario.getPets().stream()
                .anyMatch(p -> p.getId() != null && p.getId().equals(id));
        if (!pertence) {
            return ResponseEntity.notFound().build();
        }

        usuario.getPets().removeIf(p -> p.getId() != null && p.getId().equals(id));
        usuarioRepository.save(usuario);
        petRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    private Optional<Usuario> usuarioDoToken(String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return Optional.empty();
        }
        String token = authHeader.substring(7).trim();
        if (!jwtService.tokenValido(token)) {
            return Optional.empty();
        }
        String email = jwtService.extrairEmail(token);
        return usuarioRepository.findByEmailIgnoreCase(email);
    }
}