# MyPet 🐾

Aplicação web full-stack desenvolvida para centralizar o histórico de saúde, estética e rotina de cuidados de cães, com cálculo automático de idade e alertas visuais de vencimento.

---

## 📋 Proposta

### 1. Qual é o problema?
Tutores de cães frequentemente perdem o controle das datas de reaplicação de vacinas, vermífugos, antipulgas e intervalos de banho e tosa, além de precisarem reunir de cabeça informações essenciais (idade, peso, raça, alimentação, alergias e medicações) durante consultas veterinárias ou ao deixar o pet sob os cuidados de outra pessoa.

### 2. Para quem é?
Tutores de cães que desejam centralizar o histórico de saúde, estética e rotina de um ou mais pets em um único lugar, com alertas visuais de vencimento.

### 3. Qual é a minha solução, em uma frase?
Uma aplicação web (**MyPet**) com back-end em Java (Spring Boot) e front-end responsivo que centraliza a ficha completa de múltiplos cães, calcula automaticamente a idade a partir da data de nascimento e gerencia os alertas de vencimento de vacinas, medicamentos, banho e tosa.

### 4. O que a primeira versão vai fazer?
- **Autenticação multiusuário com JWT:** Login por e-mail e senha (hash BCrypt) ou Google (token validado no backend); ambos retornam um **JWT** usado como `Authorization: Bearer` nas requisições.
- **Gerenciamento de Múltiplos Pets e Ficha Completa:** Cadastro, alternância rápida e edição de perfis individuais (nome, raça, foto, data de nascimento com cálculo automático de idade, peso, pelagem, alimentação diária, alergias, medicamentos em uso, observações e telefone do veterinário).
- **Controle de Saúde e Estética:** Registro de vacinas, vermífugos, antipulgas, banho e tosa com cálculo automático da próxima data e atalho **"✓ Feito hoje"** para renovação rápida.
- **Alertas Inteligentes de Vencimento:** Cálculo dinâmico dos dias restantes para cada cuidado registrado, exibindo contadores e badges de status (**Em dia**, **Vence em breve / Vence hoje** e **Atrasado**).
- **Cartão Resumo e Relatório Veterinário:** Geração de resumo pronto para copiar e enviar via WhatsApp e relatório clínico pré-consulta para o veterinário.
- **Persistência em PostgreSQL:** Armazenamento em banco **PostgreSQL 17** via **Spring Data JPA** e **Hibernate**, mantendo os dados salvos entre execuções.

### 5. Como vou usar a IA?
A Inteligência Artificial foi utilizada como parceira de desenvolvimento ao longo de todo o projeto para:
- Estruturar a arquitetura da API REST em camadas (`model`, `repository`, `controller`) com Java e Spring Boot;
- Modelar o relacionamento JPA entre `Usuario`, `Pet`, `Cuidado` e `Peso` com persistência em PostgreSQL;
- Implementar autenticação com BCrypt, validação de token Google e controle de propriedade dos pets;
- Implementar a lógica de front-end (cálculo dinâmico de idade, contagem regressiva de prazos de vencimento e integração assíncrona via `fetch`);
- Depurar erros de mapeamento, pacotes Java, rotas REST e configuração de ambiente durante os testes.

---

## 🛠️ Tecnologias Utilizadas

- **Back-end:** Java 25, Spring Boot 4.x, Spring Web, Spring Data JPA, Hibernate, Spring Security Crypto (BCrypt), JJWT
- **Banco de Dados:** PostgreSQL 17
- **Front-end:** HTML5, CSS3, JavaScript (Vanilla ES6+ / Fetch API / Google Identity Services)

---

## 📁 Estrutura do Projeto

```text
MyPet/
├── pom.xml                                # Dependências Maven (Web, JPA, PostgreSQL, BCrypt)
└── src/main/
    ├── java/br/com/mypet/
    │   ├── MypetApplication.java          # Classe principal Spring Boot
    │   ├── DemoUserSeeder.java            # Conta demo (demo@mypet.com / 123456) com pet Amora
    │   ├── ToffeeSeeder.java              # Pet Toffee vinculado à conta Google da desenvolvedora
    │   ├── config/
    │   │   └── SecurityConfig.java        # Bean PasswordEncoder (BCrypt)
    │   ├── controller/
    │   │   ├── AuthController.java        # POST /api/auth/register e /api/auth/login (retornam JWT)
    │   │   ├── PetController.java         # CRUD /api/pets protegido por Bearer JWT
    │   │   └── UsuarioGoogleController.java # POST /api/auth/google (valida token Google, retorna JWT)
    │   ├── model/
    │   │   ├── Usuario.java               # Entidade do usuário (dono dos pets)
    │   │   ├── Pet.java                   # Entidade JPA do Pet
    │   │   ├── Cuidado.java               # Entidade JPA dos Cuidados
    │   │   ├── Peso.java                  # Entidade JPA do histórico de peso
    │   │   └── converter/
    │   │       └── LocalDateIsoConverter.java # LocalDate ↔ String ISO no banco
    │   ├── repository/
    │   │   ├── UsuarioRepository.java
    │   │   └── PetRepository.java
    │   └── service/
    │       ├── JwtService.java            # Geração e validação de tokens JWT
    │       └── UsuarioService.java        # Registro de acesso via Google
    └── resources/
        ├── application.properties         # Datasource PostgreSQL, JPA e Client ID Google
        └── static/
            ├── index.html                 # Interface (login, 4 abas + modal)
            ├── css/style.css              # Estilização responsiva
            └── js/app.js                  # Auth, regras de interface e consumo da API
```

---

## ⚙️ Pré-requisitos e Configuração

Para rodar o projeto localmente, você precisa ter instalado:

- **Java JDK 25**
- **Maven** (ou utilizar o wrapper `./mvnw` incluso no projeto)
- **PostgreSQL 17** rodando localmente (ex.: container Docker) com um banco chamado `mypet`
- **IDE de preferência** (VS Code com *Extension Pack for Java* ou IntelliJ IDEA)

### Configuração do Banco (`src/main/resources/application.properties`)

O projeto conecta no PostgreSQL local por padrão:

```properties
spring.application.name=mypet

# Conexão com o banco PostgreSQL
spring.datasource.url=jdbc:postgresql://localhost:5432/mypet
spring.datasource.username=postgres
spring.datasource.password=${DB_PASSWORD:postgres}
spring.datasource.driver-class-name=org.postgresql.Driver

# Criação e atualização automática das tabelas pelo Hibernate
spring.jpa.hibernate.ddl-auto=update
spring.jpa.show-sql=false

# Client ID do Google usado para validar o access_token no backend
mypet.google.client-id=<seu-client-id>.apps.googleusercontent.com

# Segredo JWT (defina JWT_SECRET em produção) e expiração do token em ms (24h)
mypet.jwt.secret=${JWT_SECRET:dev-secret-mypet-troque-em-producao-0123456789abcdef}
mypet.jwt.expiration-ms=86400000
```

> Em produção, defina `DB_PASSWORD` e `JWT_SECRET` por variáveis de ambiente e revise `ddl-auto` (considere Flyway/Liquibase).

---

## 🚀 Passo a Passo: Como Executar e Testar

### 1. Clonar o repositório

```bash
git clone <url-do-seu-repositorio>
cd MyPet
```

### 2. Iniciar o servidor Spring Boot

Você pode iniciar a aplicação de duas maneiras:

- **Pelo VS Code / IntelliJ:** Abra o arquivo `src/main/java/br/com/mypet/MypetApplication.java` e clique em **Run** (`▶`).
- **Pelo Terminal:** Execute o comando na raiz do projeto:

```bash
./mvnw spring-boot:run
```

Aguarde aparecer no terminal a mensagem: `Started MypetApplication`.

> **PostgreSQL:** se ainda não tiver o banco, suba um container:
> ```bash
> docker run -d --name mypet-db -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=mypet -p 5432:5432 postgres:17
> ```

### 3. Acessar a aplicação web

Abra o navegador e acesse: `http://localhost:8080`

Na primeira execução, dois *seeders* preparam dados de exemplo:

- **Conta demo:** `demo@mypet.com` / `123456`, com o pet **Amora** (Shih-Tzu) e histórico completo de vacinas, pesos e cuidados.
- **Conta Google da desenvolvedora:** `yasminmendes487@gmail.com`, com o pet **Toffee** (Shih-Tzu, nascido em 16/04/2025).

Depois de entrar, você pode:

1. Clicar em **"+ Novo pet"** para cadastrar seus próprios cães, informando nome, raça, foto e data de nascimento (a idade é calculada automaticamente).
2. Usar a aba **"Cuidados"** para registrar vacinas, vermífugos, antipulgas, banhos e tosas, acompanhando os badges de status no topo e usando **"✓ Feito hoje"** quando renovar um cuidado.
3. Editar dados clínicos na aba **"Ficha"** e clicar em **"Salvar ficha"**.
4. Copiar os dados prontos para WhatsApp na aba **"Resumo"** ou gerar um relatório clínico estruturado na aba **"Para O Veterinário"**.

### 4. Criar sua própria conta

Na tela de login, use a aba **"Criar conta"** para cadastrar e-mail e senha (mínimo 6 caracteres). A senha é armazenada com hash **BCrypt**. Contas criadas com Google entram automaticamente pelo botão **"Continuar com Google"** — o backend valida o token diretamente no Google.

Todos os logins (e-mail/senha, cadastro e Google) retornam um **token JWT** válido por 24h, que o front-end envia automaticamente no header `Authorization: Bearer <token>` em todas as chamadas da API.

---

## 🔌 Endpoints da API REST

Os endpoints de pets são **protegidos por JWT**: envie o token no header `Authorization: Bearer <token>` (obtido em `/api/auth/login`, `/api/auth/register` ou `/api/auth/google`). Sem token válido, a API responde **401**.

| Método | Rota | Descrição |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Cria conta com e-mail e senha (BCrypt); retorna JWT |
| `POST` | `/api/auth/login` | Login por e-mail e senha; retorna JWT |
| `POST` | `/api/auth/google` | Login Google (valida `accessToken` no Google); retorna JWT |
| `GET` | `/api/pets` | Lista os pets do dono do token (401 sem token válido) |
| `POST` | `/api/pets` | Cria/atualiza pet do dono do token (403 se o pet for de outro dono) |
| `DELETE` | `/api/pets/{id}` | Remove pet do dono do token (404 se não for dono) |
