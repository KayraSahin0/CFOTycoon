// CFO Tycoon - data.js
// Holds the base account plan and the evolving scenario engine.

const ACCOUNT_PLAN = [
  { code: '100', name: 'Kasa', type: 'asset', group: 'assets-current', balance: 0 },
  { code: '102', name: 'Bankalar', type: 'asset', group: 'assets-current', balance: 0 },
  { code: '120', name: 'Alıcılar', type: 'asset', group: 'assets-current', balance: 0 },
  { code: '191', name: 'İndirilecek KDV', type: 'asset', group: 'assets-current', balance: 0 },
  { code: '153', name: 'Ticari Mallar', type: 'asset', group: 'assets-current', balance: 0 },
  { code: '255', name: 'Demirbaşlar', type: 'asset', group: 'assets-noncurrent', balance: 0 },
  { code: '257', name: 'Birikmiş Amortismanlar', type: 'contra-asset', group: 'assets-noncurrent', balance: 0 },
  { code: '300', name: 'Kısa Vadeli Krediler', type: 'liability', group: 'liab-short', balance: 0 },
  { code: '320', name: 'Satıcılar', type: 'liability', group: 'liab-short', balance: 0 },
  { code: '391', name: 'Hesaplanan KDV', type: 'liability', group: 'liab-short', balance: 0 },
  { code: '400', name: 'Uzun Vadeli Krediler', type: 'liability', group: 'liab-long', balance: 0 },
  { code: '500', name: 'Sermaye', type: 'equity', group: 'equity', balance: 0 },
  { code: '570', name: 'Geçmiş Yıl Karı', type: 'equity', group: 'equity', balance: 0 },
  { code: '600', name: 'Yurtiçi Satışlar', type: 'income', group: 'income-revenue', balance: 0 },
  { code: '601', name: 'İhracat Satışları', type: 'income', group: 'income-revenue', balance: 0 },
  { code: '620', name: 'Satıştan İadeler', type: 'income', group: 'income-adjustment', balance: 0 },
  { code: '632', name: 'Genel Yönetim Giderleri', type: 'expense', group: 'income-expense', balance: 0 },
  { code: '760', name: 'Pazarlama Giderleri', type: 'expense', group: 'income-expense', balance: 0 },
  { code: '770', name: 'Genel Üretim Giderleri', type: 'expense', group: 'income-expense', balance: 0 },
];

const SCENARIO_STAGES = [
  {
    id: 'startup',
    title: 'Kuruluş',
    turnRange: [0, 3],
    cards: [
      {
        title: 'Kurucu Sermayesi',
        description: 'Kurucu ortaklar {amount} TL nakit getiriyor. Sermaye artışı ile şirket resmen kuruluyor.',
        hints: [{ debit: '100', credit: '500', baseAmount: 50000 }],
      },
      {
        title: 'Ofis Donanımı',
        description: 'İlk ekipman ve demirbaş alımları yapılıyor. Toplam {amount} TL (KDV hariç). %20 KDV unutma.',
        hints: [
          { debit: '255', credit: '320', baseAmount: 20000, vat: 'input' },
        ],
      },
      {
        title: 'İlk Stok',
        description: 'Başlangıç stoğu peşin alındı. Tutar: {amount} TL.',
        hints: [{ debit: '153', credit: '100', baseAmount: 15000 }],
      },
      {
        title: 'Banka Hesabı Açılışı',
        description: 'Banka hesabı açıldı ve {amount} TL nakit yatırıldı.',
        hints: [{ debit: '102', credit: '100', baseAmount: 30000 }],
      },
      {
        title: 'Bilgisayar Alımı',
        description: 'Ofis bilgisayarları alındı. Toplam {amount} TL (KDV hariç). %20 KDV hesapla.',
        hints: [
          { debit: '255', credit: '320', baseAmount: 12000, vat: 'input' },
        ],
      },
      {
        title: 'İlk Müşteri Ödemesi',
        description: 'İlk müşteriden {amount} TL peşin ödeme alındı.',
        hints: [{ debit: '100', credit: '600', baseAmount: 18000, vat: 'output' }],
      },
    ],
  },
  {
    id: 'trade',
    title: 'Ticaret',
    turnRange: [4, 9],
    cards: [
      {
        title: 'Vadeli Satış',
        description: 'KOBİ müşterine 30 gün vadeli satış yaptın. Tutar: {amount} TL (KDV hariç). %20 KDV hesapla.',
        hints: [
          { debit: '120', credit: '600', baseAmount: 25000, vat: 'output' },
        ],
      },
      {
        title: 'Satıcı Ödemesi',
        description: 'Satıcılardan gelen fatura için {amount} TL banka havalesi yapıldı.',
        hints: [{ debit: '320', credit: '102', baseAmount: 18000 }],
      },
      {
        title: 'Personel ve Giderler',
        description: 'Genel yönetim giderleri ödendi. Tutar: {amount} TL.',
        hints: [{ debit: '632', credit: '100', baseAmount: 8000 }],
      },
      {
        title: 'Peşin Satış',
        description: 'Müşteriye peşin satış yapıldı. Tutar: {amount} TL (KDV hariç). %20 KDV hesapla.',
        hints: [
          { debit: '100', credit: '600', baseAmount: 35000, vat: 'output' },
        ],
      },
      {
        title: 'Stok Alımı',
        description: 'Yeni stok alındı. Tutar: {amount} TL (KDV hariç). %20 KDV hesapla.',
        hints: [
          { debit: '153', credit: '320', baseAmount: 28000, vat: 'input' },
        ],
      },
      {
        title: 'Alacak Tahsilatı',
        description: 'Müşteriden {amount} TL alacak tahsil edildi, banka hesabına yatırıldı.',
        hints: [{ debit: '102', credit: '120', baseAmount: 22000 }],
      },
      {
        title: 'Kira Ödemesi',
        description: 'Ofis kirası ödendi. Tutar: {amount} TL.',
        hints: [{ debit: '632', credit: '102', baseAmount: 15000 }],
      },
      {
        title: 'Çek Alındı',
        description: 'Müşteriden {amount} TL tutarında çek alındı.',
        hints: [{ debit: '120', credit: '600', baseAmount: 40000, vat: 'output' }],
      },
    ],
  },
  {
    id: 'finance',
    title: 'Finansman',
    turnRange: [10, 15],
    cards: [
      {
        title: 'Kredi Kullanımı',
        description: 'Büyüme için işletme kredisi kullandın. {amount} TL banka hesabına yatırıldı.',
        hints: [{ debit: '102', credit: '300', baseAmount: 60000 }],
      },
      {
        title: 'Yatırım',
        description: 'Yeni üretim hattı kuruldu. Toplam {amount} TL (KDV hariç). Satıcıya vadeli borçlanıldı, %20 KDV var.',
        hints: [
          { debit: '255', credit: '320', baseAmount: 40000, vat: 'input' },
        ],
      },
      {
        title: 'Amortisman',
        description: 'Çeyrek sonu amortismanı ayrıldı. Tutar: {amount} TL.',
        hints: [{ debit: '770', credit: '257', baseAmount: 12000 }],
      },
      {
        title: 'Uzun Vadeli Kredi',
        description: 'Yatırım için uzun vadeli kredi çekildi. {amount} TL banka hesabına yatırıldı.',
        hints: [{ debit: '102', credit: '400', baseAmount: 150000 }],
      },
      {
        title: 'Kredi Ödemesi',
        description: 'Kısa vadeli kredinin bir taksiti ödendi. Tutar: {amount} TL.',
        hints: [{ debit: '300', credit: '102', baseAmount: 25000 }],
      },
      {
        title: 'Makine Alımı',
        description: 'Üretim makinesi alındı. Toplam {amount} TL (KDV hariç). %20 KDV hesapla.',
        hints: [
          { debit: '255', credit: '320', baseAmount: 80000, vat: 'input' },
        ],
      },
      {
        title: 'Kar Dağıtımı',
        description: 'Geçmiş yıl karı {amount} TL olarak kaydedildi.',
        hints: [{ debit: '570', credit: '500', baseAmount: 50000 }],
      },
      {
        title: 'Pazarlama Yatırımı',
        description: 'Pazarlama kampanyası için {amount} TL harcandı.',
        hints: [{ debit: '760', credit: '102', baseAmount: 35000 }],
      },
    ],
  },
  {
    id: 'export',
    title: 'İhracat',
    turnRange: [16, 99],
    cards: [
      {
        title: 'İhracat Satışı',
        description: 'Dövizli satış gerçekleşti, {amount} TL (KDV hariç) banka hesabına döviz karşılığı TL geldi.',
        hints: [{ debit: '102', credit: '601', baseAmount: 90000 }],
      },
      {
        title: 'Pazarlama Kampanyası',
        description: 'Yurt dışı pazarlama giderleri için {amount} TL ödeme yapıldı.',
        hints: [{ debit: '760', credit: '100', baseAmount: 25000 }],
      },
      {
        title: 'Tahsilat',
        description: 'Alacakların bir kısmı tahsil edildi. {amount} TL banka hesabına yatırıldı.',
        hints: [{ debit: '102', credit: '120', baseAmount: 30000 }],
      },
      {
        title: 'Büyük İhracat',
        description: 'Büyük bir ihracat anlaşması tamamlandı. Tutar: {amount} TL (KDV hariç).',
        hints: [{ debit: '120', credit: '601', baseAmount: 200000 }],
      },
      {
        title: 'Uluslararası Fuar',
        description: 'Uluslararası fuar katılımı için {amount} TL harcandı.',
        hints: [{ debit: '760', credit: '102', baseAmount: 45000 }],
      },
      {
        title: 'Dövizli Tahsilat',
        description: 'İhracat alacağı tahsil edildi. {amount} TL banka hesabına yatırıldı.',
        hints: [{ debit: '102', credit: '120', baseAmount: 180000 }],
      },
      {
        title: 'Yeni Pazar Açılışı',
        description: 'Yeni pazara giriş için {amount} TL pazarlama yatırımı yapıldı.',
        hints: [{ debit: '760', credit: '100', baseAmount: 60000 }],
      },
      {
        title: 'İhracat İadesi',
        description: 'İhracat satışından {amount} TL iade yapıldı.',
        hints: [{ debit: '620', credit: '102', baseAmount: 15000 }],
      },
      {
        title: 'Çoklu İhracat',
        description: 'Birden fazla müşteriye toplam {amount} TL (KDV hariç) ihracat satışı yapıldı.',
        hints: [{ debit: '120', credit: '601', baseAmount: 350000 }],
      },
    ],
  },
];

const vatAmount = (amount) => Math.round(amount * 0.2);

const ScenarioEngine = (() => {
  // Her stage için kullanılan kartları takip et (tekrar önlemek için)
  const usedCards = {};

  const pickStage = (turn) =>
    SCENARIO_STAGES.find(
      (stage) => turn >= stage.turnRange[0] && turn <= stage.turnRange[1],
    ) || SCENARIO_STAGES[SCENARIO_STAGES.length - 1];

  const pickCard = (stage, turn) => {
    const stageId = stage.id;
    
    // İlk kullanımda array oluştur
    if (!usedCards[stageId]) {
      usedCards[stageId] = [];
    }

    // Kullanılmayan kartları bul
    const availableCards = stage.cards.filter(
      (_, index) => !usedCards[stageId].includes(index)
    );

    let selectedCard;
    let selectedIndex;

    if (availableCards.length > 0) {
      // Rastgele bir kullanılmamış kart seç
      const randomIndex = Math.floor(Math.random() * availableCards.length);
      selectedCard = availableCards[randomIndex];
      selectedIndex = stage.cards.indexOf(selectedCard);
    } else {
      // Tüm kartlar kullanıldıysa, listeyi sıfırla ve rastgele seç
      usedCards[stageId] = [];
      const randomIndex = Math.floor(Math.random() * stage.cards.length);
      selectedIndex = randomIndex;
      selectedCard = stage.cards[randomIndex];
    }

    // Seçilen kartı kullanılanlar listesine ekle
    usedCards[stageId].push(selectedIndex);

    return selectedCard;
  };

  const inflateAmount = (base, multiplier) =>
    Math.round(base * multiplier);

  const formatAmount = (amount) => {
    return amount.toLocaleString('tr-TR');
  };

  return {
    getScenario(turn = 0, multiplier = 1) {
      const stage = pickStage(turn);
      const card = pickCard(stage, turn);
      
      // Toplam tutarı hesapla (KDV dahil)
      let totalAmount = 0;
      card.hints.forEach((hint) => {
        const amount = inflateAmount(hint.baseAmount, multiplier);
        totalAmount += amount;
        if (hint.vat) {
          totalAmount += vatAmount(amount);
        }
      });

      // Description'daki {amount} placeholder'ını değiştir
      let description = card.description;
      const baseAmount = inflateAmount(card.hints[0].baseAmount, multiplier);
      description = description.replace('{amount}', formatAmount(baseAmount));

      const flattened = card.hints.flatMap((hint) => {
        const amount = inflateAmount(hint.baseAmount, multiplier);
        if (!hint.vat) {
          return [{ ...hint, amount }];
        }
        const baseEntry = { debit: hint.debit, credit: hint.credit, amount };
        const kdv = vatAmount(amount);
        if (hint.vat === 'input') {
          return [
            baseEntry,
            { debit: '191', credit: hint.credit, amount: kdv, note: 'KDV' },
          ];
        }
        if (hint.vat === 'output') {
          return [
            baseEntry,
            { debit: hint.debit, credit: '391', amount: kdv, note: 'KDV' },
          ];
        }
        return [baseEntry];
      });

      return {
        stage: stage.title,
        title: card.title,
        description: description,
        journalHints: flattened,
      };
    },
  };
})();

const createAccountState = () =>
  ACCOUNT_PLAN.reduce((acc, item) => {
    acc[item.code] = { ...item, balance: item.balance ?? 0 };
    return acc;
  }, {});

window.ACCOUNT_PLAN = ACCOUNT_PLAN;
window.createAccountState = createAccountState;
window.ScenarioEngine = ScenarioEngine;

