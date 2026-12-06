package br.com.mypet;

import br.com.mypet.model.Cuidado;
import br.com.mypet.model.Peso;
import br.com.mypet.model.Pet;
import br.com.mypet.model.Usuario;
import br.com.mypet.repository.UsuarioRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Component
public class ToffeeSeeder implements CommandLineRunner {

    private static final String EMAIL = "yasminmendes487@gmail.com";

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;

    public ToffeeSeeder(UsuarioRepository usuarioRepository, PasswordEncoder passwordEncoder) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        Usuario usuario = usuarioRepository.findByEmailIgnoreCase(EMAIL)
            .orElseGet(() -> {
                Usuario novo = new Usuario();
                novo.setEmail(EMAIL);
                novo.setSenha(passwordEncoder.encode("GOOGLE_" + UUID.randomUUID()));
                novo.setProvedor("google");
                novo.setPets(new ArrayList<>());
                return usuarioRepository.save(novo);
            });

        boolean jaTemToffee = usuario.getPets().stream()
            .anyMatch(p -> "Toffee".equalsIgnoreCase(p.getNome()));
        if (jaTemToffee) {
            return;
        }

        // Toffee: Shih-Tzu nascido em 16/04/2025 (~1 ano e 8 meses em dez/2026)
        LocalDate nascimento = LocalDate.of(2025, 4, 16);
        LocalDate hoje = LocalDate.now();

        Pet toffee = new Pet();
        toffee.setNome("Toffee");
        toffee.setRaca("Shih-Tzu");
        toffee.setDataNascimento(nascimento);
        toffee.setPesoAtual("5,4 kg");
        toffee.setTipoPelagem("Pelo longo e denso");
        toffee.setNomeVeterinario("Clínica VetCare");
        toffee.setTelefoneVeterinario("(67) 99241-8830");
        toffee.setAlimentacao("45g de ração super premium para raças pequenas 2x ao dia (90g/dia) + petisco funcional após escovação");
        toffee.setAlergias("Nenhuma conhecida");
        toffee.setMedicamentos("Nenhum de uso contínuo");
        toffee.setComportamento("Filhote muito animado, adora passeios e brincadeiras. Dócil e carinhoso com a família.");
        toffee.setFotoUrl("img/Toffee.jpg");

        List<Peso> pesos = new ArrayList<>(List.of(
            criarPeso(nascimento, 0.25),
            criarPeso(nascimento.plusDays(30), 1.0),
            criarPeso(nascimento.plusDays(60), 1.8),
            criarPeso(nascimento.plusDays(90), 2.6),
            criarPeso(nascimento.plusMonths(4), 3.4),
            criarPeso(nascimento.plusMonths(6), 4.0),
            criarPeso(nascimento.plusMonths(9), 4.5),
            criarPeso(nascimento.plusYears(1), 4.9),
            criarPeso(nascimento.plusMonths(15), 5.2),
            criarPeso(hoje.minusDays(20), 5.4)
        ));

        List<Cuidado> cuidados = new ArrayList<>(List.of(
            // Protocolo inicial de filhote (V10 + antirrábica)
            criarCuidado("Vacina", "V10 — 1ª dose filhote", nascimento.plusDays(45), null),
            criarCuidado("Vacina", "V10 — 2ª dose filhote", nascimento.plusDays(60), null),
            criarCuidado("Vacina", "V10 — 3ª dose filhote", nascimento.plusDays(75), null),
            criarCuidado("Vacina", "Antirrábica — Dose inicial filhote", nascimento.plusDays(120), null),

            // Reforços anuais (agosto/2026) + próximas doses em 2027
            criarCuidado("Vacina", "V10 — Reforço anual", nascimento.plusDays(485), nascimento.plusDays(850)),
            criarCuidado("Vacina", "Antirrábica — Reforço anual", nascimento.plusDays(485), nascimento.plusDays(850)),
            criarCuidado("Vacina", "Gripe Canina / Giárdia — Reforço", nascimento.plusMonths(10), nascimento.plusMonths(22)),

            // Vermífugo trimestral, antipulgas mensal, tosa e banhos
            criarCuidado("Vermífugo", "Dose trimestral", hoje.minusDays(25), hoje.plusDays(65)),
            criarCuidado("Antipulgas", "Proteção mensal para pelos longos", hoje.minusDays(8), hoje.plusDays(22)),
            criarCuidado("Tosa", "Tosa higiênica + desembaraço de pelos", hoje.minusDays(15), hoje.plusDays(45)),
            criarCuidado("Banho", "Banho + hidratação dos pelos", hoje.minusDays(40), null),
            criarCuidado("Banho", "Banho + secagem e escovação", hoje.minusDays(10), hoje.plusDays(5))
        ));

        toffee.setPesos(pesos);
        toffee.setCuidados(cuidados);

        usuario.getPets().add(toffee);
        usuarioRepository.save(usuario);
    }

    private Cuidado criarCuidado(String tipo, String descricao, LocalDate data, LocalDate proxima) {
        Cuidado c = new Cuidado();
        c.setTipo(tipo);
        c.setDescricao(descricao);
        c.setData(data);
        c.setProxima(proxima);
        return c;
    }

    private Peso criarPeso(LocalDate data, Double valor) {
        Peso p = new Peso();
        p.setData(data);
        p.setValor(valor);
        return p;
    }
}
