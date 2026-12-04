package br.com.mypet.controller;

import br.com.mypet.model.Pet;
import br.com.mypet.model.Usuario;
import br.com.mypet.repository.PetRepository;
import br.com.mypet.repository.UsuarioRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/pets")
public class PetController {

    private final PetRepository petRepository;
    private final UsuarioRepository usuarioRepository;

    public PetController(PetRepository petRepository, UsuarioRepository usuarioRepository) {
        this.petRepository = petRepository;
        this.usuarioRepository = usuarioRepository;
    }

    @GetMapping
    public List<Pet> listarTodos(
            @RequestHeader(value = "X-User-Email", required = false) String userEmail) {
        if (userEmail == null || userEmail.isBlank()) {
            return petRepository.findAll();
        }
        return usuarioRepository.findByEmailIgnoreCase(userEmail.trim())
                .map(usuario -> usuario.getPets())
                .orElseGet(List::of);
    }

    @PostMapping
    public Pet salvarOuAtualizar(
            @RequestHeader(value = "X-User-Email", required = false) String userEmail,
            @RequestBody Pet pet) {
        if (userEmail == null || userEmail.isBlank()) {
            return petRepository.save(pet);
        }

        String emailNormalizado = userEmail.trim().toLowerCase();
        Usuario usuario = usuarioRepository.findByEmailIgnoreCase(emailNormalizado)
                .orElseGet(() -> {
                    Usuario novo = new Usuario();
                    novo.setEmail(emailNormalizado);
                    novo.setSenha("oauth");
                    return usuarioRepository.save(novo);
                });

        Pet salvo = petRepository.save(pet);
        boolean jaVinculado = usuario.getPets().stream()
                .anyMatch(p -> p.getId() != null && p.getId().equals(salvo.getId()));
        if (!jaVinculado) {
            usuario.getPets().add(salvo);
            usuarioRepository.save(usuario);
        }
        return salvo;
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(
            @RequestHeader(value = "X-User-Email", required = false) String userEmail,
            @PathVariable Long id) {
        if (!petRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }

        if (userEmail != null && !userEmail.isBlank()) {
            Optional<Usuario> optUsuario = usuarioRepository.findByEmailIgnoreCase(userEmail.trim());
            if (optUsuario.isPresent()) {
                Usuario usuario = optUsuario.get();
                usuario.getPets().removeIf(p -> p.getId() != null && p.getId().equals(id));
                usuarioRepository.save(usuario);
            }
        }

        if (petRepository.existsById(id)) {
            petRepository.deleteById(id);
        }
        return ResponseEntity.noContent().build();
    }
}