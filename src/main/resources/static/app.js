const API_URL = "/api/pets";
const AUTH_LOGIN_URL = "/api/auth/login";
const AUTH_REGISTER_URL = "/api/auth/register";
const AUTH_GOOGLE_URL = "/api/auth/google";
const GOOGLE_CLIENT_ID =
  "323613808979-6s0jclf1p5ps9efr56lon475h0of6b9l.apps.googleusercontent.com";

let authMode = "login";
let isFichaEditing = false;

function getSavedAccounts() {
  try {
    return JSON.parse(localStorage.getItem("mypet_accounts") || "[]");
  } catch (_) {
    return [];
  }
}

function showLoginAlert(msg, isSuccess = false) {
  const alertBox = document.getElementById("login-alert");
  alertBox.textContent = msg;
  alertBox.style.background = isSuccess ? "var(--ok-bg)" : "var(--late-bg)";
  alertBox.style.color = isSuccess ? "var(--ok-text)" : "var(--late-text)";
  alertBox.style.display = "block";
}

function setAuthMode(mode) {
  authMode = mode;
  document.querySelectorAll(".auth-tab").forEach((t) => {
    t.classList.toggle("active", t.dataset.authMode === mode);
  });
  document.getElementById("login-alert").style.display = "none";

  const heading = document.getElementById("login-heading");
  const confirmGroup = document.getElementById("group-confirm-pass");
  const confirmInput = document.getElementById("login-pass-confirm");
  const submitBtn = document.getElementById("btn-auth-submit");
  const forgotBtn = document.getElementById("btn-forgot-pass");
  const backBtn = document.getElementById("btn-back-login");

  if (mode === "register") {
    heading.textContent = "Criar sua conta";
    confirmGroup.style.display = "block";
    confirmInput.required = true;
    submitBtn.textContent = "Criar conta";
    forgotBtn.style.display = "none";
    backBtn.style.display = "inline-block";
  } else {
    heading.textContent = "Entrar na sua conta";
    confirmGroup.style.display = "none";
    confirmInput.required = false;
    confirmInput.value = "";
    submitBtn.textContent = "Entrar com e-mail";
    forgotBtn.style.display = "inline-block";
    backBtn.style.display = "none";
  }
}

function updateUserBadge() {
  const badge = document.getElementById("logged-user-badge");
  const email =
    sessionStorage.getItem("mypet_user_email") ||
    localStorage.getItem("mypet_last_email") ||
    "";
  if (badge) {
    badge.textContent = email;
    badge.style.display = email ? "inline-block" : "none";
  }
}

function checkAuth() {
  const overlay = document.getElementById("login-screen");
  if (!overlay) return;
  // Sessão só é válida se tiver token JWT (sessões antigas sem token são descartadas)
  const temToken = !!sessionStorage.getItem("mypet_token");
  if (sessionStorage.getItem("mypet_auth") === "1" && !temToken) {
    sessionStorage.removeItem("mypet_auth");
    sessionStorage.removeItem("mypet_user_email");
  }
  const ok = sessionStorage.getItem("mypet_auth") === "1" && temToken;
  overlay.style.display = ok ? "none" : "flex";
  if (ok) updateUserBadge();
}

function entrarNoSistema(email, mensagemBoasVindas, token) {
  sessionStorage.setItem("mypet_auth", "1");
  if (token) sessionStorage.setItem("mypet_token", token);
  if (email) {
    sessionStorage.setItem("mypet_user_email", email);
    localStorage.setItem("mypet_last_email", email);
  }
  isFichaEditing = false;
  state.selectedPetId = null;
  document.getElementById("login-alert").style.display = "none";
  checkAuth();
  loadPetsFromAPI();
  if (mensagemBoasVindas) showToast(mensagemBoasVindas);
}

async function registrarAcessoGoogle(email, nome, accessToken) {
  if (!email || !accessToken) return null;
  try {
    const res = await fetch(AUTH_GOOGLE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        nome: nome || "",
        accessToken: accessToken,
      }),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    console.warn("Não foi possível registrar acesso Google no backend:", err);
    return null;
  }
}

document.querySelectorAll(".auth-tab").forEach((tab) => {
  tab.addEventListener("click", () => setAuthMode(tab.dataset.authMode));
});
document
  .getElementById("btn-back-login")
  .addEventListener("click", () => setAuthMode("login"));

document.getElementById("btn-google-login").addEventListener("click", () => {
  const hasRealClientId =
    GOOGLE_CLIENT_ID && !GOOGLE_CLIENT_ID.startsWith("SEU_CLIENT_ID_AQUI");

  if (hasRealClientId && window.google?.accounts?.oauth2) {
    const client = google.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: "email profile openid",
      callback: async (tokenResponse) => {
        if (!tokenResponse?.access_token) return;
        const res = await fetch(
          "https://www.googleapis.com/oauth2/v3/userinfo",
          {
            headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
          },
        );
        const profile = await res.json();
        const accounts = getSavedAccounts();
        if (!accounts.some((acc) => acc.email === profile.email)) {
          accounts.push({
            email: profile.email,
            pass: null,
            provider: "google",
            name: profile.name,
          });
          localStorage.setItem("mypet_accounts", JSON.stringify(accounts));
        }
        const auth = await registrarAcessoGoogle(
          profile.email,
          profile.name,
          tokenResponse.access_token,
        );
        if (!auth?.token) {
          showLoginAlert("Não foi possível autenticar com o Google. Tente novamente.");
          return;
        }
        entrarNoSistema(
          profile.email,
          `Bem-vinda, ${profile.given_name || profile.email}!`,
          auth.token,
        );
      },
    });
    client.requestAccessToken();
    return;
  }

  showLoginAlert(
    "O login com Google não está disponível no momento. Use e-mail e senha ou tente novamente.",
  );
});

document.getElementById("btn-forgot-pass").addEventListener("click", () => {
  const email = document
    .getElementById("login-email")
    .value.trim()
    .toLowerCase();
  if (!email) {
    showLoginAlert("Digite seu e-mail acima para recuperar a senha.");
    return;
  }
  const exists = getSavedAccounts().some((acc) => acc.email === email);
  if (!exists) {
    showLoginAlert(
      'E-mail não encontrado. Clique em "Criar conta" para se cadastrar.',
    );
    return;
  }
  showLoginAlert(`Instruções de redefinição enviadas para ${email}.`, true);
});

document.getElementById("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document
    .getElementById("login-email")
    .value.trim()
    .toLowerCase();
  const pass = document.getElementById("login-pass").value;
  const confirmPass = document.getElementById("login-pass-confirm").value;
  const accounts = getSavedAccounts();

  if (authMode === "register") {
    if (pass !== confirmPass) {
      showLoginAlert(
        "As senhas não coincidem. Digite a mesma senha nos dois campos.",
      );
      return;
    }
    if (accounts.some((acc) => acc.email === email)) {
      showLoginAlert('Este e-mail já está cadastrado. Clique em "Entrar".');
      return;
    }
    try {
      const res = await fetch(AUTH_REGISTER_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, senha: pass }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showLoginAlert(
          data.message || "Não foi possível criar a conta. Tente novamente.",
        );
        return;
      }
      accounts.push({ email, pass: null, provider: "email" });
      localStorage.setItem("mypet_accounts", JSON.stringify(accounts));
      entrarNoSistema(email, "Conta criada com sucesso!", data.token);
      return;
    } catch (_) {
      showLoginAlert("Servidor indisponível. Tente novamente.");
      return;
    }
  }

  try {
    const res = await fetch(AUTH_LOGIN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, senha: pass }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      entrarNoSistema(
        data.email || email,
        data.message || "Login realizado com sucesso!",
        data.token,
      );
      return;
    }
    if (res.status === 401 || res.status === 400) {
      showLoginAlert(data.message || "E-mail ou senha inválidos.");
      return;
    }
  } catch (_) {}

  showLoginAlert("Servidor indisponível. Verifique sua conexão e tente novamente.");
});

document.getElementById("btn-logout").addEventListener("click", () => {
  sessionStorage.removeItem("mypet_auth");
  sessionStorage.removeItem("mypet_user_email");
  sessionStorage.removeItem("mypet_token");
  isFichaEditing = false;
  document.body.classList.remove("no-pet");
  setAuthMode("login");
  checkAuth();
});

const INTERVALOS = {
  Vacina: 365,
  Vermífugo: 90,
  Antipulgas: 30,
  Banho: 15,
  Tosa: 60,
};

const FICHA_FIELD_IDS = [
  "ficha-nome",
  "ficha-raca",
  "ficha-nasc",
  "ficha-pelagem",
  "ficha-vet-nome",
  "ficha-vet-tel",
  "ficha-alimentacao",
  "ficha-alergias",
  "ficha-medicamentos",
  "ficha-comportamento",
];

function createAvatarDataUrl(bgHex, emoji) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
    <rect width="160" height="160" rx="80" fill="${bgHex}"/>
    <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-size="72">${emoji}</text>
  </svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

const AVATAR_DEFAULT = createAvatarDataUrl("#f3e8ff", "🐶");

function getLocalTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDaysLocalISO(isoDate, days) {
  if (!isoDate || !days) return "";
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + Number(days));
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const dd = String(dt.getDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

function parseLocalDate(isoDate) {
  if (!isoDate) return null;
  const clean = isoDate.includes("/")
    ? isoDate.split("/").reverse().join("-")
    : isoDate;
  const parts = clean.split("-");
  if (parts.length !== 3) return null;
  return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
}

function toISO(dateStr) {
  if (!dateStr) return "";
  return dateStr.includes("/")
    ? dateStr.split("/").reverse().join("-")
    : dateStr;
}

function formatBR(isoDate) {
  if (!isoDate) return "—";
  const clean = toISO(isoDate);
  const [y, m, d] = clean.split("-");
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

function calcAgeText(birthISO) {
  const nasc = parseLocalDate(birthISO);
  if (!nasc) return "Idade não informada";
  const hoje = new Date();
  let anos = hoje.getFullYear() - nasc.getFullYear();
  let meses = hoje.getMonth() - nasc.getMonth();
  if (hoje.getDate() < nasc.getDate()) meses--;
  if (meses < 0) {
    anos--;
    meses += 12;
  }

  if (anos < 0) return "Recém-nascido";
  if (anos === 0 && meses === 0) return "Menos de 1 mês";
  if (anos === 0) return `${meses} ${meses === 1 ? "mês" : "meses"}`;
  if (meses === 0) return `${anos} ${anos === 1 ? "ano" : "anos"}`;
  return `${anos} ${anos === 1 ? "ano" : "anos"} e ${meses} ${meses === 1 ? "mês" : "meses"}`;
}

function calcLifeStage(birthISO) {
  const nasc = parseLocalDate(birthISO);
  if (!nasc) return "";
  const hoje = new Date();
  let months =
    (hoje.getFullYear() - nasc.getFullYear()) * 12 +
    (hoje.getMonth() - nasc.getMonth());
  if (hoje.getDate() < nasc.getDate()) months--;

  if (months < 12) return "Filhote";
  if (months < 36) return "Jovem";
  if (months < 96) return "Adulto";
  return "Sênior";
}

function calcCareStatus(proximaISO) {
  if (!proximaISO) {
    return { type: "ok", label: "Em dia", pillClass: "pill-ok" };
  }
  const clean = toISO(proximaISO);
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const prox = parseLocalDate(clean);
  if (!prox) {
    return { type: "ok", label: "Em dia", pillClass: "pill-ok" };
  }
  const diffDays = Math.round((prox - hoje) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return { type: "late", label: "Atrasado", pillClass: "pill-late" };
  }
  if (diffDays <= 15) {
    return { type: "soon", label: "Vence em breve", pillClass: "pill-soon" };
  }
  return { type: "warn", label: "A vencer", pillClass: "pill-warn" };
}

let state = {
  pets: [],
  selectedPetId: null,
  statusFilter: null,
  catFilter: "Todos",
  editingCuidadoIdx: null,
};

function getApiHeaders(includeJson = false) {
  const token = sessionStorage.getItem("mypet_token") || "";
  const headers = {};
  if (includeJson) headers["Content-Type"] = "application/json";
  if (token) headers["Authorization"] = `Bearer ${token}`;
  return headers;
}

async function loadPetsFromAPI() {
  const tokenNaChamada = sessionStorage.getItem("mypet_token") || "";
  if (!tokenNaChamada) {
    if (sessionStorage.getItem("mypet_auth") === "1") {
      // Sessão sem token: força novo login
      sessionStorage.removeItem("mypet_auth");
      sessionStorage.removeItem("mypet_user_email");
      checkAuth();
      showLoginAlert("Faça login novamente para continuar.");
      return;
    }
    state.pets = [];
    renderAll();
    return;
  }
  try {
    const res = await fetch(API_URL, { headers: getApiHeaders(false) });
    // Ignora resposta se o usuário fez logout/login durante a requisição
    if (sessionStorage.getItem("mypet_token") !== tokenNaChamada) return;
    if (res.status === 401) {
      sessionStorage.removeItem("mypet_auth");
      sessionStorage.removeItem("mypet_user_email");
      sessionStorage.removeItem("mypet_token");
      state.pets = [];
      checkAuth();
      showLoginAlert("Sessão expirada. Faça login novamente.");
      return;
    }
    if (!res.ok) throw new Error("Falha na API");
    const data = await res.json();
    state.pets = Array.isArray(data) ? data : [];
  } catch (err) {
    if (sessionStorage.getItem("mypet_token") !== tokenNaChamada) return;
    console.error("Erro ao carregar pets do banco:", err);
    state.pets = [];
  }

  if (
    !state.selectedPetId ||
    !state.pets.some((p) => p.id === state.selectedPetId)
  ) {
    state.selectedPetId = state.pets[0]?.id ?? null;
  }
  renderAll();
}

async function persistPet(pet) {
  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: getApiHeaders(true),
      body: JSON.stringify(pet),
    });
    if (res.ok) {
      const saved = await res.json();
      state.selectedPetId = saved.id;
      await loadPetsFromAPI();
      return;
    }
  } catch (err) {
    console.error("Erro ao salvar no servidor:", err);
  }
  renderAll();
}

async function deletePet(id) {
  if (id != null) {
    try {
      await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
        headers: getApiHeaders(false),
      });
    } catch (_) {}
  }
  state.pets = state.pets.filter((p) => p.id !== id);
  state.selectedPetId = state.pets[0]?.id ?? null;
  await loadPetsFromAPI();
}

function getCurrentPet() {
  return (
    state.pets.find((p) => p.id === state.selectedPetId) ||
    state.pets[0] ||
    null
  );
}

function showToast(msg) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.classList.add("show");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.remove("show"), 2400);
}

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const tab = btn.dataset.tab;
    document
      .querySelectorAll(".tab-btn")
      .forEach((b) => b.classList.toggle("active", b === btn));
    document
      .querySelectorAll(".tab-panel")
      .forEach((p) => p.classList.toggle("active", p.id === `tab-${tab}`));
  });
});

function ensureFichaControls() {
  const formFicha = document.getElementById("form-ficha");
  if (!formFicha) return null;

  let toolbar = document.getElementById("ficha-edit-toolbar");
  if (!toolbar) {
    toolbar = document.createElement("div");
    toolbar.id = "ficha-edit-toolbar";
    toolbar.style.cssText =
      "display:flex; align-items:center; justify-content:space-between; gap:10px; margin-bottom:14px; flex-wrap:wrap;";
    toolbar.innerHTML = `
      <span id="ficha-mode-label" style="font-size:0.86rem; color:var(--text-muted);">Ficha preenchida em modo leitura.</span>
      <div style="display:flex; gap:8px;">
        <button type="button" class="btn-ghost" id="btn-edit-ficha">✏️ Editar ficha</button>
        <button type="button" class="btn-ghost" id="btn-cancel-ficha" style="display:none;">Cancelar</button>
      </div>
    `;
    formFicha.prepend(toolbar);

    document
      .getElementById("btn-edit-ficha")
      .addEventListener("click", () => {
        isFichaEditing = true;
        applyFichaEditState();
      });

    document
      .getElementById("btn-cancel-ficha")
      .addEventListener("click", () => {
        isFichaEditing = false;
        const pet = getCurrentPet();
        if (pet) renderFicha(pet);
        applyFichaEditState();
        showToast("Edição cancelada.");
      });
  }

  return toolbar;
}

function applyFichaEditState() {
  ensureFichaControls();
  const formFicha = document.getElementById("form-ficha");
  if (!formFicha) return;

  FICHA_FIELD_IDS.forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.disabled = !isFichaEditing;
    el.readOnly = !isFichaEditing;
    el.style.opacity = isFichaEditing ? "1" : "0.85";
    el.style.cursor = isFichaEditing ? "text" : "default";
  });

  const fotoInput = document.getElementById("ficha-foto-input");
  const changeFotoBtn = document.getElementById("btn-change-foto");
  if (fotoInput) fotoInput.disabled = !isFichaEditing;
  if (changeFotoBtn) {
    changeFotoBtn.style.opacity = isFichaEditing ? "1" : "0.55";
    changeFotoBtn.style.pointerEvents = isFichaEditing ? "auto" : "none";
    changeFotoBtn.title = isFichaEditing
      ? "Escolher nova foto"
      : 'Clique em "Editar ficha" para trocar a foto';
  }

  const submitBtn = formFicha.querySelector('button[type="submit"]');
  if (submitBtn) submitBtn.style.display = isFichaEditing ? "" : "none";

  const editBtn = document.getElementById("btn-edit-ficha");
  const cancelBtn = document.getElementById("btn-cancel-ficha");
  const modeLabel = document.getElementById("ficha-mode-label");

  if (editBtn) editBtn.style.display = isFichaEditing ? "none" : "";
  if (cancelBtn) cancelBtn.style.display = isFichaEditing ? "" : "none";
  if (modeLabel) {
    modeLabel.textContent = isFichaEditing
      ? "Modo edição ativo: altere os campos e clique em salvar."
      : "Ficha preenchida. Clique em Editar ficha para alterar.";
  }
}

function setEmptyAccountView(isEmpty) {
  document.body.classList.toggle("no-pet", isEmpty);
  document.querySelectorAll(".tab-btn, .tab-panel").forEach((el) => {
    el.style.display = isEmpty ? "none" : "";
  });
}

function renderEmptyState() {
  document.getElementById("pets-strip").innerHTML = "";
  const heroAvatar = document.getElementById("hero-avatar");
  if (heroAvatar) {
    heroAvatar.onerror = null;
    heroAvatar.src = AVATAR_DEFAULT;
  }
  document.getElementById("hero-nome").textContent = "Nenhum pet cadastrado";
  document.getElementById("hero-sub").textContent =
    'Clique em "+ Novo pet" para adicionar o seu pet.';
  document.getElementById("filter-ok").textContent = "0 Em dia";
  const btnSoon = document.getElementById("filter-soon");
  if (btnSoon) btnSoon.textContent = "0 Vence em breve";
  document.getElementById("filter-warn").textContent = "0 A vencer";
  document.getElementById("filter-late").textContent = "0 Atrasado";

  setEmptyAccountView(true);

  const cuidadosList = document.getElementById("cuidados-list");
  cuidadosList.style.display = "";
  cuidadosList.innerHTML = `
    <div class="empty-state">
      <p>Nenhum pet cadastrado ainda. Adicione o seu primeiro pet para começar.</p>
      <button type="button" class="btn-primary" id="btn-empty-add-pet">+ Adicionar novo pet</button>
    </div>`;

  document.getElementById("btn-empty-add-pet")?.addEventListener("click", () => {
    document.getElementById("btn-open-new-pet")?.click();
  });
}

function renderAll() {
  renderPetsStrip();
  const pet = getCurrentPet();
  if (!pet) {
    renderEmptyState();
    return;
  }

  setEmptyAccountView(false);
  renderHero(pet);
  renderFicha(pet);
  renderPeso(pet);
  renderCuidados(pet);
}

function renderPetsStrip() {
  const strip = document.getElementById("pets-strip");
  strip.innerHTML = state.pets
    .map(
      (pet) => `
    <button type="button" class="pet-pill ${pet.id === state.selectedPetId ? "active" : ""}" data-pet-id="${pet.id}">
      <img src="${pet.fotoUrl || AVATAR_DEFAULT}" onerror="this.src='${AVATAR_DEFAULT}'" alt="${escapeHtml(pet.nome)}" />
      <span>${escapeHtml(pet.nome)}</span>
    </button>
  `,
    )
    .join("");

  strip.querySelectorAll(".pet-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      const val = btn.dataset.petId;
      state.selectedPetId = val === "null" ? null : Number(val);
      state.statusFilter = null;
      state.catFilter = "Todos";
      isFichaEditing = false;
      document.getElementById("vet-output-wrapper").style.display = "none";
      renderAll();
    });
  });
}

function renderHero(pet) {
  const heroAvatar = document.getElementById("hero-avatar");
  heroAvatar.onerror = () => {
    heroAvatar.src = AVATAR_DEFAULT;
  };
  heroAvatar.src = pet.fotoUrl || AVATAR_DEFAULT;

  document.getElementById("hero-nome").textContent = pet.nome;

  const sortedPesos = [...(pet.pesos || [])].sort((a, b) =>
    a.data.localeCompare(b.data),
  );
  const latestPeso = sortedPesos.length
    ? `${Number(sortedPesos[sortedPesos.length - 1].valor)
        .toFixed(1)
        .replace(".", ",")} kg`
    : pet.pesoAtual || "";

  const parts = [
    pet.raca || "SRD",
    calcAgeText(pet.dataNascimento),
    calcLifeStage(pet.dataNascimento),
    latestPeso,
  ].filter(Boolean);

  document.getElementById("hero-sub").textContent = parts.join(" • ");

  let okCount = 0,
    soonCount = 0,
    warnCount = 0,
    lateCount = 0;
  (pet.cuidados || []).forEach((c) => {
    const st = calcCareStatus(c.proxima);
    if (st.type === "ok") okCount++;
    else if (st.type === "soon") soonCount++;
    else if (st.type === "warn") warnCount++;
    else if (st.type === "late") lateCount++;
  });

  const btnOk = document.getElementById("filter-ok");
  const btnSoon = document.getElementById("filter-soon");
  const btnWarn = document.getElementById("filter-warn");
  const btnLate = document.getElementById("filter-late");

  btnOk.textContent = `${okCount} Em dia`;
  if (btnSoon) btnSoon.textContent = `${soonCount} Vence em breve`;
  btnWarn.textContent = `${warnCount} A vencer`;
  btnLate.textContent = `${lateCount} Atrasado`;

  [btnOk, btnSoon, btnWarn, btnLate].filter(Boolean).forEach((b) => {
    b.classList.toggle("selected", state.statusFilter === b.dataset.status);
  });
}

function renderFicha(pet) {
  document.getElementById("ficha-nome").value = pet.nome || "";
  document.getElementById("ficha-raca").value = pet.raca || "";
  document.getElementById("ficha-nasc").value = toISO(pet.dataNascimento) || "";
  document.getElementById("ficha-pelagem").value = pet.tipoPelagem || "";
  document.getElementById("ficha-vet-nome").value = pet.nomeVeterinario || "";
  document.getElementById("ficha-vet-tel").value =
    pet.telefoneVeterinario || "";
  document.getElementById("ficha-alimentacao").value = pet.alimentacao || "";
  document.getElementById("ficha-alergias").value = pet.alergias || "";
  document.getElementById("ficha-medicamentos").value = pet.medicamentos || "";
  document.getElementById("ficha-comportamento").value =
    pet.comportamento || "";

  const fichaPreview = document.getElementById("ficha-foto-preview");
  fichaPreview.onerror = () => {
    fichaPreview.src = AVATAR_DEFAULT;
  };
  fichaPreview.src = pet.fotoUrl || AVATAR_DEFAULT;

  applyFichaEditState();
}

function renderPeso(pet) {
  const pesos = [...(pet.pesos || [])].sort((a, b) =>
    a.data.localeCompare(b.data),
  );
  const chartWrap = document.getElementById("peso-chart-wrap");
  const listEl = document.getElementById("peso-list");

  if (pesos.length === 0) {
    chartWrap.innerHTML = "";
    listEl.innerHTML = `<p style="color:var(--text-muted); font-size:0.86rem;">Nenhum peso registrado ainda.</p>`;
    return;
  }

  const w = 780,
    h = 95,
    padX = 28,
    padY = 22;
  const vals = pesos.map((p) => Number(p.valor));
  const minV = Math.min(...vals);
  const maxV = Math.max(...vals);
  const span = maxV - minV || 1;

  const pts = pesos.map((p, i) => {
    const x =
      pesos.length === 1
        ? w / 2
        : padX + (i / (pesos.length - 1)) * (w - padX * 2);
    const y = h - padY - ((Number(p.valor) - minV) / span) * (h - padY * 2);
    return { x, y };
  });

  const polyline = pts.map((pt) => `${pt.x},${pt.y}`).join(" ");
  const circles = pts
    .map((pt) => `<circle cx="${pt.x}" cy="${pt.y}" r="5.5" fill="#c2410c" />`)
    .join("");

  chartWrap.innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" style="width:100%; height:90px; overflow:visible;">
      ${pts.length > 1 ? `<polyline fill="none" stroke="#c2410c" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" points="${polyline}" />` : ""}
      ${circles}
    </svg>
  `;

  const desc = [...pesos].reverse();
  listEl.innerHTML = desc
    .map(
      (item) => `
    <div class="peso-row">
      <span>${formatBR(item.data)}</span>
      <strong>${Number(item.valor).toFixed(1).replace(".", ",")} kg</strong>
      <button type="button" class="btn-ghost btn-del-peso" data-data="${item.data}" data-valor="${item.valor}" title="Remover">✕</button>
    </div>
  `,
    )
    .join("");

  listEl.querySelectorAll(".btn-del-peso").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const d = btn.dataset.data;
      const v = Number(btn.dataset.valor);
      const idx = pet.pesos.findIndex(
        (x) => x.data === d && Number(x.valor) === v,
      );
      if (idx > -1) {
        pet.pesos.splice(idx, 1);
        await persistPet(pet);
        showToast("Registro de peso removido.");
      }
    });
  });
}

function abrirGoogleAgenda(pet, cuidado) {
  const dataAlvo =
    toISO(cuidado.proxima) || toISO(cuidado.data) || getLocalTodayISO();
  const dataCompacta = dataAlvo.replace(/-/g, "");
  const proximoDia = addDaysLocalISO(dataAlvo, 1).replace(/-/g, "");

  const titulo = encodeURIComponent(
    `🐾 ${pet.nome}: ${cuidado.tipo} — ${cuidado.descricao}`,
  );
  const detalhes = encodeURIComponent(
    `Lembrete de cuidado cadastrado no MyPet.\nPet: ${pet.nome}\nTipo: ${cuidado.tipo}\nDescrição: ${cuidado.descricao}`,
  );

  const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${titulo}&dates=${dataCompacta}/${proximoDia}&details=${detalhes}`;
  window.open(url, "_blank");
}

function renderCuidados(pet) {
  const listEl = document.getElementById("cuidados-list");
  const allCuidados = pet.cuidados || [];

  document.querySelectorAll(".cat-pill").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.cat === state.catFilter);
  });

  const hasActiveFilter =
    Boolean(state.statusFilter) || state.catFilter !== "Todos";
  document.getElementById("btn-clear-filters").style.display = hasActiveFilter
    ? "inline-flex"
    : "none";

  const enriched = allCuidados.map((c, idx) => ({
    cuidado: c,
    idx,
    status: calcCareStatus(c.proxima),
  }));

  let filtered = enriched;
  if (state.statusFilter) {
    filtered = filtered.filter((x) => x.status.type === state.statusFilter);
  }
  if (state.catFilter !== "Todos") {
    filtered = filtered.filter((x) => x.cuidado.tipo === state.catFilter);
  }

  const priority = { late: 0, soon: 1, warn: 2, ok: 3 };
  filtered.sort((a, b) => {
    if (priority[a.status.type] !== priority[b.status.type]) {
      return priority[a.status.type] - priority[b.status.type];
    }
    return (a.cuidado.proxima || "9999-12-31").localeCompare(
      b.cuidado.proxima || "9999-12-31",
    );
  });

  if (filtered.length === 0) {
    listEl.innerHTML = `
      <div class="empty-state">
        <p>Nenhum cuidado encontrado com os filtros atuais.</p>
      </div>`;
    return;
  }

  listEl.innerHTML = filtered
    .map(({ cuidado: c, idx, status: st }) => {
      const subParts = [`Feito em ${formatBR(c.data)}`];
      if (c.proxima) subParts.push(`Próxima ${formatBR(c.proxima)}`);

      return `
      <article class="cuidado-row">
        <div class="cuidado-main">
          <div class="cuidado-title">${escapeHtml(c.tipo)} · ${escapeHtml(c.descricao)}</div>
          <div class="cuidado-sub">${subParts.join(" · ")}</div>
        </div>

        <div class="cuidado-row-right">
          <span class="badge-status ${st.pillClass}">${st.label}</span>
          <button type="button" class="btn-done-today" data-idx="${idx}">✓ Feito hoje</button>
          <button type="button" class="icon-circle-btn btn-agenda-cuidado" data-idx="${idx}" title="Adicionar ao Google Agenda">🗓️</button>
          <button type="button" class="icon-circle-btn btn-edit-cuidado" data-idx="${idx}" title="Editar detalhes e datas">✏️</button>
          <button type="button" class="icon-circle-btn btn-del-cuidado" data-idx="${idx}" title="Excluir cuidado">🗑️</button>
        </div>
      </article>
    `;
    })
    .join("");

  listEl.querySelectorAll(".btn-done-today").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const idx = Number(btn.dataset.idx);
      const item = pet.cuidados[idx];
      if (!item) return;
      const hoje = getLocalTodayISO();
      item.data = hoje;
      if (INTERVALOS[item.tipo]) {
        item.proxima = addDaysLocalISO(hoje, INTERVALOS[item.tipo]);
      }
      await persistPet(pet);
      showToast(`${item.tipo} marcado como feito hoje!`);
    });
  });

  listEl.querySelectorAll(".btn-agenda-cuidado").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = pet.cuidados[Number(btn.dataset.idx)];
      if (item) abrirGoogleAgenda(pet, item);
    });
  });

  listEl.querySelectorAll(".btn-edit-cuidado").forEach((btn) => {
    btn.addEventListener("click", () =>
      openEditCuidadoModal(Number(btn.dataset.idx)),
    );
  });

  listEl.querySelectorAll(".btn-del-cuidado").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const idx = Number(btn.dataset.idx);
      pet.cuidados.splice(idx, 1);
      await persistPet(pet);
      showToast("Cuidado excluído.");
    });
  });
}

document.getElementById("form-peso").addEventListener("submit", async (e) => {
  e.preventDefault();
  const pet = getCurrentPet();
  if (!pet) return;

  const data = document.getElementById("peso-data").value;
  const rawVal = document
    .getElementById("peso-valor")
    .value.trim()
    .replace(",", ".");
  const valor = parseFloat(rawVal);

  if (!data || isNaN(valor) || valor <= 0) {
    showToast("Informe um peso válido.");
    return;
  }

  pet.pesos = pet.pesos || [];
  pet.pesos.push({ data, valor });
  pet.pesoAtual = `${valor.toFixed(1).replace(".", ",")} kg`;
  document.getElementById("peso-valor").value = "";

  await persistPet(pet);
  showToast("Peso registrado!");
});

document.querySelectorAll(".status-pill").forEach((btn) => {
  btn.addEventListener("click", () => {
    const val = btn.dataset.status;
    state.statusFilter = state.statusFilter === val ? null : val;
    document.querySelector('.tab-btn[data-tab="cuidados"]').click();
    renderAll();
  });
});

document.querySelectorAll(".cat-pill").forEach((btn) => {
  btn.addEventListener("click", () => {
    state.catFilter = btn.dataset.cat;
    renderAll();
  });
});

document.getElementById("btn-clear-filters").addEventListener("click", () => {
  state.statusFilter = null;
  state.catFilter = "Todos";
  renderAll();
});

const tipoSelect = document.getElementById("cuidado-tipo");
const dataInput = document.getElementById("cuidado-data");
const proxInput = document.getElementById("cuidado-proxima");

function syncProximaOnNewCuidado() {
  const dias = INTERVALOS[tipoSelect.value];
  if (dataInput.value && dias) {
    proxInput.value = addDaysLocalISO(dataInput.value, dias);
  }
}

tipoSelect.addEventListener("change", syncProximaOnNewCuidado);
dataInput.addEventListener("change", syncProximaOnNewCuidado);

document
  .getElementById("form-novo-cuidado")
  .addEventListener("submit", async (e) => {
    e.preventDefault();
    const pet = getCurrentPet();
    if (!pet) return;

    const tipo = tipoSelect.value;
    const descricao = document.getElementById("cuidado-desc").value.trim();
    const dataReal = dataInput.value;
    const proxima = proxInput.value || "";

    if (!descricao || !dataReal) return;

    if (!pet.cuidados) pet.cuidados = [];
    pet.cuidados.unshift({
      tipo,
      descricao,
      data: dataReal,
      proxima,
    });

    await persistPet(pet);
    document.getElementById("cuidado-desc").value = "";
    dataInput.value = getLocalTodayISO();
    syncProximaOnNewCuidado();
    showToast("Cuidado registrado!");
  });

const editDialog = document.getElementById("modal-edit-cuidado");
const editTipoSelect = document.getElementById("edit-cuidado-tipo");
const editDescInput = document.getElementById("edit-cuidado-desc");
const editDataInput = document.getElementById("edit-cuidado-data");
const editProxInput = document.getElementById("edit-cuidado-proxima");

function openEditCuidadoModal(idx) {
  const pet = getCurrentPet();
  const item = (pet?.cuidados || [])[idx];
  if (!item) return;

  state.editingCuidadoIdx = idx;
  editTipoSelect.value = item.tipo || "Vacina";
  editDescInput.value = item.descricao || "";
  editDataInput.value = toISO(item.data) || getLocalTodayISO();
  editProxInput.value = toISO(item.proxima) || "";
  editDialog.showModal();
}

editDataInput.addEventListener("change", () => {
  if (editDataInput.value && INTERVALOS[editTipoSelect.value]) {
    editProxInput.value = addDaysLocalISO(
      editDataInput.value,
      INTERVALOS[editTipoSelect.value],
    );
  }
});

editTipoSelect.addEventListener("change", () => {
  if (editDataInput.value && INTERVALOS[editTipoSelect.value]) {
    editProxInput.value = addDaysLocalISO(
      editDataInput.value,
      INTERVALOS[editTipoSelect.value],
    );
  }
});

document
  .getElementById("btn-close-edit-cuidado")
  .addEventListener("click", () => editDialog.close());
document
  .getElementById("btn-cancel-edit-cuidado")
  .addEventListener("click", () => editDialog.close());

document
  .getElementById("form-edit-cuidado")
  .addEventListener("submit", async (e) => {
    e.preventDefault();
    const pet = getCurrentPet();
    const item = (pet?.cuidados || [])[state.editingCuidadoIdx];
    if (!item) return;

    item.tipo = editTipoSelect.value;
    item.descricao = editDescInput.value.trim() || item.descricao;
    item.data = editDataInput.value;
    item.proxima = editProxInput.value || "";

    editDialog.close();
    await persistPet(pet);
    showToast("Cuidado atualizado!");
  });

document.getElementById("ficha-foto-input").addEventListener("change", (e) => {
  if (!isFichaEditing) return;
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async (ev) => {
    const pet = getCurrentPet();
    if (!pet) return;
    pet.fotoUrl = ev.target.result;
    isFichaEditing = false;
    await persistPet(pet);
    showToast("Foto do pet atualizada!");
  };
  reader.readAsDataURL(file);
});

document.getElementById("form-ficha").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!isFichaEditing) return;
  const pet = getCurrentPet();
  if (!pet) return;

  pet.nome = document.getElementById("ficha-nome").value.trim() || pet.nome;
  pet.raca = document.getElementById("ficha-raca").value.trim();
  pet.dataNascimento = document.getElementById("ficha-nasc").value;
  pet.tipoPelagem = document.getElementById("ficha-pelagem").value.trim();
  pet.nomeVeterinario = document.getElementById("ficha-vet-nome").value.trim();
  pet.telefoneVeterinario = document
    .getElementById("ficha-vet-tel")
    .value.trim();
  pet.alimentacao = document.getElementById("ficha-alimentacao").value.trim();
  pet.alergias = document.getElementById("ficha-alergias").value.trim();
  pet.medicamentos = document.getElementById("ficha-medicamentos").value.trim();
  pet.comportamento = document
    .getElementById("ficha-comportamento")
    .value.trim();

  isFichaEditing = false;
  await persistPet(pet);
  showToast("Ficha salva com sucesso!");
});

const newPetDialog = document.getElementById("modal-new-pet");

document.getElementById("btn-open-new-pet").addEventListener("click", () => {
  document.getElementById("form-new-pet").reset();
  newPetDialog.showModal();
});

document
  .getElementById("btn-close-new-pet")
  .addEventListener("click", () => newPetDialog.close());
document
  .getElementById("btn-cancel-new-pet")
  .addEventListener("click", () => newPetDialog.close());

document
  .getElementById("form-new-pet")
  .addEventListener("submit", async (e) => {
    e.preventDefault();
    const nome = document.getElementById("new-pet-nome").value.trim();
    if (!nome) return;

    const raca = document.getElementById("new-pet-raca").value.trim() || "SRD";
    const dataNascimento = document.getElementById("new-pet-nasc").value;
    const file = document.getElementById("new-pet-foto").files[0];

    const finishCreate = async (fotoUrl) => {
      const novoPet = {
        nome,
        raca,
        dataNascimento,
        pesoAtual: "",
        tipoPelagem: "",
        nomeVeterinario: "",
        telefoneVeterinario: "",
        alimentacao: "",
        alergias: "",
        medicamentos: "",
        comportamento: "",
        fotoUrl: fotoUrl || AVATAR_DEFAULT,
        pesos: [],
        cuidados: [],
      };
      newPetDialog.close();
      await persistPet(novoPet);
      showToast(`${nome} cadastrado!`);
    };

    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => finishCreate(ev.target.result);
      reader.readAsDataURL(file);
    } else {
      await finishCreate(null);
    }
  });

document
  .getElementById("btn-delete-pet")
  .addEventListener("click", async () => {
    const pet = getCurrentPet();
    if (!pet) return;
    if (confirm(`Deseja excluir ${pet.nome}?`)) {
      await deletePet(pet.id);
      showToast(`${pet.nome} removido.`);
    }
  });

document.getElementById("btn-generate-vet").addEventListener("click", () => {
  const pet = getCurrentPet();
  if (!pet) return;
  const obs = document.getElementById("vet-obs").value.trim();
  const vetInfo =
    [pet.nomeVeterinario, pet.telefoneVeterinario]
      .filter(Boolean)
      .join(" • ") || "—";

  const hist =
    (pet.cuidados || []).length > 0
      ? pet.cuidados
          .map(
            (c) =>
              `- ${c.tipo} (${c.descricao}): realizado em ${formatBR(c.data)}${c.proxima ? `, próxima em ${formatBR(c.proxima)}` : ""}`,
          )
          .join("\n")
      : "- Nenhum registro prévio.";

  const report = `RELATÓRIO PRÉ-CONSULTA — ${pet.nome.toUpperCase()}
Raça: ${pet.raca || "—"} | Idade: ${calcAgeText(pet.dataNascimento)} | Peso: ${pet.pesoAtual || "—"}
Veterinário: ${vetInfo}
Alimentação: ${pet.alimentacao || "—"}
Alergias: ${pet.alergias || "Nenhuma"}
Medicamentos em uso: ${pet.medicamentos || "Nenhum"}

Queixa / Observações recentes:
${obs || "Nenhuma observação adicional informada."}

Histórico de cuidados:
${hist}`;

  document.getElementById("vet-output-box").textContent = report;
  document.getElementById("vet-output-wrapper").style.display = "block";
});

document.getElementById("btn-copy-vet").addEventListener("click", () => {
  const txt = document.getElementById("vet-output-box").textContent;
  navigator.clipboard
    .writeText(txt)
    .then(() => showToast("Relatório copiado!"));
});

document.getElementById("btn-wa-vet").addEventListener("click", () => {
  const pet = getCurrentPet();
  const txt = document.getElementById("vet-output-box").textContent;
  const digits = (pet?.telefoneVeterinario || "").replace(/\D/g, "");
  const prefix = digits.length >= 10 && !digits.startsWith("55") ? "55" : "";
  const url = digits
    ? `https://wa.me/${prefix}${digits}?text=${encodeURIComponent(txt)}`
    : `https://wa.me/?text=${encodeURIComponent(txt)}`;
  window.open(url, "_blank");
});

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

checkAuth();
document.getElementById("peso-data").value = getLocalTodayISO();
dataInput.value = getLocalTodayISO();
syncProximaOnNewCuidado();
applyFichaEditState();
if (sessionStorage.getItem("mypet_auth") === "1") loadPetsFromAPI();