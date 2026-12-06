package br.com.mypet;

import br.com.mypet.model.Cuidado;
import br.com.mypet.model.Peso;
import br.com.mypet.model.Pet;
import br.com.mypet.model.Usuario;
import br.com.mypet.repository.UsuarioRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Component
public class DemoUserSeeder implements CommandLineRunner {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;

    public DemoUserSeeder(UsuarioRepository usuarioRepository, PasswordEncoder passwordEncoder) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        String emailDemo = "demo@mypet.com";
        if (usuarioRepository.findByEmailIgnoreCase(emailDemo).isPresent()) {
            return;
        }

        // Pet com ~3 anos na data atual (03/12/2026 -> nascimento 03/12/2023)
        LocalDate nascimento = LocalDate.of(2023, 12, 3);
        LocalDate hoje = LocalDate.now();

        Pet amora = new Pet();
        amora.setNome("Amora");
        amora.setRaca("Shih-Tzu");
        amora.setDataNascimento(nascimento);
        amora.setPesoAtual("5,8 kg");
        amora.setTipoPelagem("Pelo longo e denso");
        amora.setNomeVeterinario("Dra. Camila Rocha — Clínica VetCare");
        amora.setTelefoneVeterinario("(67) 99241-8830");
        amora.setAlimentacao("50g de ração super premium para raças pequenas 2x ao dia (100g/dia) + petisco funcional após escovação");
        amora.setAlergias("Nenhuma conhecida");
        amora.setMedicamentos("Nenhum de uso contínuo");
        amora.setComportamento("Bem peluda, dócil, carinhosa, tranquila em casa e animada nos passeios no fim da tarde.");
        amora.setFotoUrl("img/Amora.jpg");

        List<Peso> pesos = new ArrayList<>(List.of(
            criarPeso(nascimento, 0.2),
            criarPeso(nascimento.plusDays(30), 0.9),
            criarPeso(nascimento.plusDays(90), 2.2),
            criarPeso(nascimento.plusMonths(6), 3.7),
            criarPeso(nascimento.plusMonths(9), 4.5),
            criarPeso(nascimento.plusYears(1), 5.0),
            criarPeso(nascimento.plusMonths(18), 5.4),
            criarPeso(nascimento.plusYears(2), 5.6),
            criarPeso(nascimento.plusMonths(30), 5.7),
            criarPeso(hoje.minusDays(15), 5.8)
        ));

        List<Cuidado> cuidados = new ArrayList<>(List.of(
            // Protocolo inicial de filhote (concluído no passado, sem 'proxima' antiga para não ficar atrasado)
            criarCuidado("Vacina", "V10 — 1ª dose filhote (concluída)", nascimento.plusDays(45), null),
            criarCuidado("Vacina", "V10 — 2ª dose filhote (concluída)", nascimento.plusDays(66), null),
            criarCuidado("Vacina", "V10 — 3ª dose filhote (concluída)", nascimento.plusDays(87), null),
            criarCuidado("Vacina", "Antirrábica — Dose inicial filhote (concluída)", nascimento.plusDays(120), null),

            // Reforços anuais até 2026 + próximas doses programadas para 2027
            criarCuidado("Vacina", "V10 — Reforço anual 2024 (concluída)", LocalDate.of(2024, 12, 3), null),
            criarCuidado("Vacina", "Antirrábica — Reforço anual 2024 (concluída)", LocalDate.of(2024, 12, 3), null),
            criarCuidado("Vacina", "V10 — Reforço anual 2025 (concluída)", LocalDate.of(2025, 12, 3), null),
            criarCuidado("Vacina", "Antirrábica — Reforço anual 2025 (concluída)", LocalDate.of(2025, 12, 3), null),
            criarCuidado("Vacina", "V10 — Reforço anual (próxima em 2027)", LocalDate.of(2026, 6, 10), LocalDate.of(2027, 6, 10)),
            criarCuidado("Vacina", "Antirrábica — Reforço anual (próxima em 2027)", LocalDate.of(2026, 6, 10), LocalDate.of(2027, 6, 10)),
            criarCuidado("Vacina", "Gripe Canina / Giárdia — Reforço anual (próxima em 2027)", LocalDate.of(2026, 7, 15), LocalDate.of(2027, 7, 15)),

            // Vermífugo, antipulgas, tosa e banhos em dia
            criarCuidado("Vermífugo", "Dose trimestral", hoje.minusDays(15), hoje.plusDays(75)),
            criarCuidado("Antipulgas", "Proteção mensal para pelos longos", hoje.minusDays(10), hoje.plusDays(20)),
            criarCuidado("Tosa", "Tosa higiênica + desembaraço de pelos", hoje.minusDays(18), hoje.plusDays(42)),
            criarCuidado("Banho", "Banho + desembaraço de pelagem longa", hoje.minusDays(45), null),
            criarCuidado("Banho", "Banho + hidratação intensa dos pelos", hoje.minusDays(30), null),
            criarCuidado("Banho", "Banho + secagem e escovação", hoje.minusDays(12), hoje.plusDays(3)),
            criarCuidado("Banho", "Banho + perfume suave", hoje.minusDays(3), hoje.plusDays(12))
        ));

        amora.setPesos(pesos);
        amora.setCuidados(cuidados);

        Usuario demoUser = new Usuario();
        demoUser.setEmail(emailDemo);
        demoUser.setSenha(passwordEncoder.encode("123456"));
        demoUser.setPets(new ArrayList<>(List.of(amora)));

        usuarioRepository.save(demoUser);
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