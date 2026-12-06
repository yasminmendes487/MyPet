package br.com.mypet.service;

import br.com.mypet.model.Usuario;
import br.com.mypet.repository.UsuarioRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.UUID;

@Service
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;

    public UsuarioService(UsuarioRepository usuarioRepository, PasswordEncoder passwordEncoder) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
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
                novo.setSenha(passwordEncoder.encode("GOOGLE_" + UUID.randomUUID()));
                novo.setPets(new ArrayList<>());
                return novo;
            });

        if (usuario.getSenha() == null || usuario.getSenha().isBlank()) {
            usuario.setSenha(passwordEncoder.encode("GOOGLE_" + UUID.randomUUID()));
        }
        if (nome != null && !nome.isBlank()) {
            usuario.setNome(nome.trim());
        }
        usuario.setProvedor("google");
        usuario.setUltimoAcesso(LocalDateTime.now());

        return usuarioRepository.save(usuario);
    }
}