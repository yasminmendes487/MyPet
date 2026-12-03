const API_URL = '/api/pets';
const FOTO_TOFFEE = '/img/Toffee.jpeg';

const INTERVALOS = {
  'Vacina': 365,
  'Vermífugo': 90,
  'Antipulgas': 30,
  'Banho': 15,
  'Tosa': 60
};

const ICONES_CUIDADO = {
  'Vacina': '💉',
  'Vermífugo': '💊',
  'Antipulgas': '🛡️',
  'Banho': '🛁',
  'Tosa': '✂️'
};

function createAvatarDataUrl(bgHex, emoji) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
    <rect width="160" height="160" rx="36" fill="${bgHex}"/>
    <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-size="72">${emoji}</text>
  </svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

const AVATAR_DEFAULT = createAvatarDataUrl('#f3e8ff', '🐕');

function getLocalTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysLocalISO(isoDate, days) {
  if (!isoDate || !days) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + Number(days));
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function parseLocalDate(isoDate) {
  if (!isoDate) return null;
  const clean = isoDate.includes('/') ? isoDate.split('/').reverse().join('-') : isoDate;
  const parts = clean.split('-');
  if (parts.length !== 3) return null;
  return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
}

function toISO(dateStr) {
  if (!dateStr) return '';
  return dateStr.includes('/') ? dateStr.split('/').reverse().join('-') : dateStr;
}

function formatBR(isoDate) {
  if (!isoDate) return '—';
  const clean = toISO(isoDate);
  const [y, m, d] = clean.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

function calcAgeText(birthISO) {
  const nasc = parseLocalDate(birthISO);
  if (!nasc) return 'Data de nascimento não informada';
  const hoje = new Date();
  let anos = hoje.getFullYear() - nasc.getFullYear();
  let meses = hoje.getMonth() - nasc.getMonth();
  if (hoje.getDate() < nasc.getDate()) meses--;
  if (meses < 0) { anos--; meses += 12; }

  if (anos < 0) return 'Recém-nascido';
  if (anos === 0 && meses === 0) return 'Menos de 1 mês';
  if (anos === 0) return `${meses} ${meses === 1 ? 'mês' : 'meses'}`;
  if (meses === 0) return `${anos} ${anos === 1 ? 'ano' : 'anos'}`;
  return `${anos} ${anos === 1 ? 'ano' : 'anos'} e ${meses} ${meses === 1 ? 'mês' : 'meses'}`;
}

function calcLifeStage(birthISO) {
  const nasc = parseLocalDate(birthISO);
  if (!nasc) return null;
  const hoje = new Date();
  let months = (hoje.getFullYear() - nasc.getFullYear()) * 12 + (hoje.getMonth() - nasc.getMonth());
  if (hoje.getDate() < nasc.getDate()) months--;

  if (months < 12) return { label: 'Filhote', bg: '#fef3c7', color: '#92400e' };
  if (months < 36) return { label: 'Jovem', bg: '#e0f2fe', color: '#075985' };
  if (months < 96) return { label: 'Adulto', bg: '#dcfce7', color: '#166534' };
  return { label: 'Sênior', bg: '#f3e8ff', color: '#6b21a8' };
}

function calcCareStatus(proximaISO) {
  if (!proximaISO) {
    return { type: 'ok', label: 'Em dia', sub: 'Concluído', pillClass: 'pill-ok' };
  }
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const prox = parseLocalDate(proximaISO);
  if (!prox) {
    return { type: 'ok', label: 'Em dia', sub: '', pillClass: 'pill-ok' };
  }
  const diffDays = Math.round((prox - hoje) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return { type: 'late', label: 'Atrasado', sub: 'Tomar o mais rápido possível', pillClass: 'pill-late' };
  }
  if (diffDays === 0) {
    return { type: 'warn', label: 'Vence hoje', sub: 'Hoje', pillClass: 'pill-warn' };
  }
  if (diffDays <= 7) {
    return { type: 'warn', label: 'Vence em breve', sub: `Em ${diffDays} ${diffDays === 1 ? 'dia' : 'dias'}`, pillClass: 'pill-warn' };
  }
  return { type: 'ok', label: 'Em dia', sub: `Em ${diffDays} dias`, pillClass: 'pill-ok' };
}

function buildSeedData() {
  const hoje = getLocalTodayISO();
  return [
    {
      id: null,
      nome: 'Toffee',
      raca: 'Shih-Tzu',
      dataNascimento: '2024-04-16',
      pesoAtual: '6,2 kg',
      tipoPelagem: 'Longa e sedosa',
      telefoneVeterinario: '(67) 99241-8830',
      alimentacao: '55g de ração específica para Shih-Tzu 2x ao dia (110g/dia)',
      alergias: 'Nenhuma',
      medicamentos: 'Nenhum',
      comportamento: 'Brincalhão, muito dócil com visitas e adora petiscos após o passeio.',
      fotoUrl: FOTO_TOFFEE,
      cuidados: [
        { tipo: 'Vacina', descricao: 'V10 (Reforço anual)', data: addDaysLocalISO(hoje, -112), proxima: addDaysLocalISO(hoje, 253) },
        { tipo: 'Vacina', descricao: 'Antirrábica (Reforço anual)', data: addDaysLocalISO(hoje, -112), proxima: addDaysLocalISO(hoje, 253) },
        { tipo: 'Vermífugo', descricao: 'Drontal Plus (Dose trimestral)', data: addDaysLocalISO(hoje, -100), proxima: addDaysLocalISO(hoje, -10) },
        { tipo: 'Antipulgas', descricao: 'NexGard (4 a 10 kg)', data: addDaysLocalISO(hoje, -25), proxima: addDaysLocalISO(hoje, 5) },
        { tipo: 'Banho', descricao: 'Banho completo + hidratação', data: addDaysLocalISO(hoje, -5), proxima: addDaysLocalISO(hoje, 10) }
      ]
    }
  ];
}

let state = {
  pets: [],
  selectedPetId: null,
  statusFilter: null,
  catFilter: 'Todos',
  editingCuidadoIdx: null
};

async function loadPetsFromAPI() {
  try {
    const res = await fetch(API_URL);
    if (!res.ok) throw new Error('Falha na API');
    const data = await res.json();
    if (Array.isArray(data) && data.length > 0) {
      state.pets = data;
    } else {
      state.pets = buildSeedData();
    }
  } catch (err) {
    console.warn('Usando dados locais:', err);
    state.pets = buildSeedData();
  }

  if (!state.selectedPetId || !state.pets.some(p => p.id === state.selectedPetId)) {
    state.selectedPetId = state.pets[0]?.id ?? null;
  }
  renderAll();
}

async function persistPet(pet) {
  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(pet)
    });
    if (res.ok) {
      const saved = await res.json();
      state.selectedPetId = saved.id;
      await loadPetsFromAPI();
      return;
    }
  } catch (err) {
    console.error('Erro ao salvar no servidor:', err);
  }
  renderAll();
}

async function deletePet(id) {
  if (id != null) {
    try {
      await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
    } catch (_) {}
  }
  state.pets = state.pets.filter(p => p.id !== id);
  state.selectedPetId = state.pets[0]?.id ?? null;
  await loadPetsFromAPI();
}

function getCurrentPet() {
  return state.pets.find(p => p.id === state.selectedPetId) || state.pets[0] || null;
}

function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.remove('show'), 2400);
}

document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.tab;
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b === btn));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === `tab-${tab}`));
  });
});

function renderAll() {
  renderPetsStrip();
  const pet = getCurrentPet();
  if (!pet) return;

  renderHero(pet);
  renderCuidados(pet);
  renderFicha(pet);
  renderResumo(pet);
}

function renderPetsStrip() {
  const strip = document.getElementById('pets-strip');
  strip.innerHTML = state.pets.map(pet => `
    <button type="button" class="pet-pill ${pet.id === state.selectedPetId ? 'active' : ''}" data-pet-id="${pet.id}">
      <img src="${pet.fotoUrl || FOTO_TOFFEE}" onerror="this.src='${AVATAR_DEFAULT}'" alt="${escapeHtml(pet.nome)}" />
      <span>${escapeHtml(pet.nome)}</span>
    </button>
  `).join('');

  strip.querySelectorAll('.pet-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.petId;
      state.selectedPetId = val === 'null' ? null : Number(val);
      state.statusFilter = null;
      state.catFilter = 'Todos';
      document.getElementById('vet-output-wrapper').style.display = 'none';
      renderAll();
    });
  });
}

function renderHero(pet) {
  const heroAvatar = document.getElementById('hero-avatar');
  heroAvatar.onerror = () => { heroAvatar.src = AVATAR_DEFAULT; };
  heroAvatar.src = pet.fotoUrl || FOTO_TOFFEE;

  document.getElementById('hero-raca').textContent = pet.raca || 'SRD';
  document.getElementById('hero-nome').textContent = pet.nome;
  document.getElementById('hero-idade').textContent = calcAgeText(pet.dataNascimento);

  const faseEl = document.getElementById('hero-fase');
  const stage = calcLifeStage(pet.dataNascimento);
  if (stage) {
    faseEl.style.display = 'inline-block';
    faseEl.style.background = stage.bg;
    faseEl.style.color = stage.color;
    faseEl.textContent = stage.label;
  } else {
    faseEl.style.display = 'none';
  }

  let okCount = 0, warnCount = 0, lateCount = 0;
  (pet.cuidados || []).forEach(c => {
    const st = calcCareStatus(c.proxima);
    if (st.type === 'ok') okCount++;
    else if (st.type === 'warn') warnCount++;
    else if (st.type === 'late') lateCount++;
  });

  const btnOk = document.getElementById('filter-ok');
  const btnWarn = document.getElementById('filter-warn');
  const btnLate = document.getElementById('filter-late');

  btnOk.textContent = `✓ ${okCount} Em dia`;
  btnWarn.textContent = `⏳ ${warnCount} Vence em breve`;
  btnLate.textContent = `🚨 ${lateCount} Atrasado`;

  [btnOk, btnWarn, btnLate].forEach(b => {
    b.classList.toggle('selected', state.statusFilter === b.dataset.status);
  });
}

function renderCuidados(pet) {
  const listEl = document.getElementById('cuidados-list');
  const allCuidados = pet.cuidados || [];

  document.querySelectorAll('.cat-pill').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.cat === state.catFilter);
  });

  const hasActiveFilter = Boolean(state.statusFilter) || state.catFilter !== 'Todos';
  document.getElementById('btn-clear-filters').style.display = hasActiveFilter ? 'inline-flex' : 'none';

  const enriched = allCuidados.map((c, idx) => ({
    cuidado: c,
    idx,
    status: calcCareStatus(c.proxima)
  }));

  let filtered = enriched;
  if (state.statusFilter) {
    filtered = filtered.filter(x => x.status.type === state.statusFilter);
  }
  if (state.catFilter !== 'Todos') {
    filtered = filtered.filter(x => x.cuidado.tipo === state.catFilter);
  }

  const priority = { late: 0, warn: 1, ok: 2 };
  filtered.sort((a, b) => {
    if (priority[a.status.type] !== priority[b.status.type]) {
      return priority[a.status.type] - priority[b.status.type];
    }
    return (a.cuidado.proxima || '9999-12-31').localeCompare(b.cuidado.proxima || '9999-12-31');
  });

  if (filtered.length === 0) {
    listEl.innerHTML = `
      <div class="empty-state">
        <p>Nenhum cuidado encontrado com os filtros atuais.</p>
      </div>`;
    return;
  }

  listEl.innerHTML = filtered.map(({ cuidado: c, idx, status: st }) => {
    const icon = ICONES_CUIDADO[c.tipo] || '🐾';
    let dataDetail = `<span>Realizada em ${formatBR(c.data)}</span>`;

    if (st.type === 'late') {
      dataDetail += `<span class="late-alert-text">🚨 Atrasado — tomar o mais rápido possível</span>`;
    } else if (c.proxima) {
      dataDetail += `<span>•</span><span>Próxima em ${formatBR(c.proxima)}</span>`;
    }

    return `
      <article class="cuidado-row status-${st.type}">
        <div class="cuidado-main">
          <div class="cuidado-icon">${icon}</div>
          <div>
            <div class="cuidado-title">${escapeHtml(c.tipo)} — ${escapeHtml(c.descricao)}</div>
            <div class="cuidado-sub">${dataDetail}</div>
          </div>
        </div>

        <div class="cuidado-row-right">
          <div>
            <span class="badge-status ${st.pillClass}">${st.label}</span>
            ${st.sub ? `<div class="prazo-caption">${st.sub}</div>` : ''}
          </div>
          <button type="button" class="btn btn-secondary btn-renew" data-idx="${idx}">Atualizar data</button>
          <button type="button" class="btn-danger-ghost btn-del-cuidado" data-idx="${idx}" title="Excluir registro">✕</button>
        </div>
      </article>
    `;
  }).join('');

  listEl.querySelectorAll('.btn-renew').forEach(btn => {
    btn.addEventListener('click', () => openEditCuidadoModal(Number(btn.dataset.idx)));
  });

  listEl.querySelectorAll('.btn-del-cuidado').forEach(btn => {
    btn.addEventListener('click', async () => {
      const idx = Number(btn.dataset.idx);
      pet.cuidados.splice(idx, 1);
      await persistPet(pet);
      showToast('Registro removido.');
    });
  });
}

function renderFicha(pet) {
  document.getElementById('ficha-nome').value = pet.nome || '';
  document.getElementById('ficha-raca').value = pet.raca || '';
  document.getElementById('ficha-nasc').value = toISO(pet.dataNascimento) || '';
  document.getElementById('ficha-idade').value = pet.dataNascimento ? calcAgeText(pet.dataNascimento) : '';
  document.getElementById('ficha-peso').value = pet.pesoAtual || '';
  document.getElementById('ficha-pelagem').value = pet.tipoPelagem || '';
  document.getElementById('ficha-vet-tel').value = pet.telefoneVeterinario || '';
  document.getElementById('ficha-alimentacao').value = pet.alimentacao || '';
  document.getElementById('ficha-alergias').value = pet.alergias || '';
  document.getElementById('ficha-medicamentos').value = pet.medicamentos || '';
  document.getElementById('ficha-comportamento').value = pet.comportamento || '';

  const fichaPreview = document.getElementById('ficha-foto-preview');
  fichaPreview.onerror = () => { fichaPreview.src = AVATAR_DEFAULT; };
  fichaPreview.src = pet.fotoUrl || FOTO_TOFFEE;
}

function renderResumo(pet) {
  const cuidados = pet.cuidados || [];
  const linhasCuidados = cuidados.length > 0
    ? cuidados.map(c => {
        const st = calcCareStatus(c.proxima);
        let proxInfo = 'concluído';
        if (st.type === 'late') {
          proxInfo = 'ATRASADO (tomar o mais rápido possível)';
        } else if (c.proxima) {
          proxInfo = `próxima em ${formatBR(c.proxima)}`;
        }
        return `• ${c.tipo} (${c.descricao}): ${proxInfo}`;
      }).join('\n')
    : '• Nenhum cuidado registrado.';

  const texto =
`🐾 *RESUMO DO PET — ${pet.nome.toUpperCase()}*
• *Raça:* ${pet.raca || '—'}
• *Idade:* ${calcAgeText(pet.dataNascimento)}
• *Peso:* ${pet.pesoAtual || '—'}
• *Pelagem:* ${pet.tipoPelagem || '—'}
• *Alimentação:* ${pet.alimentacao || '—'}
• *Alergias:* ${pet.alergias || 'Nenhuma'}
• *Medicamentos:* ${pet.medicamentos || 'Nenhum'}
• *Veterinário:* ${pet.telefoneVeterinario || '—'}

📅 *CUIDADOS:*
${linhasCuidados}`;

  document.getElementById('resumo-box').textContent = texto;
}

document.querySelectorAll('.status-pill').forEach(btn => {
  btn.addEventListener('click', () => {
    const val = btn.dataset.status;
    state.statusFilter = state.statusFilter === val ? null : val;
    document.querySelector('.tab-btn[data-tab="cuidados"]').click();
    renderAll();
  });
});

document.querySelectorAll('.cat-pill').forEach(btn => {
  btn.addEventListener('click', () => {
    state.catFilter = btn.dataset.cat;
    renderAll();
  });
});

document.getElementById('btn-clear-filters').addEventListener('click', () => {
  state.statusFilter = null;
  state.catFilter = 'Todos';
  renderAll();
});

const tipoSelect = document.getElementById('cuidado-tipo');
const dataInput = document.getElementById('cuidado-data');
const proxInput = document.getElementById('cuidado-proxima');

function syncProximaOnNewCuidado() {
  const dias = INTERVALOS[tipoSelect.value];
  if (dataInput.value && dias) {
    proxInput.value = addDaysLocalISO(dataInput.value, dias);
  }
}

tipoSelect.addEventListener('change', syncProximaOnNewCuidado);
dataInput.addEventListener('change', syncProximaOnNewCuidado);

document.getElementById('form-novo-cuidado').addEventListener('submit', async (e) => {
  e.preventDefault();
  const pet = getCurrentPet();
  if (!pet) return;

  const tipo = tipoSelect.value;
  const descricao = document.getElementById('cuidado-desc').value.trim();
  const dataReal = dataInput.value;
  const proxima = proxInput.value || '';

  if (!descricao || !dataReal) return;

  if (!pet.cuidados) pet.cuidados = [];
  pet.cuidados.unshift({
    tipo,
    descricao,
    data: dataReal,
    proxima
  });

  await persistPet(pet);
  document.getElementById('cuidado-desc').value = '';
  dataInput.value = getLocalTodayISO();
  syncProximaOnNewCuidado();
  showToast('Cuidado registrado na data informada!');
});

const editDialog = document.getElementById('modal-edit-cuidado');
const editDescInput = document.getElementById('edit-cuidado-desc');
const editDataInput = document.getElementById('edit-cuidado-data');
const editProxInput = document.getElementById('edit-cuidado-proxima');

function openEditCuidadoModal(idx) {
  const pet = getCurrentPet();
  const item = (pet?.cuidados || [])[idx];
  if (!item) return;

  state.editingCuidadoIdx = idx;
  document.getElementById('edit-cuidado-titulo').textContent = `${item.tipo} — Atualizar datas`;
  editDescInput.value = item.descricao || '';
  editDataInput.value = toISO(item.data) || getLocalTodayISO();
  editProxInput.value = toISO(item.proxima) || '';
  editDialog.showModal();
}

document.getElementById('btn-fill-today-modal').addEventListener('click', () => {
  const pet = getCurrentPet();
  const item = (pet?.cuidados || [])[state.editingCuidadoIdx];
  const hoje = getLocalTodayISO();
  editDataInput.value = hoje;
  if (item && INTERVALOS[item.tipo]) {
    editProxInput.value = addDaysLocalISO(hoje, INTERVALOS[item.tipo]);
  }
});

document.getElementById('btn-close-edit-cuidado').addEventListener('click', () => editDialog.close());
document.getElementById('btn-cancel-edit-cuidado').addEventListener('click', () => editDialog.close());

document.getElementById('form-edit-cuidado').addEventListener('submit', async (e) => {
  e.preventDefault();
  const pet = getCurrentPet();
  const item = (pet?.cuidados || [])[state.editingCuidadoIdx];
  if (!item) return;

  item.descricao = editDescInput.value.trim() || item.descricao;
  item.data = editDataInput.value;
  item.proxima = editProxInput.value || '';

  editDialog.close();
  await persistPet(pet);
  showToast('Datas atualizadas!');
});

document.getElementById('ficha-nasc').addEventListener('change', (e) => {
  document.getElementById('ficha-idade').value = e.target.value ? calcAgeText(e.target.value) : '';
});

document.getElementById('ficha-foto-input').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async (ev) => {
    const pet = getCurrentPet();
    if (!pet) return;
    pet.fotoUrl = ev.target.result;
    await persistPet(pet);
    showToast('Foto do pet atualizada!');
  };
  reader.readAsDataURL(file);
});

document.getElementById('form-ficha').addEventListener('submit', async (e) => {
  e.preventDefault();
  const pet = getCurrentPet();
  if (!pet) return;

  pet.nome = document.getElementById('ficha-nome').value.trim() || pet.nome;
  pet.raca = document.getElementById('ficha-raca').value.trim();
  pet.dataNascimento = document.getElementById('ficha-nasc').value;
  pet.pesoAtual = document.getElementById('ficha-peso').value.trim();
  pet.tipoPelagem = document.getElementById('ficha-pelagem').value.trim();
  pet.telefoneVeterinario = document.getElementById('ficha-vet-tel').value.trim();
  pet.alimentacao = document.getElementById('ficha-alimentacao').value.trim();
  pet.alergias = document.getElementById('ficha-alergias').value.trim();
  pet.medicamentos = document.getElementById('ficha-medicamentos').value.trim();
  pet.comportamento = document.getElementById('ficha-comportamento').value.trim();

  await persistPet(pet);
  showToast('Ficha salva com sucesso!');
});

const newPetDialog = document.getElementById('modal-new-pet');

document.getElementById('btn-open-new-pet').addEventListener('click', () => {
  document.getElementById('form-new-pet').reset();
  newPetDialog.showModal();
});

document.getElementById('btn-close-new-pet').addEventListener('click', () => newPetDialog.close());
document.getElementById('btn-cancel-new-pet').addEventListener('click', () => newPetDialog.close());

document.getElementById('form-new-pet').addEventListener('submit', async (e) => {
  e.preventDefault();
  const nome = document.getElementById('new-pet-nome').value.trim();
  if (!nome) return;

  const raca = document.getElementById('new-pet-raca').value.trim() || 'SRD';
  const dataNascimento = document.getElementById('new-pet-nasc').value;
  const file = document.getElementById('new-pet-foto').files[0];

  const finishCreate = async (fotoUrl) => {
    const novoPet = {
      nome,
      raca,
      dataNascimento,
      pesoAtual: '',
      tipoPelagem: '',
      telefoneVeterinario: '',
      alimentacao: '',
      alergias: '',
      medicamentos: '',
      comportamento: '',
      fotoUrl: fotoUrl || AVATAR_DEFAULT,
      cuidados: []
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

document.getElementById('btn-delete-pet').addEventListener('click', async () => {
  if (state.pets.length <= 1) {
    showToast('Mantenha ao menos um pet cadastrado.');
    return;
  }
  const pet = getCurrentPet();
  if (!pet) return;
  if (confirm(`Deseja excluir ${pet.nome}?`)) {
    await deletePet(pet.id);
    showToast(`${pet.nome} removido.`);
  }
});

document.getElementById('btn-copy-resumo').addEventListener('click', () => {
  const txt = document.getElementById('resumo-box').textContent;
  navigator.clipboard.writeText(txt).then(() => showToast('Resumo copiado para o WhatsApp!'));
});

document.getElementById('btn-generate-vet').addEventListener('click', () => {
  const pet = getCurrentPet();
  if (!pet) return;
  const obs = document.getElementById('vet-obs').value.trim();

  const hist = (pet.cuidados || []).length > 0
    ? pet.cuidados.map(c => `- ${c.tipo} (${c.descricao}): realizado em ${formatBR(c.data)}${c.proxima ? `, próxima em ${formatBR(c.proxima)}` : ''}`).join('\n')
    : '- Nenhum registro prévio.';

  const report =
`RELATÓRIO PRÉ-CONSULTA — ${pet.nome.toUpperCase()}
Raça: ${pet.raca || '—'} | Idade: ${calcAgeText(pet.dataNascimento)} | Peso: ${pet.pesoAtual || '—'}
Veterinário: ${pet.telefoneVeterinario || '—'}
Alimentação: ${pet.alimentacao || '—'}
Alergias: ${pet.alergias || 'Nenhuma'}
Medicamentos em uso: ${pet.medicamentos || 'Nenhum'}

Queixa / Observações recentes:
${obs || 'Nenhuma observação adicional informada.'}

Histórico de cuidados:
${hist}`;

  document.getElementById('vet-output-box').textContent = report;
  document.getElementById('vet-output-wrapper').style.display = 'block';
});

document.getElementById('btn-copy-vet').addEventListener('click', () => {
  const txt = document.getElementById('vet-output-box').textContent;
  navigator.clipboard.writeText(txt).then(() => showToast('Relatório copiado!'));
});

document.getElementById('btn-wa-vet').addEventListener('click', () => {
  const pet = getCurrentPet();
  const txt = document.getElementById('vet-output-box').textContent;
  const digits = (pet?.telefoneVeterinario || '').replace(/\D/g, '');
  const prefix = digits.length >= 10 && !digits.startsWith('55') ? '55' : '';
  const url = digits
    ? `https://wa.me/${prefix}${digits}?text=${encodeURIComponent(txt)}`
    : `https://wa.me/?text=${encodeURIComponent(txt)}`;
  window.open(url, '_blank');
});

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

dataInput.value = getLocalTodayISO();
syncProximaOnNewCuidado();
loadPetsFromAPI();