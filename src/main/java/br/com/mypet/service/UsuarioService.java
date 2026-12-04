package br.com.mypet.service;

import br.com.mypet.model.Usuario;
import br.com.mypet.repository.UsuarioRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

@Service
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;

    public UsuarioService(UsuarioRepository usuarioRepository) {
        this.usuarioRepository = usuarioRepository;
    }

    public Usuario registrarAcessoGoogle(String email, String nome) {
        String normalizado = email == null ? "" : email.trim().toLowerCase();
        if (normalizado.isEmpty()) {
            throw new IllegalArgumentException("E-mail do Google é obrigatório");
        }

        Usuario usuario = usuarioRepository.findByEmailIgnoreCase(normalizado)
            .orElseGet(() -> {
                Usuario novo = new Usuario();
                novo.setEmail(normalizado);
                novo.setSenha("GOOGLE_" + UUID.randomUUID());
                novo.setPets(new ArrayList<>());
                return novo;
            });

        if (usuario.getSenha() == null || usuario.getSenha().isBlank()) {
            usuario.setSenha("GOOGLE_" + UUID.randomUUID());
        }
        if (nome != null && !nome.isBlank()) {
            usuario.setNome(nome.trim());
        }
        usuario.setProvedor("google");
        usuario.setUltimoAcesso(LocalDateTime.now());

        return usuarioRepository.save(usuario);
    }

    public List<Usuario> listarAcessosGoogle() {
        return usuarioRepository.findAll().stream()
            .filter(u -> "google".equalsIgnoreCase(u.getProvedor()))
            .sorted(Comparator.comparing(
                Usuario::getUltimoAcesso,
                Comparator.nullsLast(Comparator.reverseOrder())
            ))
            .toList();
    }
}