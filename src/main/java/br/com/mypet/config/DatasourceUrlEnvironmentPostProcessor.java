package br.com.mypet.config;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.env.EnvironmentPostProcessor;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;

import java.util.HashMap;
import java.util.Map;

/**
 * Normaliza a URL do banco para o formato JDBC.
 *
 * O Render fornece a connection string no formato:
 *   postgresql://usuario:senha@host:5432/banco?sslmode=require
 * O driver JDBC do PostgreSQL exige:
 *   jdbc:postgresql://host:5432/banco?sslmode=require
 *
 * Este processador converte automaticamente quando DB_URL (ou
 * spring.datasource.url) vier no formato postgresql://, extraindo
 * também usuário e senha embutidos na URL, se existirem.
 */
public class DatasourceUrlEnvironmentPostProcessor implements EnvironmentPostProcessor {

    @Override
    public void postProcessEnvironment(ConfigurableEnvironment environment, SpringApplication application) {
        // Fallback: em ambiente de nuvem (Render injeta RENDER=true e/ou PORT)
        // sem DB_URL configurada, usa H2 em arquivo para a app subir sem PostgreSQL.
        String renderEnv = environment.getProperty("RENDER");
        String portEnv = environment.getProperty("PORT");
        boolean isRender = "true".equalsIgnoreCase(renderEnv) || portEnv != null;
        boolean dbUrlConfigurada = environment.getProperty("DB_URL") != null
                && !environment.getProperty("DB_URL").isBlank();
        System.out.println("[mypet][datasource] RENDER=" + renderEnv + " PORT=" + portEnv
                + " DB_URL configurada=" + dbUrlConfigurada);
        if (isRender && !dbUrlConfigurada) {
            Map<String, Object> h2 = new HashMap<>();
            h2.put("spring.datasource.url", "jdbc:h2:file:./data/mypet;DB_CLOSE_DELAY=-1");
            h2.put("spring.datasource.username", "sa");
            h2.put("spring.datasource.password", "");
            h2.put("spring.datasource.driver-class-name", "org.h2.Driver");
            h2.put("spring.jpa.properties.hibernate.dialect", "org.hibernate.dialect.H2Dialect");
            environment.getPropertySources().addFirst(
                    new MapPropertySource("renderH2Fallback", h2));
            System.out.println("[mypet][datasource] Render sem DB_URL -> usando H2 em arquivo");
            return;
        }

        String url = environment.getProperty("spring.datasource.url");
        System.out.println("[mypet][datasource] DB_URL env = " + environment.getProperty("DB_URL"));
        System.out.println("[mypet][datasource] spring.datasource.url resolvida = " + url);
        if (url == null || !url.startsWith("postgresql://")) {
            return;
        }

        String rest = url.substring("postgresql://".length());

        String query = "";
        int q = rest.indexOf('?');
        if (q >= 0) {
            query = rest.substring(q + 1);
            rest = rest.substring(0, q);
        }

        String user = null;
        String pass = null;
        int at = rest.lastIndexOf('@');
        if (at >= 0) {
            String creds = rest.substring(0, at);
            rest = rest.substring(at + 1);
            int colon = creds.indexOf(':');
            if (colon >= 0) {
                user = creds.substring(0, colon);
                pass = creds.substring(colon + 1);
            } else {
                user = creds;
            }
        }

        int slash = rest.indexOf('/');
        String hostPort = slash >= 0 ? rest.substring(0, slash) : rest;
        String db = slash >= 0 ? rest.substring(slash + 1) : "";

        String jdbcUrl = "jdbc:postgresql://" + hostPort + "/" + db
                + (query.isEmpty() ? "" : "?" + query);
        System.out.println("[mypet][datasource] JDBC final = " + jdbcUrl
                + " | user=" + user);

        Map<String, Object> overrides = new HashMap<>();
        overrides.put("spring.datasource.url", jdbcUrl);
        if (user != null && !user.isBlank()) {
            overrides.put("spring.datasource.username", user);
        }
        if (pass != null && !pass.isBlank()) {
            overrides.put("spring.datasource.password", pass);
        }

        environment.getPropertySources().addFirst(
                new MapPropertySource("datasourceUrlJdbcOverride", overrides));
    }
}
