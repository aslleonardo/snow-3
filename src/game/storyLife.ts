import { LanguageMode } from './types';

export type StoryPhase = 'morning_home' | 'commute' | 'work' | 'evening_home';
export type StorySpotKind = 'coffee' | 'mail' | 'hearth' | 'door';
export type StoryPerkId = 'none' | 'turbo_boost' | 'tip_jar' | 'warm_engine' | 'neighbor_heart';

export interface StoryChoiceEffect {
  coins?: number;
  turbo?: number;
  warmth?: number;
  fuel?: number;
  condition?: number;
  nextMorningPerk?: StoryPerkId;
  noteId: string;
  noteEn: string;
}

export interface StoryDialogueChoice {
  id: string;
  label: string;
  badge: string;
  effect: StoryChoiceEffect;
}

export interface StoryDialogueCard {
  id: string;
  spot: StorySpotKind;
  phase: 'morning' | 'evening';
  speaker: string;
  role: string;
  accent: string;
  title: string;
  body: string;
  choices: [StoryDialogueChoice, StoryDialogueChoice];
}

export interface StoryHomeSpotInfo {
  kind: StorySpotKind;
  label: string;
  done: boolean;
}

export interface EveningStatsContext {
  day: number;
  clearedPct: number;
  rescuesDone: number;
  obstaclesDone: number;
  warmth: number;
}

interface CastMember {
  name: string;
  roleId: string;
  roleEn: string;
  accent: string;
}

const CAST: Record<'darma' | 'maya' | 'raka' | 'self', CastMember> = {
  darma: { name: 'Pak Darma', roleId: 'Pembuat Roti', roleEn: 'Village Baker', accent: '#E6A93B' },
  maya: { name: 'Ibu Maya', roleId: 'Pengelola Penginapan', roleEn: 'Lodge Host', accent: '#D97B4A' },
  raka: { name: 'Raka', roleId: 'Penjaga Gunung', roleEn: 'Mountain Ranger', accent: '#4EA876' },
  self: { name: 'Catatan Pagi', roleId: 'Rumah Anda', roleEn: 'Your Home', accent: '#6CB4EE' },
};

export function getStoryPhaseLabel(phase: StoryPhase, day: number, lang: LanguageMode): string {
  if (lang === 'en') {
    if (phase === 'morning_home') return `Day ${day} · Home Morning`;
    if (phase === 'commute') return `Day ${day} · Commute`;
    if (phase === 'evening_home') return `Day ${day} · Return Home`;
    return `Day ${day} · Plow Shift`;
  }
  if (phase === 'morning_home') return `Hari ${day} · Pagi di Rumah`;
  if (phase === 'commute') return `Hari ${day} · Berangkat`;
  if (phase === 'evening_home') return `Hari ${day} · Pulang ke Rumah`;
  return `Hari ${day} · Kerja Membajak`;
}

export function getPerkLabel(perk: StoryPerkId, lang: LanguageMode): string {
  if (lang === 'en') {
    if (perk === 'turbo_boost') return 'Rested: +25% Morning Turbo';
    if (perk === 'tip_jar') return 'Baker Gift: +$25 Morning Tip';
    if (perk === 'warm_engine') return 'Engine Pre-warmed: Full Fuel';
    if (perk === 'neighbor_heart') return 'Warm Hearts: +1 Village Bond';
    return '';
  }
  if (perk === 'turbo_boost') return 'Istirahat Nyenyak: +25% Turbo Pagi';
  if (perk === 'tip_jar') return 'Bingkisan Warga: +$25 Pagi Ini';
  if (perk === 'warm_engine') return 'Mesin Hangat: Bensin Penuh';
  if (perk === 'neighbor_heart') return 'Hati Hangat: +1 Keakraban';
  return '';
}

export function getMorningCoffeeDialogue(day: number, lang: LanguageMode): StoryDialogueCard {
  const idx = (day - 1) % 4;
  const scenesId: Omit<StoryDialogueCard, 'spot' | 'phase' | 'speaker' | 'role' | 'accent'>[] = [
    {
      id: `coffee-${day}-0`,
      title: 'Kopi Pertama di Teras',
      body: 'Asap kopi mengepul tipis di udara pagi yang dingin. Salju semalam menutup rapi jalanan Pinecrest—hari ini Anda ingin memulai shift dengan santai atau langsung tancap gas?',
      choices: [
        {
          id: 'sip_calm',
          label: 'Nikmati perlahan di teras',
          badge: '+25% Turbo · +1 Hangat',
          effect: { turbo: 25, warmth: 1, noteId: 'Memulai pagi dengan tenang di teras.', noteEn: 'Started the morning calmly on the porch.' },
        },
        {
          id: 'thermos_go',
          label: 'Bawa termos ke truk',
          badge: '+$18 Tip · +10% Bensin',
          effect: { coins: 18, fuel: 10, noteId: 'Membawa termos kopi hangat ke kabin truk.', noteEn: 'Brought a warm coffee thermos to the cab.' },
        },
      ],
    },
    {
      id: `coffee-${day}-1`,
      title: 'Roti Hangat di Meja',
      body: 'Ada kantong kertas bertuliskan "Untuk Pengemudi Bajak" di samping cangkir Anda—sepertinya kiriman Pak Darma sebelum toko rotinya buka subuh tadi.',
      choices: [
        {
          id: 'eat_bread',
          label: 'Makan roti sambil sarapan',
          badge: '+35% Turbo · +10% Kondisi',
          effect: { turbo: 35, condition: 10, noteId: 'Sarapan roti hangat kiriman Pak Darma.', noteEn: 'Enjoyed warm bread from Pak Darma.' },
        },
        {
          id: 'share_note',
          label: 'Selipkan ucapan terima kasih',
          badge: '+2 Hangat · +$15',
          effect: { warmth: 2, coins: 15, noteId: 'Meninggalkan catatan terima kasih untuk Pak Darma.', noteEn: 'Left a thank-you note for Pak Darma.' },
        },
      ],
    },
    {
      id: `coffee-${day}-2`,
      title: 'Cahaya Pagi di Puncak',
      body: 'Matahari menyentuh atap cemara saat uap kopi menyatu dengan kabut lembah. Dari kejauhan, jalanan utama menunggu jalur pertama dibuka.',
      choices: [
        {
          id: 'check_route',
          label: 'Rencanakan rute cepat',
          badge: '+30% Turbo · +$12',
          effect: { turbo: 30, coins: 12, noteId: 'Menyusun rute efisien sebelum berangkat.', noteEn: 'Mapped out an efficient route before leaving.' },
        },
        {
          id: 'wave_valley',
          label: 'Sapa warga dari teras',
          badge: '+2 Hangat',
          effect: { warmth: 2, noteId: 'Menyapa tetangga yang mulai membuka jendela.', noteEn: 'Waved to neighbors opening their shutters.' },
        },
      ],
    },
    {
      id: `coffee-${day}-3`,
      title: 'Cokelat & Jahe Pagi',
      body: 'Angin gunung berembus kencang pagi ini. Anda meracik seduhan jahe hangat di teras sambil mendengarkan derit salju dari atap rumah.',
      choices: [
        {
          id: 'drink_ginger',
          label: 'Habiskan sebelum kerja',
          badge: '+35% Turbo · +10% Bensin',
          effect: { turbo: 35, fuel: 10, noteId: 'Tubuh terasa hangat menghadapi angin gunung.', noteEn: 'Warmed up with ginger brew for the mountain wind.' },
        },
        {
          id: 'save_cup',
          label: 'Berikan ekstra ke pos jaga',
          badge: '+2 Hangat · +$20',
          effect: { warmth: 2, coins: 20, noteId: 'Berbagi seduhan hangat di pagi berangin.', noteEn: 'Shared warm drinks on a breezy morning.' },
        },
      ],
    },
  ];
  const scenesEn: Omit<StoryDialogueCard, 'spot' | 'phase' | 'speaker' | 'role' | 'accent'>[] = [
    {
      id: `coffee-${day}-0`,
      title: 'First Coffee on the Porch',
      body: 'Steam curls softly into the crisp morning air. Last night’s snow blanketed every lane in Pinecrest—take a quiet moment or gear up right away?',
      choices: [
        {
          id: 'sip_calm',
          label: 'Sip slowly on the porch',
          badge: '+25% Turbo · +1 Bond',
          effect: { turbo: 25, warmth: 1, noteId: 'Memulai pagi dengan tenang di teras.', noteEn: 'Started the morning calmly on the porch.' },
        },
        {
          id: 'thermos_go',
          label: 'Pack a thermos for the cab',
          badge: '+$18 Tip · +10% Fuel',
          effect: { coins: 18, fuel: 10, noteId: 'Membawa termos kopi hangat ke kabin truk.', noteEn: 'Brought a warm coffee thermos to the cab.' },
        },
      ],
    },
    {
      id: `coffee-${day}-1`,
      title: 'Warm Loaf on the Table',
      body: 'A brown paper bag sits beside your mug: "For the plow driver." Pak Darma must have dropped it off before sunrise.',
      choices: [
        {
          id: 'eat_bread',
          label: 'Enjoy a hearty breakfast',
          badge: '+35% Turbo · +10% Truck',
          effect: { turbo: 35, condition: 10, noteId: 'Sarapan roti hangat kiriman Pak Darma.', noteEn: 'Enjoyed warm bread from Pak Darma.' },
        },
        {
          id: 'share_note',
          label: 'Leave a thank-you note',
          badge: '+2 Bond · +$15',
          effect: { warmth: 2, coins: 15, noteId: 'Meninggalkan catatan terima kasih untuk Pak Darma.', noteEn: 'Left a thank-you note for Pak Darma.' },
        },
      ],
    },
    {
      id: `coffee-${day}-2`,
      title: 'Sunlight Over the Pines',
      body: 'Golden light brushes the rooftops as mist lifts from the valley. Down the block, Main Street waits for your first clean pass.',
      choices: [
        {
          id: 'check_route',
          label: 'Plan a brisk route',
          badge: '+30% Turbo · +$12',
          effect: { turbo: 30, coins: 12, noteId: 'Menyusun rute efisien sebelum berangkat.', noteEn: 'Mapped out an efficient route before leaving.' },
        },
        {
          id: 'wave_valley',
          label: 'Wave to neighbors',
          badge: '+2 Bond',
          effect: { warmth: 2, noteId: 'Menyapa tetangga yang mulai membuka jendela.', noteEn: 'Waved to neighbors opening their shutters.' },
        },
      ],
    },
    {
      id: `coffee-${day}-3`,
      title: 'Spiced Ginger Mug',
      body: 'The mountain wind rattles the porch lantern. A steaming cup of ginger brew keeps your hands warm before gripping the steering wheel.',
      choices: [
        {
          id: 'drink_ginger',
          label: 'Finish it before shift',
          badge: '+35% Turbo · +10% Fuel',
          effect: { turbo: 35, fuel: 10, noteId: 'Tubuh terasa hangat menghadapi angin gunung.', noteEn: 'Warmed up with ginger brew for the mountain wind.' },
        },
        {
          id: 'save_cup',
          label: 'Share a cup with the ranger',
          badge: '+2 Bond · +$20',
          effect: { warmth: 2, coins: 20, noteId: 'Berbagi seduhan hangat di pagi berangin.', noteEn: 'Shared warm drinks on a breezy morning.' },
        },
      ],
    },
  ];
  const base = lang === 'en' ? scenesEn[idx] : scenesId[idx];
  const cast = idx === 1 ? CAST.darma : CAST.self;
  return {
    ...base,
    spot: 'coffee',
    phase: 'morning',
    speaker: cast.name,
    role: lang === 'en' ? cast.roleEn : cast.roleId,
    accent: cast.accent,
  };
}

export function getMorningMailDialogue(day: number, lang: LanguageMode): StoryDialogueCard {
  const idx = (day - 1) % 3;
  const castOrder = [CAST.darma, CAST.maya, CAST.raka];
  const cast = castOrder[idx];

  const scenesId = [
    {
      id: `mail-${day}-0`,
      title: 'Surat dari Toko Roti',
      body: '"Pagi! Truk pengantar tepung hampir datang, tapi tikungan depan toko masih tertimbun salju. Tolong sempatkan mampir kalau jalan utama sudah rapi ya!"',
      choices: [
        {
          id: 'promise_bakery',
          label: 'Balas: "Pasti saya bantu!"',
          badge: '+2 Hangat · +$15',
          effect: { warmth: 2, coins: 15, noteId: 'Berjanji membantu jalan depan toko roti Pak Darma.', noteEn: 'Promised to clear Pak Darma’s bakery lane.' },
        },
        {
          id: 'focus_main',
          label: 'Tulis: "Saya utamakan jalan utama"',
          badge: '+20% Turbo · +1 Hangat',
          effect: { turbo: 20, warmth: 1, noteId: 'Memprioritaskan jalur utama untuk kelancaran desa.', noteEn: 'Focused on opening Main Street first.' },
        },
      ] as [StoryDialogueChoice, StoryDialogueChoice],
    },
    {
      id: `mail-${day}-1`,
      title: 'Kartu Pos Penginapan',
      body: '"Tamu keluarga dari kota baru tiba tadi malam. Mereka senang sekali melihat jalanan desa rapi. Terima kasih selalu menjaga Pinecrest tetap hangat."',
      choices: [
        {
          id: 'accept_tip',
          label: 'Terima tip kecil tamu',
          badge: '+$25 Koin',
          effect: { coins: 25, noteId: 'Menerima tip hangat dari tamu penginapan Ibu Maya.', noteEn: 'Received a generous tip from Ibu Maya’s guests.' },
        },
        {
          id: 'say_welcome',
          label: 'Kirim salam selamat datang',
          badge: '+2 Hangat · +15% Turbo',
          effect: { warmth: 2, turbo: 15, noteId: 'Menitipkan salam hangat bagi tamu baru desa.', noteEn: 'Sent a warm welcome note to the lodge guests.' },
        },
      ] as [StoryDialogueChoice, StoryDialogueChoice],
    },
    {
      id: `mail-${day}-2`,
      title: 'Catatan Pos Gunung',
      body: '"Hati-hati di tikungan plaza hari ini—angin semalam menumpuk gundukan es padat. Kalau menemukan pohon tumbang, pakai bumper baja atau bantu singkirkan."',
      choices: [
        {
          id: 'log_warning',
          label: 'Periksa pengait & bodi truk',
          badge: '+18% Kondisi · +1 Hangat',
          effect: { condition: 18, warmth: 1, noteId: 'Mengecek kesiapan truk sesuai pesan Raka.', noteEn: 'Double-checked the truck per Raka’s trail note.' },
        },
        {
          id: 'thank_raka',
          label: 'Ucapkan terima kasih pada Raka',
          badge: '+2 Hangat · +$12',
          effect: { warmth: 2, coins: 12, noteId: 'Berterima kasih atas laporan jalur dari Raka.', noteEn: 'Thanked Raka for the morning trail alert.' },
        },
      ] as [StoryDialogueChoice, StoryDialogueChoice],
    },
  ];

  const scenesEn = [
    {
      id: `mail-${day}-0`,
      title: 'Note from the Bakery',
      body: '"Morning! Our flour truck arrives soon, and the corner by the bakery is still buried. Swing by once the main lane is open if you can!"',
      choices: [
        {
          id: 'promise_bakery',
          label: 'Reply: "I’ll be there!"',
          badge: '+2 Bond · +$15',
          effect: { warmth: 2, coins: 15, noteId: 'Berjanji membantu jalan depan toko roti Pak Darma.', noteEn: 'Promised to clear Pak Darma’s bakery lane.' },
        },
        {
          id: 'focus_main',
          label: 'Write: "Main street first"',
          badge: '+20% Turbo · +1 Bond',
          effect: { turbo: 20, warmth: 1, noteId: 'Memprioritaskan jalur utama untuk kelancaran desa.', noteEn: 'Focused on opening Main Street first.' },
        },
      ] as [StoryDialogueChoice, StoryDialogueChoice],
    },
    {
      id: `mail-${day}-1`,
      title: 'Lodge Postcard',
      body: '"A family from the city arrived last night and loved how spotless the snowy lanes looked. Thank you for keeping Pinecrest cozy."',
      choices: [
        {
          id: 'accept_tip',
          label: 'Accept guest tip',
          badge: '+$25 Coins',
          effect: { coins: 25, noteId: 'Menerima tip hangat dari tamu penginapan Ibu Maya.', noteEn: 'Received a generous tip from Ibu Maya’s guests.' },
        },
        {
          id: 'say_welcome',
          label: 'Send a welcome note back',
          badge: '+2 Bond · +15% Turbo',
          effect: { warmth: 2, turbo: 15, noteId: 'Menitipkan salam hangat bagi tamu baru desa.', noteEn: 'Sent a warm welcome note to the lodge guests.' },
        },
      ] as [StoryDialogueChoice, StoryDialogueChoice],
    },
    {
      id: `mail-${day}-2`,
      title: 'Ranger Trail Alert',
      body: '"Watch the plaza curves today—overnight gusts packed down heavy drifts. Watch for fallen branches and keep your bumper ready."',
      choices: [
        {
          id: 'log_warning',
          label: 'Inspect truck armor & hitch',
          badge: '+18% Truck · +1 Bond',
          effect: { condition: 18, warmth: 1, noteId: 'Mengecek kesiapan truk sesuai pesan Raka.', noteEn: 'Double-checked the truck per Raka’s trail note.' },
        },
        {
          id: 'thank_raka',
          label: 'Send Raka thanks',
          badge: '+2 Bond · +$12',
          effect: { warmth: 2, coins: 12, noteId: 'Berterima kasih atas laporan jalur dari Raka.', noteEn: 'Thanked Raka for the morning trail alert.' },
        },
      ] as [StoryDialogueChoice, StoryDialogueChoice],
    },
  ];

  const base = lang === 'en' ? scenesEn[idx] : scenesId[idx];
  return {
    ...base,
    spot: 'mail',
    phase: 'morning',
    speaker: cast.name,
    role: lang === 'en' ? cast.roleEn : cast.roleId,
    accent: cast.accent,
  };
}

export function getMorningHearthDialogue(day: number, stormName: string, lang: LanguageMode): StoryDialogueCard {
  const isId = lang !== 'en';
  return {
    id: `hearth-${day}`,
    spot: 'hearth',
    phase: 'morning',
    speaker: isId ? 'Tungku & Radio' : 'Hearth & Radio',
    role: isId ? 'Persiapan Rumah' : 'Morning Prep',
    accent: '#FF8A38',
    title: isId ? `Ramalan Hari ${day}: ${stormName}` : `Day ${day} Forecast: ${stormName}`,
    body: isId
      ? 'Bara kayu berderak hangat sementara radio desa memutar lagu pagi. Sebelum berangkat, mau hangatkan mesin truk lebih dulu atau rapikan kayu bakar untuk nanti malam?'
      : 'Embers crackle softly as the village radio hums. Before heading out, warm up the truck engine early or stack firewood ready for tonight?',
    choices: [
      {
        id: 'preheat_truck',
        label: isId ? 'Panaskan mesin & tangki' : 'Pre-warm engine & fuel',
        badge: isId ? '+20% Bensin · +20% Turbo' : '+20% Fuel · +20% Turbo',
        effect: {
          fuel: 20,
          turbo: 20,
          noteId: 'Mesin truk dipanaskan hingga mulus sejak pagi.',
          noteEn: 'Pre-warmed the diesel engine smoothly before rollout.',
        },
      },
      {
        id: 'stack_firewood',
        label: isId ? 'Tumpuk kayu untuk pulang' : 'Stack wood for tonight',
        badge: isId ? '+1 Hangat · +12% Kondisi' : '+1 Bond · +12% Truck',
        effect: {
          warmth: 1,
          condition: 12,
          noteId: 'Menyiapkan kayu bakar hangat untuk kepulangan nanti malam.',
          noteEn: 'Stacked dry firewood ready for returning home tonight.',
        },
      },
    ],
  };
}

export function getEveningHomeDialogue(ctx: EveningStatsContext, lang: LanguageMode): StoryDialogueCard {
  const isId = lang !== 'en';
  const rescuesNote =
    ctx.rescuesDone > 0
      ? isId
        ? ` Anda bahkan membantu ${ctx.rescuesDone} jalan rumah warga.`
        : ` You even helped clear ${ctx.rescuesDone} neighbor driveways.`
      : '';
  const body = isId
    ? `Lampu teras rumah menyala hangat saat malam turun di Pinecrest. Hari ke-${ctx.day} selesai dengan ${Math.round(ctx.clearedPct)}% jalan bersih.${rescuesNote} Bagaimana Anda ingin menutup malam ini?`
    : `Your porch lantern glows softly as night settles over Pinecrest. Day ${ctx.day} wrapped up with ${Math.round(ctx.clearedPct)}% cleared.${rescuesNote} How would you like to spend the evening?`;

  const speakers = [CAST.maya, CAST.darma, CAST.raka];
  const cast = speakers[(ctx.day - 1) % speakers.length];

  return {
    id: `evening-${ctx.day}`,
    spot: 'door',
    phase: 'evening',
    speaker: cast.name,
    role: isId ? cast.roleId : cast.roleEn,
    accent: cast.accent,
    title: isId ? `Pulang ke Rumah · Hari ${ctx.day}` : `Back Home · Day ${ctx.day}`,
    body,
    choices: [
      {
        id: 'sleep_early',
        label: isId ? 'Istirahat nyenyak lebih awal' : 'Rest early by the fire',
        badge: isId ? 'Besok: +25% Turbo · +1 Hangat' : 'Tomorrow: +25% Turbo · +1 Bond',
        effect: {
          warmth: 1,
          nextMorningPerk: 'turbo_boost',
          noteId: `Hari ${ctx.day} ditutup dengan tidur nyenyak. Besok pagi bangun penuh tenaga.`,
          noteEn: `Wrapped up Day ${ctx.day} with deep rest for tomorrow morning.`,
        },
      },
      {
        id: 'porch_treat',
        label: isId ? 'Sapa warga & tulis jurnal' : 'Chat with neighbors & journal',
        badge: isId ? 'Besok: +$25 Tip · +2 Hangat' : 'Tomorrow: +$25 Tip · +2 Bond',
        effect: {
          warmth: 2,
          nextMorningPerk: 'tip_jar',
          noteId: `Hari ${ctx.day} ditutup hangat bersama cerita warga Pinecrest.`,
          noteEn: `Ended Day ${ctx.day} warmly trading stories with neighbors.`,
        },
      },
    ],
  };
}
