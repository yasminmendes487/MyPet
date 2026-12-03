package br.com.mypet;

import br.com.mypet.model.Cuidado;
import br.com.mypet.model.Pet;
import br.com.mypet.repository.PetRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;

@Component
public class DataSeeder implements CommandLineRunner {

    private final PetRepository petRepository;

    public DataSeeder(PetRepository petRepository) {
        this.petRepository = petRepository;
    }

    @Override
    public void run(String... args) {
        boolean jaExiste = petRepository.findAll().stream()
                .anyMatch(p -> "Toffee".equalsIgnoreCase(p.getNome()));
        if (jaExiste) return;

        Pet toffee = new Pet();
        toffee.setNome("Toffee");
        toffee.setRaca("Shih-Tzu");
        toffee.setDataNascimento("2024-04-16");
        toffee.setPesoAtual("6,2 kg");
        toffee.setTipoPelagem("Longa e sedosa");
        toffee.setTelefoneVeterinario("(67) 99241-8830");
        toffee.setAlimentacao("55g de ração específica para Shih-Tzu 2x ao dia (110g/dia)");
        toffee.setAlergias("Nenhuma");
        toffee.setMedicamentos("Nenhum");
        toffee.setComportamento("Brincalhão, muito dócil com visitas e adora petiscos depois do passeio.");
        toffee.setFotoUrl(carregarFotoToffeeBase64());

        LocalDate hoje = LocalDate.now();

        List<Cuidado> historico = new ArrayList<>(List.of(
            criarCuidado("Vacina", "V10 (1ª dose filhote)", LocalDate.of(2024, 6, 15), null),
            criarCuidado("Vacina", "V10 (2ª dose filhote)", LocalDate.of(2024, 7, 6), null),
            criarCuidado("Vacina", "V10 (3ª dose + Antirrábica)", LocalDate.of(2024, 7, 27), null),
            criarCuidado("Vermífugo", "Drontal Puppy (Ciclo filhote)", LocalDate.of(2024, 6, 15), null),

            criarCuidado("Vacina", "V10 (Reforço anual)", hoje.minusDays(112), 365),
            criarCuidado("Vacina", "Antirrábica (Reforço anual)", hoje.minusDays(112), 365),
            criarCuidado("Vermífugo", "Drontal Plus (Dose trimestral)", hoje.minusDays(100), 90),
            criarCuidado("Antipulgas", "NexGard (4 a 10 kg)", hoje.minusDays(25), 30),
            criarCuidado("Banho", "Banho completo + hidratação", hoje.minusDays(5), 15)
        ));

        toffee.setCuidados(historico);
        petRepository.save(toffee);
    }

    private String carregarFotoToffeeBase64() {
        String[][] candidatos = {
            {"static/img/Toffee.jpeg", "image/jpeg"},
            {"static/img/toffee.jpeg", "image/jpeg"},
            {"static/img/Toffee.jpg", "image/jpeg"},
            {"static/img/toffee.jpg", "image/jpeg"}
        };

        for (String[] item : candidatos) {
            try {
                ClassPathResource resource = new ClassPathResource(item[0]);
                if (resource.exists()) {
                    byte[] bytes = resource.getInputStream().readAllBytes();
                    return "data:" + item[1] + ";base64," + Base64.getEncoder().encodeToString(bytes);
                }
            } catch (Exception ignored) {
            }
        }
        return "/img/Toffee.jpeg";
    }

    private Cuidado criarCuidado(String tipo, String descricao, LocalDate data, Integer intervaloDias) {
        Cuidado c = new Cuidado();
        c.setTipo(tipo);
        c.setDescricao(descricao);
        c.setData(data.toString());
        c.setProxima(intervaloDias == null ? "" : data.plusDays(intervaloDias).toString());
        return c;
    }
}