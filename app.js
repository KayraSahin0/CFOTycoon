// CFO Tycoon - app.js
// Handles game state, UI rendering, and mode-specific logic.

const GAME = {
  mode: null,
  difficulty: null,
  turn: 0,
  multiplier: 1,
  score: 0,
  helpUsed: false,
  companyName: null,
  ledger: {},
  journalDraft: [],
  scenario: null,
  accountState: null,
  manualReports: {
    assetsCurrent: '',
    assetsNonCurrent: '',
    liabilitiesShort: '',
    liabilitiesLong: '',
    equity: '',
    revenue: '',
    expense: '',
    netIncome: '',
  },
  reportsSnapshot: null,
  title: 'Startup',
  safe: true,
};

const ui = {};

document.addEventListener('DOMContentLoaded', () => {
  cacheDom();
  populateAccountOptions();
  wireEvents();
  bootGame();
});

function cacheDom() {
  ui.modeBadge = document.getElementById('modeBadge');
  ui.titleBadge = document.getElementById('titleBadge');
  ui.companyNameBadge = document.getElementById('companyNameBadge');
  ui.turnBadge = document.getElementById('turnBadge');
  ui.multiplierBadge = document.getElementById('multiplierBadge');
  ui.scoreBadge = document.getElementById('scoreBadge');
  ui.scenarioTitle = document.getElementById('scenarioTitle');
  ui.scenarioDesc = document.getElementById('scenarioDesc');
  ui.hintList = document.getElementById('hintList');
  ui.accountSelect = document.getElementById('accountSelect');
  ui.debitCreditSelect = document.getElementById('debitCreditSelect');
  ui.amountInput = document.getElementById('entryAmount');
  ui.addLineBtn = document.getElementById('addEntryBtn');
  ui.helpBtn = document.getElementById('helpBtn');
  ui.howToPlayBtn = document.getElementById('howToPlayBtn');
  ui.journalPreview = document.getElementById('journalPreview');
  ui.saveBtn = document.getElementById('saveJournalBtn');
  ui.clearBtn = document.getElementById('clearJournalBtn');
  ui.ledgerGrid = document.getElementById('ledgerGrid');
  ui.assetsPanel = document.getElementById('assetsPanel');
  ui.liabilitiesPanel = document.getElementById('liabilitiesPanel');
  ui.incomePanel = document.getElementById('incomePanel');
  ui.verifyBtn = document.getElementById('verifyReportsBtn');
}

function populateAccountOptions() {
  const fragment = document.createDocumentFragment();

  ACCOUNT_PLAN.forEach((account) => {
    const option = document.createElement('option');
    option.value = account.code;
    option.textContent = `${account.code} - ${account.name}`;
    fragment.appendChild(option);
  });

  ui.accountSelect.appendChild(fragment);
}

function wireEvents() {
  ui.addLineBtn.addEventListener('click', handleAddDraftLine);
  ui.saveBtn.addEventListener('click', handleSaveJournal);
  ui.clearBtn.addEventListener('click', handleClearJournal);
  ui.verifyBtn.addEventListener('click', verifyManualReports);
  ui.helpBtn.addEventListener('click', handleHelp);
  ui.howToPlayBtn.addEventListener('click', showHowToPlay);
}

async function bootGame() {
  const { value: mode } = await Swal.fire({
    title: 'Mod Seçimi',
    text: 'Nasıl oynamak istersin?',
    input: 'radio',
    inputOptions: {
      sandbox: 'Serbest Mod (Sandbox)',
      career: 'Kariyer Modu',
    },
    inputValidator: (value) => (!value ? 'Lütfen bir mod seç.' : null),
    confirmButtonText: 'Devam',
  });

  if (!mode) return bootGame();

  let difficulty = 'sandbox';
  let companyName = null;
  
  if (mode === 'career') {
    const { value: diff } = await Swal.fire({
      title: 'Zorluk Seçimi',
      input: 'radio',
      inputOptions: {
        easy: 'Kolay (Stajyer)',
        hard: 'Zor (CFO)',
      },
      inputValidator: (value) => (!value ? 'Lütfen bir zorluk seç.' : null),
      confirmButtonText: 'Devam',
    });
    if (!diff) return bootGame();
    difficulty = diff;

    // Şirket ismi sor
    const { value: name } = await Swal.fire({
      title: 'Şirket İsmi',
      text: 'Şirketinize bir isim verin (isteğe bağlı)',
      input: 'text',
      inputPlaceholder: 'Örn: ABC A.Ş.',
      inputValidator: (value) => {
        if (value && value.trim().length > 30) {
          return 'Şirket ismi en fazla 30 karakter olabilir.';
        }
        return null;
      },
      showCancelButton: true,
      cancelButtonText: 'Atla',
      confirmButtonText: 'Devam',
    });
    
    if (name && name.trim()) {
      companyName = name.trim();
    }
  }

  initializeGameState(mode, difficulty, companyName);
}

function initializeGameState(mode, difficulty, companyName = null) {
  GAME.mode = mode;
  GAME.difficulty = difficulty;
  GAME.turn = 0;
  GAME.multiplier = 1;
  GAME.score = 0;
  GAME.helpUsed = false;
  GAME.companyName = companyName;
  GAME.ledger = {};
  GAME.journalDraft = [];
  GAME.accountState = createAccountState();
  GAME.manualReports = {
    assetsCurrent: '',
    assetsNonCurrent: '',
    liabilitiesShort: '',
    liabilitiesLong: '',
    equity: '',
    revenue: '',
    expense: '',
    netIncome: '',
  };
  GAME.reportsSnapshot = null;
  GAME.title = 'Startup';
  GAME.safe = mode === 'sandbox';

  if (mode === 'sandbox') {
    seedOpeningBalance(50000);
  }

  GAME.scenario = ScenarioEngine.getScenario(GAME.turn, GAME.multiplier);
  updateUI();
}

function seedOpeningBalance(amount) {
  const entry = { debit: '100', credit: '500', amount };
  GAME.ledger = {};
  GAME.journalDraft = [];
  applyEntry(entry);
}

function handleAddDraftLine() {
  const account = ui.accountSelect.value;
  const debitCredit = ui.debitCreditSelect.value;
  const amount = Number(ui.amountInput.value);

  if (!account) {
    Swal.fire('Hesap seçimi gerekli', 'Lütfen bir hesap seç.', 'warning');
    return;
  }
  if (!debitCredit || debitCredit === 'none') {
    Swal.fire('Borç/Alacak seçimi gerekli', 'Lütfen Borç veya Alacak seç.', 'warning');
    return;
  }
  if (!amount || amount <= 0) {
    Swal.fire('Tutar gerekli', 'Pozitif bir tutar girmelisin.', 'warning');
    return;
  }

  // Eşleşen bir kayıt bul (aynı tutar, ters yön, eksik taraf)
  let matched = false;
  for (let i = 0; i < GAME.journalDraft.length; i++) {
    const line = GAME.journalDraft[i];
    // Aynı tutar ve eksik taraf varsa eşleştir
    if (Math.abs(line.amount - amount) < 0.01) {
      if (debitCredit === 'debit' && !line.debit && line.credit && line.credit !== account) {
        line.debit = account;
        matched = true;
        break;
      } else if (debitCredit === 'credit' && !line.credit && line.debit && line.debit !== account) {
        line.credit = account;
        matched = true;
        break;
      }
    }
  }

  if (!matched) {
    // Yeni kayıt oluştur
    if (debitCredit === 'debit') {
      GAME.journalDraft.push({ debit: account, credit: null, amount });
    } else {
      GAME.journalDraft.push({ debit: null, credit: account, amount });
    }
  }

  ui.amountInput.value = '';
  ui.accountSelect.value = '';
  ui.debitCreditSelect.value = 'none';
  renderDraftPreview();
}

function handleSaveJournal() {
  if (!GAME.journalDraft.length) {
    Swal.fire('Boş fiş', 'Önce kayıt eklemelisin.', 'info');
    return;
  }

  // Eksik borç/alacak kontrolü
  const incomplete = GAME.journalDraft.some(line => !line.debit || !line.credit);
  if (incomplete) {
    Swal.fire('Eksik kayıt', 'Tüm kayıtların hem borç hem alacak tarafı dolu olmalı.', 'warning');
    return;
  }

  // Borç/Alacak eşitliği kontrolü
  const totalDebit = GAME.journalDraft.reduce((sum, line) => sum + (line.debit ? line.amount : 0), 0);
  const totalCredit = GAME.journalDraft.reduce((sum, line) => sum + (line.credit ? line.amount : 0), 0);
  if (Math.abs(totalDebit - totalCredit) > 0.01) {
    Swal.fire('Eşitsizlik', `Toplam borç: ${totalDebit.toLocaleString('tr-TR')} TL, Toplam alacak: ${totalCredit.toLocaleString('tr-TR')} TL. Eşit olmalılar!`, 'error');
    return;
  }

  GAME.journalDraft.forEach(applyEntry);
  
  // Puan hesaplama (yardım kullanılmadıysa)
  if (!GAME.helpUsed) {
    const baseScore = GAME.journalDraft.length * 100;
    GAME.score += baseScore;
  } else {
    GAME.helpUsed = false; // Sıfırla bir sonraki tur için
  }

  GAME.journalDraft = [];
  renderDraftPreview();

  GAME.turn += 1;
  GAME.multiplier = 1 + Math.floor(GAME.turn / 5);
  GAME.scenario = ScenarioEngine.getScenario(GAME.turn, GAME.multiplier);

  evaluateCompanyStage();
  updateUI();

  if (!GAME.safe && getCashBalance() < -50000) {
    const companyName = GAME.companyName;
    Swal.fire('Oyun Bitti', `Kasa -50.000 TL altına düştü. Final Puanın: ${GAME.score.toLocaleString('tr-TR')}`, 'error');
    initializeGameState(GAME.mode, GAME.difficulty, companyName);
  }
}

function handleClearJournal() {
  GAME.journalDraft = [];
  renderDraftPreview();
}

function applyEntry(entry) {
  const { debit, credit, amount } = entry;

  if (!GAME.ledger[debit]) {
    GAME.ledger[debit] = { code: debit, name: GAME.accountState[debit].name, debits: [], credits: [], balance: 0 };
  }
  if (!GAME.ledger[credit]) {
    GAME.ledger[credit] = { code: credit, name: GAME.accountState[credit].name, debits: [], credits: [], balance: 0 };
  }

  GAME.ledger[debit].debits.push(amount);
  GAME.ledger[debit].balance += amount;

  GAME.ledger[credit].credits.push(amount);
  GAME.ledger[credit].balance -= amount;

  GAME.accountState[debit].balance += amount;
  GAME.accountState[credit].balance -= amount;
}

function renderDraftPreview() {
  ui.journalPreview.innerHTML = '';
  if (!GAME.journalDraft.length) {
    ui.journalPreview.innerHTML = '<p class="text-slate-400 text-sm">Henüz satır yok.</p>';
    return;
  }

  const totalDebit = GAME.journalDraft.reduce((sum, line) => sum + (line.debit ? line.amount : 0), 0);
  const totalCredit = GAME.journalDraft.reduce((sum, line) => sum + (line.credit ? line.amount : 0), 0);
  const isBalanced = Math.abs(totalDebit - totalCredit) < 0.01;

  GAME.journalDraft.forEach((line, index) => {
    const row = document.createElement('div');
    row.className = 'flex items-center justify-between bg-white/5 rounded-xl px-3 py-2 text-sm mb-2';
    const debitText = line.debit ? `${GAME.accountState[line.debit]?.name || line.debit}` : '<span class="text-slate-500">[Borç bekleniyor]</span>';
    const creditText = line.credit ? `${GAME.accountState[line.credit]?.name || line.credit}` : '<span class="text-slate-500">[Alacak bekleniyor]</span>';
    row.innerHTML = `
      <div class="flex-1">
        <div class="text-emerald-400">${debitText}</div>
        <div class="text-blue-400">${creditText}</div>
        <div class="text-xs text-slate-300 mt-1">${line.amount.toLocaleString('tr-TR')} TL</div>
      </div>
      <button data-index="${index}" class="text-red-400 hover:text-red-200 text-xs ml-2">Sil</button>
    `;
    row.querySelector('button').addEventListener('click', () => {
      GAME.journalDraft.splice(index, 1);
      renderDraftPreview();
    });
    ui.journalPreview.appendChild(row);
  });

  // Toplam gösterimi
  const totalRow = document.createElement('div');
  totalRow.className = `mt-3 pt-3 border-t border-white/10 text-sm ${isBalanced ? 'text-emerald-400' : 'text-red-400'}`;
  totalRow.innerHTML = `
    <div class="flex justify-between">
      <span>Toplam Borç:</span>
      <span class="font-semibold">${totalDebit.toLocaleString('tr-TR')} TL</span>
    </div>
    <div class="flex justify-between">
      <span>Toplam Alacak:</span>
      <span class="font-semibold">${totalCredit.toLocaleString('tr-TR')} TL</span>
    </div>
    ${!isBalanced ? '<div class="text-xs mt-1 text-red-400">⚠ Eşitsizlik var!</div>' : '<div class="text-xs mt-1 text-emerald-400">✓ Dengeli</div>'}
  `;
  ui.journalPreview.appendChild(totalRow);
}

function buildLedgerCards() {
  ui.ledgerGrid.innerHTML = '';
  const accounts = Object.values(GAME.ledger).filter(
    (acc) => acc.debits.length || acc.credits.length,
  );

  if (!accounts.length) {
    ui.ledgerGrid.innerHTML = '<p class="text-slate-400 text-sm">Henüz hareket yok.</p>';
    return;
  }

  accounts.forEach((acc) => {
    const card = document.createElement('div');
    card.className = 'bg-white rounded-2xl shadow-lg p-4 flex flex-col gap-2';

    const debitTotal = acc.debits.reduce((sum, x) => sum + x, 0);
    const creditTotal = acc.credits.reduce((sum, x) => sum + x, 0);

    card.innerHTML = `
      <div class="flex items-center justify-between">
        <div>
          <p class="text-xs uppercase text-slate-400">${acc.code}</p>
          <h3 class="font-semibold text-slate-800">${acc.name}</h3>
        </div>
        <span class="text-xs font-mono text-slate-500">${acc.balance.toLocaleString('tr-TR')} TL</span>
      </div>
      <div class="grid grid-cols-2 gap-4 text-sm">
        <div>
          <p class="text-slate-400 text-xs mb-1">Borç</p>
          <p class="font-semibold text-emerald-600">${debitTotal.toLocaleString('tr-TR')} TL</p>
        </div>
        <div>
          <p class="text-slate-400 text-xs mb-1">Alacak</p>
          <p class="font-semibold text-blue-600">${creditTotal.toLocaleString('tr-TR')} TL</p>
        </div>
      </div>
    `;
    ui.ledgerGrid.appendChild(card);
  });
}

function computeReports() {
  const totals = {
    assetsCurrent: 0,
    assetsNonCurrent: 0,
    liabilitiesShort: 0,
    liabilitiesLong: 0,
    equity: 0,
    revenue: 0,
    expense: 0,
  };

  Object.values(GAME.accountState).forEach((account) => {
    const balance = account.balance;
    switch (account.group) {
      case 'assets-current':
        totals.assetsCurrent += balance;
        break;
      case 'assets-noncurrent':
        totals.assetsNonCurrent += balance;
        break;
      case 'liab-short':
        totals.liabilitiesShort += -balance;
        break;
      case 'liab-long':
        totals.liabilitiesLong += -balance;
        break;
      case 'equity':
        totals.equity += -balance;
        break;
      case 'income-revenue':
        totals.revenue += -balance;
        break;
      case 'income-expense':
        totals.expense += balance;
        break;
      default:
        break;
    }
  });

  const netIncome = totals.revenue - totals.expense;
  return { ...totals, netIncome };
}

function renderReports() {
  const totals = computeReports();
  GAME.reportsSnapshot = totals;

  ui.assetsPanel.innerHTML = buildReportMarkup([
    { label: 'Dönen Varlıklar', key: 'assetsCurrent' },
    { label: 'Duran Varlıklar', key: 'assetsNonCurrent' },
  ], totals);

  ui.liabilitiesPanel.innerHTML = buildReportMarkup([
    { label: 'Kısa Vadeli Borçlar', key: 'liabilitiesShort' },
    { label: 'Uzun Vadeli Borçlar', key: 'liabilitiesLong' },
    { label: 'Özkaynaklar', key: 'equity' },
  ], totals);

  ui.incomePanel.innerHTML = buildReportMarkup([
    { label: 'Gelirler', key: 'revenue' },
    { label: 'Giderler', key: 'expense' },
    { label: 'Net Kar', key: 'netIncome' },
  ], totals);
}

function buildReportMarkup(fields, totals) {
  return fields
    .map((field) => {
      if (GAME.mode === 'career' && GAME.difficulty === 'hard') {
        const value = GAME.manualReports[field.key] ?? '';
        return `
          <label class="flex flex-col text-xs uppercase text-slate-300 gap-1">
            ${field.label}
            <input
              data-report="${field.key}"
              type="number"
              class="report-input text-slate-900"
              value="${value}"
              placeholder="Sayı gir"
            />
          </label>
        `;
      }
      return `
        <div class="flex flex-col">
          <span class="text-xs uppercase text-slate-300">${field.label}</span>
          <span class="text-lg font-semibold text-white">${formatAmount(totals[field.key])}</span>
        </div>
      `;
    })
    .join('');
}

function verifyManualReports() {
  if (!(GAME.mode === 'career' && GAME.difficulty === 'hard')) {
    Swal.fire('Gerekli değil', 'Bu buton yalnızca CFO modunda aktif.', 'info');
    return;
  }

  const inputs = document.querySelectorAll('[data-report]');
  inputs.forEach((input) => {
    GAME.manualReports[input.dataset.report] = input.value;
  });

  const real = GAME.reportsSnapshot || computeReports();
  const tolerance = 0.01;
  const failed = [];

  Object.keys(GAME.manualReports).forEach((key) => {
    const reported = Number(GAME.manualReports[key]);
    const actual = Number(real[key] || 0);
    if (!Number.isFinite(reported)) {
      failed.push(key);
      return;
    }
    const delta = Math.abs(reported - actual);
    const allowed = Math.max(Math.abs(actual) * tolerance, 100);
    if (delta > allowed) {
      failed.push(key);
    }
  });

  if (failed.length) {
    Swal.fire('Hatalı Rapor', `Şu alanları kontrol et: ${failed.join(', ')}`, 'error');
    return;
  }

  Swal.fire('Tebrikler', 'Mali tablolar doğru!', 'success');
}

function updateScenarioCard() {
  if (!GAME.scenario) return;
  ui.scenarioTitle.textContent = `${GAME.scenario.stage} • ${GAME.scenario.title}`;
  ui.scenarioDesc.textContent = GAME.scenario.description;
  // Hint listesi artık sadece yardım butonuna basıldığında gösterilecek
  ui.hintList.innerHTML = '';
  ui.hintList.style.display = 'none';
}

function evaluateCompanyStage() {
  const totals = computeReports();
  const equity = totals.equity;
  let newTitle = 'Startup';
  if (equity > 1000000) newTitle = 'Holding';
  else if (equity > 500000) newTitle = 'A.Ş.';
  else if (equity > 100000) newTitle = 'KOBİ';

  if (newTitle !== GAME.title) {
    GAME.title = newTitle;
    Swal.fire('Seviye Atlama', `Yeni unvanın: ${newTitle}`, 'success');
  }
}

function updateUI() {
  ui.modeBadge.textContent =
    GAME.mode === 'career' ? `Kariyer • ${GAME.difficulty.toUpperCase()}` : 'Serbest Mod';
  ui.titleBadge.textContent = GAME.title;
  ui.turnBadge.textContent = `Tur ${GAME.turn}`;
  ui.multiplierBadge.textContent = `x${GAME.multiplier}`;
  ui.scoreBadge.textContent = `Puan: ${GAME.score.toLocaleString('tr-TR')}`;
  
  // Şirket ismi gösterimi
  if (GAME.companyName) {
    ui.companyNameBadge.textContent = GAME.companyName;
    ui.companyNameBadge.style.display = 'inline-block';
  } else {
    ui.companyNameBadge.style.display = 'none';
  }

  updateScenarioCard();
  buildLedgerCards();
  renderReports();
  toggleVerifyButton();
}

function toggleVerifyButton() {
  if (GAME.mode === 'career' && GAME.difficulty === 'hard') {
    ui.verifyBtn.disabled = false;
    ui.verifyBtn.classList.remove('opacity-40', 'pointer-events-none');
    ui.verifyBtn.classList.add('bg-emerald-500');
    attachReportInputListeners();
  } else {
    ui.verifyBtn.disabled = true;
    ui.verifyBtn.classList.add('opacity-40', 'pointer-events-none');
    ui.verifyBtn.classList.remove('bg-emerald-500');
  }
}

function attachReportInputListeners() {
  document.querySelectorAll('[data-report]').forEach((input) => {
    input.addEventListener('input', (event) => {
      GAME.manualReports[event.target.dataset.report] = event.target.value;
    });
  });
}

function getCashBalance() {
  return GAME.accountState['100'].balance || 0;
}

function formatAmount(value) {
  return `${Number(value || 0).toLocaleString('tr-TR')} TL`;
}

function showHowToPlay() {
  Swal.fire({
    title: 'Nasıl Oynanır?',
    html: `
      <div class="text-left space-y-4 text-sm">
        <div>
          <h3 class="font-semibold text-lg mb-2 text-blue-400">🎮 Oyun Modları</h3>
          <ul class="list-disc list-inside space-y-1 ml-2">
            <li><strong>Serbest Mod:</strong> 50.000 TL ile başlarsın, şirket batmaz. Pratik yapmak için ideal.</li>
            <li><strong>Kariyer Modu:</strong> Sıfırdan başlarsın. Hedef Holding olmak! İflas riski var.</li>
          </ul>
        </div>

        <div>
          <h3 class="font-semibold text-lg mb-2 text-emerald-400">📝 Yevmiye Kaydı Nasıl Yapılır?</h3>
          <ol class="list-decimal list-inside space-y-1 ml-2">
            <li><strong>Hesap Seç:</strong> İşlem yapılacak hesabı seç (Kasa, Bankalar, Satışlar vb.)</li>
            <li><strong>Borç/Alacak Seç:</strong> Hesabın borç mu yoksa alacak mı tarafında olduğunu seç</li>
            <li><strong>Tutar Gir:</strong> İşlem tutarını gir</li>
            <li><strong>Fişe Ekle:</strong> Kaydı fişe ekle</li>
            <li><strong>Eşleştir:</strong> Her kayıt için karşı tarafı da ekle (Borç = Alacak olmalı)</li>
            <li><strong>Kaydet:</strong> Tüm kayıtlar dengeli olduğunda kaydet</li>
          </ol>
        </div>

        <div>
          <h3 class="font-semibold text-lg mb-2 text-yellow-400">💡 İpuçları</h3>
          <ul class="list-disc list-inside space-y-1 ml-2">
            <li><strong>Yardım Butonu:</strong> Senaryo ipuçlarını gösterir ama puan kaybettirir</li>
            <li><strong>KDV:</strong> %20 KDV hesaplamayı unutma! Giriş ve çıkış KDV'si farklı hesaplarda</li>
            <li><strong>Denge:</strong> Toplam borç = Toplam alacak olmalı, yoksa kaydedemezsin</li>
            <li><strong>Zor Mod:</strong> CFO modunda mali tabloları kendin hesaplamalısın</li>
          </ul>
        </div>

        <div>
          <h3 class="font-semibold text-lg mb-2 text-purple-400">📊 İlerleyiş</h3>
          <ul class="list-disc list-inside space-y-1 ml-2">
            <li><strong>Startup:</strong> Başlangıç seviyesi</li>
            <li><strong>KOBİ:</strong> Özkaynak > 100.000 TL</li>
            <li><strong>A.Ş.:</strong> Özkaynak > 500.000 TL</li>
            <li><strong>Holding:</strong> Özkaynak > 1.000.000 TL (Hedef!)</li>
          </ul>
        </div>

        <div>
          <h3 class="font-semibold text-lg mb-2 text-red-400">⚠️ Dikkat</h3>
          <ul class="list-disc list-inside space-y-1 ml-2">
            <li>Kariyer modunda kasa -50.000 TL altına düşerse oyun biter</li>
            <li>Her tur başarılı kayıt için puan kazanırsın</li>
            <li>Yardım kullanırsan o tur puan alamazsın</li>
          </ul>
        </div>
      </div>
    `,
    width: '700px',
    confirmButtonText: 'Anladım',
    confirmButtonColor: '#2563eb',
  });
}

function handleHelp() {
  if (!GAME.scenario || !GAME.scenario.journalHints.length) {
    Swal.fire('Yardım yok', 'Bu tur için yardım mevcut değil.', 'info');
    return;
  }

  Swal.fire({
    title: 'Yardım - Senaryo İpuçları',
    html: `
      <div class="text-left space-y-2">
        ${GAME.scenario.journalHints.map((hint, idx) => `
          <div class="bg-slate-100 p-3 rounded-lg mb-2">
            <p class="text-sm font-semibold text-slate-800 mb-1">Kayıt ${idx + 1}:</p>
            <p class="text-xs text-slate-600">
              <span class="text-emerald-600 font-semibold">Borç:</span> ${hint.debit} - ${GAME.accountState[hint.debit]?.name || ''}<br>
              <span class="text-blue-600 font-semibold">Alacak:</span> ${hint.credit} - ${GAME.accountState[hint.credit]?.name || ''}<br>
              <span class="font-semibold">Tutar:</span> ${hint.amount.toLocaleString('tr-TR')} TL
            </p>
          </div>
        `).join('')}
        <p class="text-xs text-red-600 mt-3 font-semibold">⚠️ Yardım kullandığın için bu tur puan alamayacaksın!</p>
      </div>
    `,
    width: '600px',
    confirmButtonText: 'Anladım',
    confirmButtonColor: '#2563eb',
  });

  GAME.helpUsed = true;
}

