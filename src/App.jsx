import { useState, useEffect } from "react";

// ---- Design tokens (tema vermelho e preto) ----
// bg: #0A0505 (preto levemente avermelhado)
// panel: #150A0A
// line: #341414
// accent red: #FF3B4E
// accent ember: #FF7A59
// text: #F5EDEB / muted #9C7A78

const CATEGORIES = [
  { key: "geral", label: "Geral", hint: "Sensibilidade base de mira e movimento de câmera", min: 0, max: 200, step: 1 },
  { key: "redDot", label: "Red Dot / Mira Reflex", hint: "Precisão em tiros próximos e médios", min: 0, max: 200, step: 1 },
  { key: "scope2x", label: "Mira 2x", hint: "Ajuste fino em engajamentos de média distância", min: 0, max: 200, step: 1 },
  { key: "scope4x", label: "Mira 4x", hint: "Controle de recuo em alvos distantes", min: 0, max: 200, step: 1 },
  { key: "awm", label: "Sniper (AWM)", hint: "Estabilidade para tiros de precisão", min: 0, max: 200, step: 1 },
  { key: "freeLook", label: "Free Look", hint: "Velocidade ao olhar ao redor sem mover a mira", min: 0, max: 200, step: 1 },
];

const DPI_FIELD = { key: "dpi", label: "DPI de referência", hint: "Valor de referência usado por muitos jogadores para calibrar a curva de sensibilidade junto com os ajustes acima", min: 100, max: 1000, step: 1 };

const BUTTON_SIZE_FIELD = { key: "buttonSize", label: "Tamanho dos botões (HUD)", hint: "Tamanho dos botões de tiro, mira, agachar e movimento na tela do jogo", min: 30, max: 50, step: 1 };

const MAX_SENS = 200;
const MAX_REGEN = 10;

// Perfis-base por preferência declarada (baixa / média / alta)
const BASE_PREF = {
  baixa: { geral: 55, redDot: 50, scope2x: 42, scope4x: 34, awm: 20, freeLook: 60 },
  media: { geral: 110, redDot: 100, scope2x: 85, scope4x: 68, awm: 40, freeLook: 118 },
  alta: { geral: 170, redDot: 160, scope2x: 130, scope4x: 100, awm: 64, freeLook: 175 },
};

// Ajuste por categoria de desempenho do aparelho (aparelhos mais fortes toleram
// sensibilidades mais altas com conforto; mais fracos ficam melhor um pouco abaixo)
const TIER_FACTOR = { baixo: 0.9, medio: 1.0, alto: 1.08 };
const TIER_DPI = { baixo: 400, medio: 500, alto: 600 };
const PREF_DPI_OFFSET = { baixa: -50, media: 0, alta: 50 };

// ---- Estilo de jogo ----
// Cada estilo aplica um pequeno multiplicador por categoria de mira em cima
// da configuração base, sem descaracterizar a preferência baixa/média/alta
// escolhida antes.
const PLAYSTYLES = [
  { key: "agressivo", label: "Agressivo / Rush", icon: "⚡", hint: "Entra na frente, busca confronto direto e reage rápido nos tiros de perto" },
  { key: "sniper", label: "Sniper / Precisão", icon: "🎯", hint: "Prefere engajar de longe, valoriza estabilidade na mira 4x e na AWM" },
  { key: "suporte", label: "Suporte / Recuado", icon: "🛡️", hint: "Joga mais posicionado, cobre o time e evita entrar na frente" },
  { key: "equilibrado", label: "Equilibrado", icon: "⚖️", hint: "Se adapta a qualquer situação sem exagerar em nenhum estilo" },
];

const PLAYSTYLE_FACTOR = {
  agressivo: { geral: 1.1, redDot: 1.12, scope2x: 1.04, scope4x: 0.97, awm: 0.95, freeLook: 1.14 },
  sniper: { geral: 0.95, redDot: 0.93, scope2x: 0.98, scope4x: 1.07, awm: 1.12, freeLook: 0.93 },
  suporte: { geral: 0.93, redDot: 0.95, scope2x: 0.96, scope4x: 0.97, awm: 0.97, freeLook: 0.9 },
  equilibrado: { geral: 1, redDot: 1, scope2x: 1, scope4x: 1, awm: 1, freeLook: 1 },
};

// Tamanho de botão sugerido por estilo (jogadores agressivos tendem a preferir
// botões um pouco maiores para reação rápida; snipers preferem botões um
// pouco menores para ter mais tela livre de mira).
const BUTTON_SIZE_BASE = { agressivo: 46, sniper: 34, suporte: 38, equilibrado: 40 };

// ---- Inspiração em famosos do Free Fire ----
// Aplica um viés leve e opcional sobre a configuração, baseado no estilo de
// jogo publicamente associado a cada criador de conteúdo/pro player. Não é a
// sensibilidade real e oficial de ninguém — apenas uma referência de estilo.
const FAMOUS_PLAYERS = [
  { key: "nobru", label: "Nobru", icon: "🏆", hint: "Campeão mundial e fundador da Fluxo — jogo agressivo e versátil", factor: { geral: 1.05, redDot: 1.06, freeLook: 1.05 } },
  { key: "cerol", label: "Cerol", icon: "🔥", hint: "Fundador da Fluxo, conhecido por jogadas ousadas de perto", factor: { redDot: 1.08, geral: 1.04, freeLook: 1.04 } },
  { key: "two9", label: "Two9", icon: "🎮", hint: "Referência no emulador, jogo técnico e consistente em qualquer distância", factor: { scope2x: 1.05, scope4x: 1.03, redDot: 1.02 } },
  { key: "marechal", label: "Marechal", icon: "🕷️", hint: "Conhecido pelas jogadas mecânicas precisas no mobile", factor: { redDot: 1.06, scope2x: 1.04, geral: 1.02 } },
  { key: "elgato", label: "El Gato", icon: "😼", hint: "Um dos pioneiros de conteúdo de FF no Brasil, jogo estratégico", factor: { geral: 1.02, freeLook: 1.03 } },
  { key: "nenhum", label: "Nenhum / pular", icon: "➖", hint: "Seguir sem se inspirar em nenhum jogador famoso", factor: {} },
];

// Base de marcas e modelos comuns no Brasil, classificados por categoria de
// desempenho (estimativa geral de mercado, não uma tabela oficial do jogo).
// A lista cobre a grande maioria dos lançamentos recentes e mais usados de
// cada marca, mas não é literalmente exaustiva de todo aparelho já lançado.
const DEVICE_DB = {
  "Samsung": [
    { model: "Galaxy A03", tier: "baixo" },
    { model: "Galaxy A03s", tier: "baixo" },
    { model: "Galaxy A03 Core", tier: "baixo" },
    { model: "Galaxy A04", tier: "baixo" },
    { model: "Galaxy A04s", tier: "baixo" },
    { model: "Galaxy A04e", tier: "baixo" },
    { model: "Galaxy A05", tier: "baixo" },
    { model: "Galaxy A05s", tier: "baixo" },
    { model: "Galaxy A06", tier: "baixo" },
    { model: "Galaxy A06 5G", tier: "baixo" },
    { model: "Galaxy A07", tier: "baixo" },
    { model: "Galaxy A13", tier: "baixo" },
    { model: "Galaxy A14", tier: "baixo" },
    { model: "Galaxy A15", tier: "baixo" },
    { model: "Galaxy A16", tier: "baixo" },
    { model: "Galaxy A17", tier: "baixo" },
    { model: "Galaxy M13", tier: "baixo" },
    { model: "Galaxy M14", tier: "baixo" },
    { model: "Galaxy M15", tier: "baixo" },
    { model: "Galaxy A23", tier: "medio" },
    { model: "Galaxy A24", tier: "medio" },
    { model: "Galaxy A25", tier: "medio" },
    { model: "Galaxy A26", tier: "medio" },
    { model: "Galaxy A32", tier: "medio" },
    { model: "Galaxy A34", tier: "medio" },
    { model: "Galaxy A54", tier: "medio" },
    { model: "Galaxy A35", tier: "medio" },
    { model: "Galaxy A55", tier: "medio" },
    { model: "Galaxy A36", tier: "medio" },
    { model: "Galaxy A56", tier: "medio" },
    { model: "Galaxy M34", tier: "medio" },
    { model: "Galaxy M54", tier: "medio" },
    { model: "Galaxy M35", tier: "medio" },
    { model: "Galaxy M55", tier: "medio" },
    { model: "Galaxy S21", tier: "medio" },
    { model: "Galaxy S21 FE", tier: "medio" },
    { model: "Galaxy S22", tier: "alto" },
    { model: "Galaxy S22+", tier: "alto" },
    { model: "Galaxy S22 Ultra", tier: "alto" },
    { model: "Galaxy S23", tier: "alto" },
    { model: "Galaxy S23+", tier: "alto" },
    { model: "Galaxy S23 FE", tier: "alto" },
    { model: "Galaxy S23 Ultra", tier: "alto" },
    { model: "Galaxy S24", tier: "alto" },
    { model: "Galaxy S24+", tier: "alto" },
    { model: "Galaxy S24 Ultra", tier: "alto" },
    { model: "Galaxy S25", tier: "alto" },
    { model: "Galaxy S25+", tier: "alto" },
    { model: "Galaxy S25 Ultra", tier: "alto" },
    { model: "Galaxy Z Flip5", tier: "alto" },
    { model: "Galaxy Z Flip6", tier: "alto" },
    { model: "Galaxy Z Fold5", tier: "alto" },
    { model: "Galaxy Z Fold6", tier: "alto" },
  ],
  "Motorola": [
    { model: "Moto E13", tier: "baixo" },
    { model: "Moto E14", tier: "baixo" },
    { model: "Moto E15", tier: "baixo" },
    { model: "Moto E22", tier: "baixo" },
    { model: "Moto E32", tier: "baixo" },
    { model: "Moto G04", tier: "baixo" },
    { model: "Moto G05", tier: "baixo" },
    { model: "Moto G13", tier: "baixo" },
    { model: "Moto G14", tier: "baixo" },
    { model: "Moto G22", tier: "baixo" },
    { model: "Moto G32", tier: "baixo" },
    { model: "Moto G23", tier: "baixo" },
    { model: "Moto G24", tier: "baixo" },
    { model: "Moto G34", tier: "medio" },
    { model: "Moto G35", tier: "medio" },
    { model: "Moto G45", tier: "medio" },
    { model: "Moto G55", tier: "medio" },
    { model: "Moto G54", tier: "medio" },
    { model: "Moto G84", tier: "medio" },
    { model: "Moto G73", tier: "medio" },
    { model: "Moto G93", tier: "medio" },
    { model: "Moto G75", tier: "medio" },
    { model: "Moto G85", tier: "medio" },
    { model: "Edge 30", tier: "medio" },
    { model: "Edge 30 Neo", tier: "medio" },
    { model: "Edge 40", tier: "medio" },
    { model: "Edge 40 Neo", tier: "medio" },
    { model: "Edge 50", tier: "alto" },
    { model: "Edge 50 Fusion", tier: "alto" },
    { model: "Edge 50 Pro", tier: "alto" },
    { model: "Edge 50 Ultra", tier: "alto" },
    { model: "Edge 60", tier: "alto" },
    { model: "Edge 60 Fusion", tier: "alto" },
    { model: "Edge 60 Pro", tier: "alto" },
    { model: "Razr 40 série", tier: "alto" },
    { model: "Razr 50 série", tier: "alto" },
    { model: "Razr 60 série", tier: "alto" },
  ],
  "Xiaomi / Redmi / POCO": [
    { model: "Redmi 9A", tier: "baixo" },
    { model: "Redmi 10A", tier: "baixo" },
    { model: "Redmi 10C", tier: "baixo" },
    { model: "Redmi 12C", tier: "baixo" },
    { model: "Redmi 12", tier: "baixo" },
    { model: "Redmi 13C", tier: "baixo" },
    { model: "Redmi 14C", tier: "baixo" },
    { model: "Redmi A2", tier: "baixo" },
    { model: "Redmi A3", tier: "baixo" },
    { model: "Redmi A4", tier: "baixo" },
    { model: "POCO C65", tier: "baixo" },
    { model: "POCO C71", tier: "baixo" },
    { model: "POCO C75", tier: "baixo" },
    { model: "Redmi Note 11", tier: "medio" },
    { model: "Redmi Note 12", tier: "medio" },
    { model: "Redmi Note 13", tier: "medio" },
    { model: "Redmi Note 13 Pro", tier: "medio" },
    { model: "Redmi Note 14", tier: "medio" },
    { model: "Redmi Note 14 Pro", tier: "medio" },
    { model: "POCO M5", tier: "medio" },
    { model: "POCO M6", tier: "medio" },
    { model: "POCO X5", tier: "medio" },
    { model: "POCO X6", tier: "medio" },
    { model: "POCO X7", tier: "medio" },
    { model: "Xiaomi 12 Lite", tier: "medio" },
    { model: "Xiaomi 13 Lite", tier: "medio" },
    { model: "POCO F5", tier: "alto" },
    { model: "POCO F6", tier: "alto" },
    { model: "POCO F5 Pro", tier: "alto" },
    { model: "POCO F6 Pro", tier: "alto" },
    { model: "POCO F7", tier: "alto" },
    { model: "Xiaomi 13", tier: "alto" },
    { model: "Xiaomi 13T", tier: "alto" },
    { model: "Xiaomi 14", tier: "alto" },
    { model: "Xiaomi 14T", tier: "alto" },
    { model: "Xiaomi 15", tier: "alto" },
    { model: "Xiaomi 15 Ultra", tier: "alto" },
  ],
  "Realme": [
    { model: "Realme C51", tier: "baixo" },
    { model: "Realme C53", tier: "baixo" },
    { model: "Realme C55", tier: "baixo" },
    { model: "Realme C61", tier: "baixo" },
    { model: "Realme C63", tier: "baixo" },
    { model: "Realme C65", tier: "baixo" },
    { model: "Realme C67", tier: "baixo" },
    { model: "Realme C69", tier: "baixo" },
    { model: "Realme C75", tier: "baixo" },
    { model: "Realme C75x", tier: "baixo" },
    { model: "Realme Note 50", tier: "baixo" },
    { model: "Realme Note 60", tier: "baixo" },
    { model: "Realme Narzo série", tier: "baixo" },
    { model: "Realme 10", tier: "medio" },
    { model: "Realme 11", tier: "medio" },
    { model: "Realme 12", tier: "medio" },
    { model: "Realme 12 Pro", tier: "medio" },
    { model: "Realme 12 Pro+", tier: "medio" },
    { model: "Realme 13", tier: "medio" },
    { model: "Realme 13 Pro", tier: "medio" },
    { model: "Realme 13 Pro+", tier: "medio" },
    { model: "Realme 14", tier: "medio" },
    { model: "Realme 14 Pro", tier: "medio" },
    { model: "Realme 14 Pro+", tier: "medio" },
    { model: "Realme 14T", tier: "medio" },
    { model: "Realme 15", tier: "medio" },
    { model: "Realme 15T", tier: "medio" },
    { model: "Realme 15 Pro", tier: "medio" },
    { model: "Realme 16", tier: "alto" },
    { model: "Realme 16 Pro+", tier: "alto" },
    { model: "Realme GT Neo série", tier: "alto" },
    { model: "Realme GT 5", tier: "alto" },
    { model: "Realme GT 6", tier: "alto" },
    { model: "Realme GT 7", tier: "alto" },
  ],
  "Apple": [
    { model: "iPhone 7", tier: "baixo" },
    { model: "iPhone 7 Plus", tier: "baixo" },
    { model: "iPhone 8", tier: "baixo" },
    { model: "iPhone 8 Plus", tier: "baixo" },
    { model: "iPhone X", tier: "medio" },
    { model: "iPhone XS", tier: "medio" },
    { model: "iPhone XS Max", tier: "medio" },
    { model: "iPhone XR", tier: "medio" },
    { model: "iPhone SE (1ª geração)", tier: "medio" },
    { model: "iPhone SE (2ª geração)", tier: "medio" },
    { model: "iPhone SE (3ª geração)", tier: "medio" },
    { model: "iPhone 11", tier: "medio" },
    { model: "iPhone 11 Pro", tier: "alto" },
    { model: "iPhone 11 Pro Max", tier: "alto" },
    { model: "iPhone 12", tier: "alto" },
    { model: "iPhone 12 Mini", tier: "alto" },
    { model: "iPhone 12 Pro", tier: "alto" },
    { model: "iPhone 12 Pro Max", tier: "alto" },
    { model: "iPhone 13", tier: "alto" },
    { model: "iPhone 13 Mini", tier: "alto" },
    { model: "iPhone 13 Pro", tier: "alto" },
    { model: "iPhone 13 Pro Max", tier: "alto" },
    { model: "iPhone 14", tier: "alto" },
    { model: "iPhone 14 Plus", tier: "alto" },
    { model: "iPhone 14 Pro", tier: "alto" },
    { model: "iPhone 14 Pro Max", tier: "alto" },
    { model: "iPhone 15", tier: "alto" },
    { model: "iPhone 15 Plus", tier: "alto" },
    { model: "iPhone 15 Pro", tier: "alto" },
    { model: "iPhone 15 Pro Max", tier: "alto" },
    { model: "iPhone 16", tier: "alto" },
    { model: "iPhone 16 Plus", tier: "alto" },
    { model: "iPhone 16e", tier: "alto" },
    { model: "iPhone 16 Pro", tier: "alto" },
    { model: "iPhone 16 Pro Max", tier: "alto" },
    { model: "iPhone Air", tier: "alto" },
    { model: "iPhone 17", tier: "alto" },
    { model: "iPhone 17e", tier: "alto" },
    { model: "iPhone 17 Pro", tier: "alto" },
    { model: "iPhone 17 Pro Max", tier: "alto" },
  ],
  "Google": [
    { model: "Pixel 6a", tier: "medio" },
    { model: "Pixel 7a", tier: "medio" },
    { model: "Pixel 7", tier: "alto" },
    { model: "Pixel 7 Pro", tier: "alto" },
    { model: "Pixel 8", tier: "alto" },
    { model: "Pixel 8a", tier: "alto" },
    { model: "Pixel 8 Pro", tier: "alto" },
    { model: "Pixel 9", tier: "alto" },
    { model: "Pixel 9a", tier: "alto" },
    { model: "Pixel 9 Pro", tier: "alto" },
    { model: "Pixel 9 Pro XL", tier: "alto" },
  ],
  "Infinix": [
    { model: "Smart 7 série", tier: "baixo" },
    { model: "Smart 8 série", tier: "baixo" },
    { model: "Smart 9 série", tier: "baixo" },
    { model: "Hot 30", tier: "baixo" },
    { model: "Hot 40", tier: "baixo" },
    { model: "Hot 50", tier: "baixo" },
    { model: "Hot 12", tier: "baixo" },
    { model: "Hot 20", tier: "baixo" },
    { model: "Note 30", tier: "medio" },
    { model: "Note 40", tier: "medio" },
    { model: "Note 12", tier: "medio" },
    { model: "Note 20", tier: "medio" },
    { model: "Note 50", tier: "medio" },
    { model: "Zero 30 série", tier: "alto" },
    { model: "Zero 40 série", tier: "alto" },
    { model: "Zero 50 série", tier: "alto" },
    { model: "GT 10", tier: "alto" },
    { model: "GT 20 Pro", tier: "alto" },
  ],
  "Asus": [
    { model: "Zenfone 9", tier: "medio" },
    { model: "Zenfone 10", tier: "medio" },
    { model: "Zenfone 11", tier: "alto" },
    { model: "Zenfone 12", tier: "alto" },
    { model: "ROG Phone 7", tier: "alto" },
    { model: "ROG Phone 8", tier: "alto" },
    { model: "ROG Phone 9", tier: "alto" },
  ],
  "Huawei": [
    { model: "Y6", tier: "baixo" },
    { model: "Y7", tier: "baixo" },
    { model: "Y9", tier: "baixo" },
    { model: "Nova 9", tier: "medio" },
    { model: "Nova 10", tier: "medio" },
    { model: "Nova 11", tier: "medio" },
    { model: "Nova 12", tier: "medio" },
    { model: "Nova 13", tier: "medio" },
    { model: "P50", tier: "alto" },
    { model: "P60", tier: "alto" },
    { model: "Mate 50 série", tier: "alto" },
    { model: "Mate 60 série", tier: "alto" },
    { model: "Mate 70 série", tier: "alto" },
  ],
  "Oppo": [
    { model: "A17", tier: "baixo" },
    { model: "A18", tier: "baixo" },
    { model: "A58", tier: "baixo" },
    { model: "A3 série", tier: "baixo" },
    { model: "A5 série", tier: "baixo" },
    { model: "A78", tier: "medio" },
    { model: "A79", tier: "medio" },
    { model: "Reno 8", tier: "medio" },
    { model: "Reno 10", tier: "medio" },
    { model: "Reno 11", tier: "medio" },
    { model: "Reno 12", tier: "medio" },
    { model: "Reno 13", tier: "medio" },
    { model: "Find X6", tier: "alto" },
    { model: "Find X7", tier: "alto" },
    { model: "Find X8", tier: "alto" },
  ],
  "vivo": [
    { model: "Y17s", tier: "baixo" },
    { model: "Y27", tier: "baixo" },
    { model: "Y28", tier: "baixo" },
    { model: "Y36", tier: "baixo" },
    { model: "Y29", tier: "baixo" },
    { model: "Y39", tier: "baixo" },
    { model: "V27", tier: "medio" },
    { model: "V29", tier: "medio" },
    { model: "V30", tier: "medio" },
    { model: "V40", tier: "medio" },
    { model: "X90 série", tier: "alto" },
    { model: "X100 série", tier: "alto" },
    { model: "X200 série", tier: "alto" },
  ],
  "OnePlus": [
    { model: "Nord 3", tier: "medio" },
    { model: "Nord N30", tier: "medio" },
    { model: "Nord CE 4", tier: "medio" },
    { model: "Nord 4", tier: "medio" },
    { model: "Nord 5", tier: "medio" },
    { model: "OnePlus 11", tier: "alto" },
    { model: "OnePlus 12", tier: "alto" },
    { model: "OnePlus 13", tier: "alto" },
  ],
  "Positivo / Multilaser": [
    { model: "Twist", tier: "baixo" },
    { model: "Twist 2", tier: "baixo" },
    { model: "Twist 4", tier: "baixo" },
    { model: "Kids série", tier: "baixo" },
    { model: "Multilaser G", tier: "baixo" },
    { model: "Multilaser F Pro", tier: "baixo" },
    { model: "Multilaser H", tier: "baixo" },
    { model: "Positivo Pro série", tier: "medio" },
  ],
};

const PREF_LABELS = { baixa: "Baixa", media: "Média", alta: "Alta" };

const BRANDS = Object.keys(DEVICE_DB);

// Lista plana de todos os modelos de todas as marcas, usada para permitir que
// o usuário pesquise direto pelo modelo (ex: "A06", "iPhone XR", "Realme 12")
// sem precisar escolher a marca primeiro.
const ALL_MODELS = Object.entries(DEVICE_DB).flatMap(([brand, models]) =>
  models.map((entry) => ({ brand, ...entry }))
);

function clamp(n) {
  return Math.max(0, Math.min(MAX_SENS, Math.round(n)));
}
function clampDpi(n) {
  return Math.max(100, Math.min(1000, Math.round(n)));
}
function clampButtonSize(n) {
  return Math.max(30, Math.min(50, Math.round(n)));
}

function defaultConfig() {
  return { ...BASE_PREF.media, dpi: 500, buttonSize: 40 };
}

function generateConfig(pref, tier, style, player, jitter = false) {
  const base = BASE_PREF[pref] || BASE_PREF.media;
  const factor = TIER_FACTOR[tier] ?? 1;
  const styleFactor = PLAYSTYLE_FACTOR[style] || PLAYSTYLE_FACTOR.equilibrado;
  const playerEntry = FAMOUS_PLAYERS.find((p) => p.key === player);
  const playerFactor = (playerEntry && playerEntry.factor) || {};

  const cfg = {};
  CATEGORIES.forEach((c) => {
    let val = base[c.key] * factor * (styleFactor[c.key] || 1) * (playerFactor[c.key] || 1);
    if (jitter) {
      const range = val * 0.14;
      val += (Math.random() * 2 - 1) * range;
    }
    cfg[c.key] = clamp(val);
  });

  let dpi = TIER_DPI[tier] + PREF_DPI_OFFSET[pref];
  if (jitter) dpi += Math.round((Math.random() * 2 - 1) * 45);
  cfg.dpi = clampDpi(dpi);

  let buttonSize = BUTTON_SIZE_BASE[style] ?? 40;
  if (jitter) buttonSize += Math.round((Math.random() * 2 - 1) * 2);
  cfg.buttonSize = clampButtonSize(buttonSize);

  return cfg;
}

function encodeConfig(name, cfg) {
  const payload = { n: name, v: cfg };
  return btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
}

function decodeConfig(code) {
  try {
    const payload = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
    if (!payload || typeof payload.v !== "object") return null;
    const cfg = {};
    CATEGORIES.forEach((c) => {
      cfg[c.key] = clamp(Number(payload.v[c.key]) || 0);
    });
    cfg.dpi = clampDpi(Number(payload.v.dpi) || 500);
    cfg.buttonSize = clampButtonSize(Number(payload.v.buttonSize) || 40);
    return { name: payload.n || "Config importada", cfg };
  } catch {
    return null;
  }
}

// Aplica uma pequena animação de "pulso" no elemento clicado, sem interferir
// no restante da lógica do handler original.
function withPulse(handler) {
  return (e) => {
    const el = e.currentTarget;
    el.classList.remove("pulse-anim");
    // força reflow para permitir reiniciar a animação em cliques seguidos
    void el.offsetWidth;
    el.classList.add("pulse-anim");
    handler(e);
  };
}

// Regras de palavras-chave usadas pelo assistente local para interpretar a
// descrição em texto livre do jogador e decidir quais categorias ajustar e
// em que direção. Cada regra: termos que disparam, campos afetados,
// direção (1 = aumentar/deixar mais leve, -1 = diminuir/deixar mais pesado)
// e a explicação mostrada ao jogador.
const ASSISTANT_RULES = [
  {
    terms: ["muito pesada", "muito pesado", "pesada demais", "pesado demais", "dura pra mover", "difícil de mover", "dificil de mover"],
    fields: ["geral", "redDot", "freeLook"],
    dir: 1,
    explicacao: "Deixei a mira geral e o free look mais leves, já que a sensibilidade estava pesada demais pra você.",
  },
  {
    terms: ["muito leve", "muito rápida", "muito rapida", "passa direto", "não consigo parar", "nao consigo parar", "escorrega"],
    fields: ["geral", "redDot", "freeLook"],
    dir: -1,
    explicacao: "Reduzi a mira geral e o free look para dar mais controle, já que estava rápida demais.",
  },
  {
    terms: ["perto", "close", "hip fire", "corpo a corpo"],
    fields: ["redDot", "geral"],
    dir: 1,
    explicacao: "Aumentei a mira geral e o red dot para reagir mais rápido nos combates de perto.",
  },
  {
    terms: ["longe", "sniper", "awm", "kar98", "m24", "quickscope"],
    fields: ["awm", "scope4x"],
    dir: -1,
    explicacao: "Diminuí a sniper e a mira 4x para dar mais precisão e estabilidade em tiros de longa distância.",
  },
  {
    terms: ["recuo", "controlar a arma", "sobe muito", "puxa pra cima"],
    fields: ["scope4x", "awm", "redDot"],
    dir: -1,
    explicacao: "Reduzi a mira 4x, sniper e red dot para facilitar o controle de recuo.",
  },
  {
    terms: ["mira 2x", "media distancia", "média distância", "2x"],
    fields: ["scope2x"],
    dir: -1,
    explicacao: "Ajustei a mira 2x para ficar mais estável em engajamentos de média distância.",
  },
  {
    terms: ["free look", "olhar ao redor", "olhar em volta", "câmera lenta", "camera lenta"],
    fields: ["freeLook"],
    dir: 1,
    explicacao: "Aumentei o free look para você olhar ao redor mais rápido.",
  },
  {
    terms: ["mira 4x", "4x"],
    fields: ["scope4x"],
    dir: -1,
    explicacao: "Ajustei a mira 4x para ficar mais precisa.",
  },
  {
    terms: ["botão", "botao", "botões", "botoes", "hud", "muito pequeno", "aperto errado", "clico errado"],
    fields: ["buttonSize"],
    dir: 1,
    explicacao: "Aumentei um pouco o tamanho dos botões para facilitar os toques.",
  },
];

// Gera um novo ajuste de sensibilidade a partir de uma descrição em texto
// livre do jogador (usada tanto pelo assistente manual quanto pela pesquisa
// de satisfação no final da página). Roda 100% localmente, sem depender de
// nenhuma API externa nem de chave de acesso — funciona em qualquer lugar
// onde o site for hospedado.
async function requestSensiAdjustment(config, text) {
  // pequena espera artificial só para dar a sensação de processamento
  await new Promise((resolve) => setTimeout(resolve, 450));

  const lower = text.toLowerCase();
  // Termos de uma palavra só usam correspondência de palavra inteira (evita
  // falso positivo como "perto" casando dentro de "aperto"). Termos com
  // espaço (frases) continuam usando correspondência por trecho, que já é
  // segura nesse caso.
  const words = lower.split(/[^a-zà-úãõâêîôûéíóúüç0-9]+/i).filter(Boolean);
  const hasTerm = (term) => (term.includes(" ") ? lower.includes(term) : words.includes(term));
  const matched = ASSISTANT_RULES.filter((rule) => rule.terms.some(hasTerm));

  const nextConfig = { ...config };

  if (matched.length === 0) {
    // Nenhuma palavra-chave reconhecida: aplica um ajuste leve e equilibrado
    // em toda a configuração, mantendo o jogador com uma sensação de resposta.
    CATEGORIES.forEach((c) => {
      const nudge = (Math.random() * 2 - 1) * config[c.key] * 0.06;
      nextConfig[c.key] = clamp(config[c.key] + nudge);
    });
    return {
      nextConfig,
      explicacao:
        "Não identifiquei um problema específico na sua descrição, então fiz um ajuste leve geral. Tente descrever algo como \"muito pesada\", \"perco tiro de perto\" ou \"difícil mirar na sniper\" para um ajuste mais preciso.",
    };
  }

  const affected = new Set();
  matched.forEach((rule) => {
    rule.fields.forEach((field) => {
      affected.add(field);
      const current = config[field];
      if (field === "buttonSize") {
        nextConfig.buttonSize = clampButtonSize(current + 3 * rule.dir);
        return;
      }
      const delta = current * 0.16 * rule.dir;
      nextConfig[field] = clamp(current + delta);
    });
  });

  const explicacao = matched.map((r) => r.explicacao).join(" ");
  return { nextConfig, explicacao };
}

function RangeSlider({ field, value, onChange, unit }) {
  const pct = ((value - field.min) / (field.max - field.min)) * 100;
  return (
    <div className="slider-row">
      <div className="slider-label-row">
        <span className="slider-name">{field.label}</span>
        <span className="slider-value">{value}{unit || ""}</span>
      </div>
      <input
        type="range"
        min={field.min}
        max={field.max}
        step={field.step}
        value={value}
        onChange={(e) => onChange(field.key, Number(e.target.value))}
        className="slider-input"
        style={{ "--pct": `${pct}%` }}
        aria-label={field.label}
      />
      <p className="slider-hint">{field.hint}</p>
    </div>
  );
}

export default function SensiAiFF() {
  const [config, setConfig] = useState(defaultConfig());
  const [onboarded, setOnboarded] = useState(false);
  const [onboardStep, setOnboardStep] = useState("pref");
  const [selPref, setSelPref] = useState(null);
  const [selStyle, setSelStyle] = useState(null);
  const [selPlayer, setSelPlayer] = useState(null);
  const [selBrand, setSelBrand] = useState(null);
  const [selTier, setSelTier] = useState(null);

  const [brandSearch, setBrandSearch] = useState("");
  const [modelSearch, setModelSearch] = useState("");

  const [regenCount, setRegenCount] = useState(0);

  const [importCode, setImportCode] = useState("");
  const [shareCode, setShareCode] = useState("");
  const [status, setStatus] = useState("");
  const [complaint, setComplaint] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  // ---- Pesquisa de satisfação (final da página) ----
  const [feedbackChoice, setFeedbackChoice] = useState(null); // null | "sim" | "nao"
  const [feedbackText, setFeedbackText] = useState("");
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [feedbackDone, setFeedbackDone] = useState(false);

  // ---- Splash / animação de abertura ----
  const [splashHiding, setSplashHiding] = useState(false);
  const [splashDone, setSplashDone] = useState(false);
  useEffect(() => {
    const t1 = setTimeout(() => setSplashHiding(true), 1150);
    const t2 = setTimeout(() => setSplashDone(true), 1650);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  const updateValue = (key, value) => {
    setConfig((c) => ({
      ...c,
      [key]: key === "dpi" ? clampDpi(value) : key === "buttonSize" ? clampButtonSize(value) : clamp(value),
    }));
  };

  const pickPreference = (pref) => {
    setSelPref(pref);
    setOnboardStep("style");
  };

  const pickStyle = (style) => {
    setSelStyle(style);
    setOnboardStep("player");
  };

  const pickPlayer = (player) => {
    setSelPlayer(player);
    setOnboardStep("brand");
    setBrandSearch("");
  };

  const pickBrand = (brand) => {
    setSelBrand(brand);
    setOnboardStep("model");
    setModelSearch("");
  };

  const pickModel = (modelEntry) => {
    const style = selStyle || "equilibrado";
    const player = selPlayer || "nenhum";
    const cfg = generateConfig(selPref, modelEntry.tier, style, player);
    setConfig(cfg);
    setSelTier(modelEntry.tier);
    setRegenCount(0);
    setOnboarded(true);
    setStatus(buildGeneratedStatus(selPref, style, player, selBrand, modelEntry.model, cfg));
  };

  const pickModelDirect = (brand, modelEntry) => {
    const pref = selPref || "media";
    const style = selStyle || "equilibrado";
    const player = selPlayer || "nenhum";
    const cfg = generateConfig(pref, modelEntry.tier, style, player);
    setSelPref(pref);
    setSelStyle(style);
    setSelPlayer(player);
    setSelBrand(brand);
    setConfig(cfg);
    setSelTier(modelEntry.tier);
    setRegenCount(0);
    setOnboarded(true);
    setStatus(buildGeneratedStatus(pref, style, player, brand, modelEntry.model, cfg));
  };

  const skipOnboarding = () => {
    setConfig(defaultConfig());
    setSelPref("media");
    setSelStyle("equilibrado");
    setSelPlayer("nenhum");
    setSelTier("medio");
    setRegenCount(0);
    setOnboarded(true);
  };

  const restartOnboarding = () => {
    setOnboarded(false);
    setOnboardStep("pref");
    setSelPref(null);
    setSelStyle(null);
    setSelPlayer(null);
    setSelBrand(null);
    setSelTier(null);
    setStatus("");
  };

  const regenerateSensitivity = () => {
    if (regenCount >= MAX_REGEN) {
      setStatus(`Limite de ${MAX_REGEN} gerações atingido. Ajuste manualmente ou troque de sensibilidade.`);
      return;
    }
    const pref = selPref || "media";
    const tier = selTier || "medio";
    const style = selStyle || "equilibrado";
    const player = selPlayer || "nenhum";
    const cfg = generateConfig(pref, tier, style, player, true);
    setConfig(cfg);
    setRegenCount((n) => n + 1);
    setStatus(`Nova sensibilidade gerada (${regenCount + 1}/${MAX_REGEN}).`);
  };

  const askAssistant = async () => {
    const text = complaint.trim();
    if (!text) {
      setStatus("Descreve o que você tá sentindo na sensi pra eu ajustar.");
      return;
    }
    setAiLoading(true);
    setStatus("Analisando o que você descreveu...");
    try {
      const { nextConfig, explicacao } = await requestSensiAdjustment(config, text);
      setConfig(nextConfig);
      setStatus(explicacao);
    } catch {
      setStatus("Não consegui processar seu pedido agora. Tente descrever de outro jeito ou ajuste manualmente.");
    }
    setAiLoading(false);
  };

  const chooseFeedback = (choice) => {
    setFeedbackChoice(choice);
    setFeedbackDone(false);
    if (choice === "sim") {
      setStatus("Que bom! Fico feliz que a sensibilidade ficou boa pra você.");
    }
  };

  const submitFeedback = async () => {
    const text = feedbackText.trim();
    if (!text) {
      setStatus("Conta pra mim o que aconteceu com a sensibilidade pra eu poder ajustar.");
      return;
    }
    setFeedbackLoading(true);
    setStatus("Ajustando a sensibilidade perfeita com base no que você contou...");
    try {
      const { nextConfig, explicacao } = await requestSensiAdjustment(config, text);
      setConfig(nextConfig);
      setStatus(explicacao);
      setFeedbackDone(true);
      setFeedbackText("");
    } catch {
      setStatus("Não consegui ajustar agora. Tenta descrever de outro jeito.");
    }
    setFeedbackLoading(false);
  };

  const generateShareCode = () => {
    setShareCode(encodeConfig("Configuração Sensi AI FF", config));
    setStatus("Código de compartilhamento gerado abaixo.");
  };

  const importFromCode = () => {
    const decoded = decodeConfig(importCode);
    if (!decoded) {
      setStatus("Código inválido. Confira e tente novamente.");
      return;
    }
    setConfig(decoded.cfg);
    setStatus(`Configuração "${decoded.name}" importada.`);
    setImportCode("");
  };

  const filteredBrands = BRANDS.filter((b) =>
    b.toLowerCase().includes(brandSearch.trim().toLowerCase())
  );

  // Permite pesquisar direto pelo modelo (ex: "A06", "iPhone XR", "Realme 12")
  // sem precisar escolher a marca primeiro. Só ativa com 2+ caracteres pra
  // não listar tudo de cara.
  const modelQuery = brandSearch.trim().toLowerCase();
  const filteredModelsGlobal =
    modelQuery.length >= 2
      ? ALL_MODELS.filter((entry) =>
          `${entry.brand} ${entry.model}`.toLowerCase().includes(modelQuery)
        ).slice(0, 12)
      : [];
  const filteredModels = selBrand
    ? DEVICE_DB[selBrand].filter((entry) =>
        entry.model.toLowerCase().includes(modelSearch.trim().toLowerCase())
      )
    : [];

  const styleLabel = (key) => (PLAYSTYLES.find((s) => s.key === key) || {}).label || "Equilibrado";
  const playerLabel = (key) => (FAMOUS_PLAYERS.find((p) => p.key === key) || {}).label || "Nenhum";

  return (
    <div className="app-root">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Rajdhani:wght@500;600;700&family=Sora:wght@400;500;600&display=swap');

        * { box-sizing: border-box; }

        .app-root {
          --bg: #000000;
          --panel: #150A0A;
          --panel2: #1C0D0D;
          --line: #341414;
          --red: #FF3B4E;
          --red-deep: #8E1B24;
          --ember: #FF7A59;
          --text: #F5EDEB;
          --muted: #9C7A78;
          background: var(--bg);
          min-height: 100vh;
          font-family: 'Sora', sans-serif;
          color: var(--text);
          padding: 28px 18px 60px;
          position: relative;
        }
        .shell { max-width: 900px; margin: 0 auto; }

        /* ---- Splash de abertura ---- */
        .splash-overlay {
          position: fixed;
          inset: 0;
          z-index: 80;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          background: #000000;
          transition: opacity 0.5s ease;
          opacity: 1;
        }
        .splash-out { opacity: 0; pointer-events: none; }
        .splash-glow {
          position: absolute;
          width: 320px;
          height: 320px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(255,59,78,0.38), transparent 70%);
          animation: glowPulse 1.7s ease-in-out infinite;
        }
        @keyframes glowPulse {
          0%, 100% { transform: scale(1); opacity: 0.55; }
          50% { transform: scale(1.18); opacity: 1; }
        }
        .splash-logo {
          font-family: 'Rajdhani', sans-serif;
          font-weight: 700;
          font-size: clamp(36px, 9vw, 64px);
          letter-spacing: 0.06em;
          color: var(--text);
          animation: splashPop 0.85s cubic-bezier(.34,1.56,.64,1) both;
          position: relative;
        }
        .splash-logo span { color: var(--red); }
        .splash-sub {
          margin-top: 10px;
          font-family: 'Rajdhani', sans-serif;
          letter-spacing: 0.3em;
          font-size: 12px;
          color: var(--muted);
          animation: fadeInUp 0.6s ease 0.35s both;
          position: relative;
        }
        @keyframes splashPop {
          0% { opacity: 0; transform: scale(0.55) translateY(10px); }
          60% { opacity: 1; transform: scale(1.08); }
          100% { transform: scale(1); }
        }

        /* ---- Entrada suave do conteúdo principal ---- */
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(14px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .hero { animation: fadeInUp 0.6s ease both; }
        .panel { animation: fadeInUp 0.55s ease both; }

        /* ---- Animação de clique (pulso) ---- */
        @keyframes pulseClick {
          0% { transform: scale(1); box-shadow: 0 0 0 rgba(255,59,78,0); }
          35% { transform: scale(0.93); box-shadow: 0 0 20px rgba(255,59,78,0.6); }
          100% { transform: scale(1); box-shadow: 0 0 0 rgba(255,59,78,0); }
        }
        .pulse-anim { animation: pulseClick 0.38s ease; }

        .hero {
          display: flex;
          flex-direction: column;
          gap: 6px;
          margin-bottom: 28px;
          border-bottom: 1px solid var(--line);
          padding-bottom: 22px;
          position: relative;
        }
        .eyebrow-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 8px;
        }
        .eyebrow {
          font-family: 'Rajdhani', sans-serif;
          letter-spacing: 0.3em;
          font-size: 12px;
          color: var(--ember);
          font-weight: 600;
        }
        .title {
          font-family: 'Rajdhani', sans-serif;
          font-weight: 700;
          font-size: clamp(34px, 7vw, 52px);
          letter-spacing: 0.02em;
          line-height: 1;
          margin: 4px 0 6px;
          color: var(--text);
          text-shadow: 0 0 26px rgba(255,59,78,0.25);
        }
        .title span { color: var(--red); }
        .credits {
          display: flex;
          flex-direction: column;
          gap: 1px;
          margin-bottom: 8px;
        }
        .credits span {
          font-family: 'Rajdhani', sans-serif;
          font-weight: 500;
          font-size: 11px;
          letter-spacing: 0.08em;
          color: var(--muted);
        }
        .subtitle {
          color: var(--muted);
          font-size: 15px;
          max-width: 560px;
        }
        .profile-chips {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
          margin-top: 12px;
        }
        .chip {
          font-family: 'Rajdhani', sans-serif;
          font-weight: 600;
          font-size: 12px;
          letter-spacing: 0.04em;
          color: var(--text);
          background: var(--panel2);
          border: 1px solid var(--line);
          border-radius: 999px;
          padding: 5px 12px;
        }
        .chip-accent { color: var(--ember); border-color: var(--red-deep); }

        .back-link {
          background: none;
          border: 1px solid var(--red-deep);
          color: var(--muted);
          border-radius: 8px;
          padding: 7px 12px;
          font-size: 13px;
          cursor: pointer;
          font-family: 'Sora', sans-serif;
        }
        .back-link:hover { border-color: var(--red); color: var(--text); }

        .grid {
          display: grid;
          grid-template-columns: 1.1fr 0.9fr;
          gap: 20px;
        }
        @media (max-width: 720px) {
          .grid { grid-template-columns: 1fr; }
        }

        .panel {
          background: linear-gradient(165deg, var(--panel) 0%, #120808 100%);
          border: 1px solid var(--line);
          border-radius: 16px;
          padding: 20px;
          box-shadow: 0 10px 30px -18px rgba(0,0,0,0.7);
          transition: border-color 0.2s ease, box-shadow 0.2s ease;
        }
        .panel:hover { border-color: #4a2020; }
        .panel + .panel { margin-top: 18px; }

        .panel-title {
          font-family: 'Rajdhani', sans-serif;
          font-weight: 600;
          font-size: 13px;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: var(--muted);
          margin-bottom: 14px;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .panel-title::before {
          content: "";
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: var(--red);
          box-shadow: 0 0 8px var(--red);
        }

        select, input[type="text"] {
          background: var(--panel2);
          border: 1px solid var(--line);
          color: var(--text);
          border-radius: 8px;
          padding: 9px 10px;
          font-family: 'Sora', sans-serif;
          font-size: 14px;
          transition: border-color 0.15s ease;
        }
        select:hover, input[type="text"]:hover { border-color: #4a2020; }
        .search-input { width: 100%; margin-bottom: 16px; box-sizing: border-box; }
        textarea {
          background: var(--panel2);
          border: 1px solid var(--line);
          color: var(--text);
          border-radius: 8px;
          padding: 9px 10px;
          font-family: 'Sora', sans-serif;
          font-size: 14px;
          width: 100%;
          resize: vertical;
          min-height: 64px;
          transition: border-color 0.15s ease;
        }
        textarea:hover { border-color: #4a2020; }

        button {
          font-family: 'Sora', sans-serif;
          font-weight: 600;
          font-size: 13px;
          border-radius: 8px;
          padding: 10px 16px;
          border: 1px solid transparent;
          cursor: pointer;
          transition: transform 0.08s ease, opacity 0.15s ease, box-shadow 0.2s ease;
        }
        button:active { transform: scale(0.97); }
        button:focus-visible, select:focus-visible, input:focus-visible, textarea:focus-visible {
          outline: 2px solid var(--ember);
          outline-offset: 2px;
        }
        .btn-primary { background: linear-gradient(135deg, var(--red), var(--red-deep)); color: #1A0505; box-shadow: 0 8px 22px -10px rgba(255,59,78,0.55); }
        .btn-primary:hover { opacity: 0.92; }
        .btn-primary:disabled { opacity: 0.5; cursor: default; box-shadow: none; }
        .btn-ghost {
          background: transparent;
          border-color: var(--red-deep);
          color: var(--text);
        }
        .btn-ghost:hover { border-color: var(--red); }
        .btn-ghost:disabled { opacity: 0.5; cursor: default; }
        .btn-secondary {
          background: var(--red-deep);
          color: var(--text);
          width: 100%;
        }
        .btn-secondary:hover { opacity: 0.9; }
        .btn-secondary:disabled { opacity: 0.5; cursor: default; }

        .regen-row { margin-top: 18px; padding-top: 16px; border-top: 1px dashed var(--line); }
        .regen-count { display:block; text-align:center; margin-top: 8px; font-size: 12px; color: var(--muted); }

        .slider-row { margin-bottom: 18px; }
        .slider-row:last-child { margin-bottom: 0; }
        .slider-label-row {
          display: flex;
          justify-content: space-between;
          font-family: 'Rajdhani', sans-serif;
          font-weight: 600;
          font-size: 15px;
        }
        .slider-value { color: var(--red); font-variant-numeric: tabular-nums; }
        .slider-hint { color: var(--muted); font-size: 12px; margin-top: 3px; }

        .slider-input {
          -webkit-appearance: none;
          width: 100%;
          height: 6px;
          border-radius: 999px;
          margin-top: 8px;
          background: linear-gradient(to right, var(--ember) 0%, var(--ember) var(--pct), var(--line) var(--pct), var(--line) 100%);
        }
        .slider-input::-webkit-slider-thumb {
          -webkit-appearance: none;
          width: 17px;
          height: 17px;
          border-radius: 50%;
          background: var(--red);
          border: 2px solid #1A0505;
          cursor: pointer;
          box-shadow: 0 0 10px rgba(255,59,78,0.7);
        }
        .slider-input::-moz-range-thumb {
          width: 17px;
          height: 17px;
          border-radius: 50%;
          background: var(--red);
          border: 2px solid #1A0505;
          cursor: pointer;
          box-shadow: 0 0 10px rgba(255,59,78,0.7);
        }

        .badge-panel {
          display: flex;
          flex-direction: column;
          gap: 4px;
          background: var(--panel2);
          border: 1px solid var(--line);
          border-radius: 12px;
          padding: 14px 16px;
          margin-bottom: 16px;
        }
        .badge-row { display: flex; align-items: baseline; justify-content: space-between; }
        .badge-label { font-family: 'Rajdhani', sans-serif; font-weight: 600; font-size: 13px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); }
        .badge-value { font-family: 'Rajdhani', sans-serif; font-weight: 700; font-size: 22px; color: var(--ember); }

        .save-row { display: flex; gap: 8px; margin-bottom: 12px; flex-wrap: wrap; }
        .save-row input { flex: 1; min-width: 140px; }

        .share-code {
          margin-top: 10px;
          word-break: break-all;
          background: var(--panel2);
          border: 1px solid var(--line);
          border-radius: 8px;
          padding: 10px;
          font-size: 12px;
          color: var(--ember);
          font-family: monospace;
        }

        .feedback-panel { margin-top: 18px; }
        .feedback-question {
          font-family: 'Rajdhani', sans-serif;
          font-weight: 600;
          font-size: 17px;
          margin: 0 0 14px;
        }
        .feedback-choices { display: flex; gap: 10px; flex-wrap: wrap; }
        .feedback-btn { flex: 1; min-width: 140px; }
        .feedback-btn-active { border-color: var(--red); color: var(--red); }
        .feedback-followup {
          margin-top: 16px;
          padding-top: 16px;
          border-top: 1px dashed var(--line);
        }
        .feedback-done {
          margin-top: 10px;
          color: var(--ember);
          font-size: 12px;
        }

        .status-bar {
          margin-top: 20px;
          min-height: 20px;
          color: var(--muted);
          font-size: 13px;
        }

        .onboard-screen {
          min-height: calc(100vh - 140px);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          gap: 22px;
          padding: 20px 10px;
        }
        .onboard-progress {
          display: flex;
          gap: 6px;
          margin-bottom: -6px;
        }
        .onboard-progress span {
          width: 26px;
          height: 4px;
          border-radius: 999px;
          background: var(--line);
          transition: background 0.2s ease;
        }
        .onboard-progress span.active { background: var(--red); box-shadow: 0 0 8px var(--red); }
        .onboard-question {
          font-family: 'Rajdhani', sans-serif;
          font-weight: 700;
          font-size: clamp(22px, 4.5vw, 30px);
          max-width: 480px;
        }
        .onboard-hook {
          font-family: 'Rajdhani', sans-serif;
          font-weight: 600;
          font-size: clamp(15px, 3vw, 18px);
          line-height: 1.4;
          color: var(--ember);
          max-width: 480px;
          margin: 0 0 -6px;
        }
        .onboard-search {
          width: 100%;
          max-width: 340px;
        }
        .onboard-hint-text {
          color: var(--muted);
          font-size: 12px;
          margin: -8px 0 0;
        }
        .onboard-options {
          display: flex;
          gap: 14px;
          flex-wrap: wrap;
          justify-content: center;
          max-width: 660px;
          max-height: 46vh;
          overflow-y: auto;
          padding: 4px;
        }
        .onboard-card {
          background: linear-gradient(165deg, var(--panel) 0%, #120808 100%);
          border: 1px solid var(--red-deep);
          border-radius: 14px;
          padding: 18px 22px;
          cursor: pointer;
          font-family: 'Rajdhani', sans-serif;
          font-weight: 600;
          font-size: 16px;
          color: var(--text);
          min-width: 130px;
          transition: border-color 0.15s ease, transform 0.12s ease, box-shadow 0.2s ease;
          animation: fadeInUp 0.4s ease both;
        }
        .onboard-card:hover { border-color: var(--red); transform: translateY(-2px); box-shadow: 0 10px 24px -14px rgba(255,59,78,0.5); }
        .onboard-card:active { transform: scale(0.97); }
        .onboard-card-icon { display: block; font-size: 26px; margin-bottom: 8px; }
        .onboard-card small {
          display: block;
          font-family: 'Sora', sans-serif;
          font-weight: 400;
          font-size: 12px;
          color: var(--muted);
          margin-top: 4px;
        }
        .onboard-empty { color: var(--muted); font-size: 14px; }
        .onboard-skip {
          background: none;
          border: none;
          color: var(--muted);
          text-decoration: underline;
          font-size: 13px;
          cursor: pointer;
          padding: 4px;
        }
        .onboard-back {
          align-self: flex-start;
          background: none;
          border: 1px solid var(--red-deep);
          color: var(--muted);
          border-radius: 8px;
          padding: 7px 14px;
          font-size: 13px;
          cursor: pointer;
        }
        .onboard-back:hover { border-color: var(--red); color: var(--text); }
        .onboard-disclaimer {
          max-width: 480px;
          font-size: 11px;
          color: var(--muted);
          opacity: 0.85;
        }
      `}</style>

      {!splashDone && (
        <div className={`splash-overlay ${splashHiding ? "splash-out" : ""}`}>
          <div className="splash-glow" />
          <div className="splash-logo">SENSI <span>AI</span> FF</div>
          <div className="splash-sub">CALIBRANDO MIRA...</div>
        </div>
      )}

      {!onboarded ? (
        <div className="shell">
          <div className="hero">
            <span className="eyebrow">CONFIGURAÇÃO DE MIRA</span>
            <h1 className="title">SENSI <span>AI</span> FF</h1>
            <div className="credits">
              <span>Instagram: Raylton_Lima7</span>
              <span>TikTok: raylton_npc</span>
            </div>
          </div>

          {onboardStep === "pref" && (
            <div className="onboard-screen">
              <div className="onboard-progress">
                <span className="active" /><span /><span /><span /><span />
              </div>
              <p className="onboard-hook">
                Cansado de perder tiro fácil e ser eliminado no Free Fire? 🔥<br />
                Você acabou de achar a sensibilidade perfeita pra virar o jogo.
              </p>
              <p className="onboard-question">Então me conta: você prefere sensi alta ou baixa?</p>
              <div className="onboard-options">
                <div className="onboard-card" onClick={withPulse(() => pickPreference("baixa"))}>
                  Baixa
                  <small>Mira mais pesada e estável</small>
                </div>
                <div className="onboard-card" onClick={withPulse(() => pickPreference("media"))}>
                  Média
                  <small>Equilíbrio entre controle e agilidade</small>
                </div>
                <div className="onboard-card" onClick={withPulse(() => pickPreference("alta"))}>
                  Alta
                  <small>Mira leve e rápida</small>
                </div>
              </div>
              <button className="onboard-skip" onClick={withPulse(skipOnboarding)}>
                pular e ajustar manualmente
              </button>
            </div>
          )}

          {onboardStep === "style" && (
            <div className="onboard-screen">
              <button className="onboard-back" onClick={withPulse(() => setOnboardStep("pref"))}>← Voltar</button>
              <div className="onboard-progress">
                <span className="active" /><span className="active" /><span /><span /><span />
              </div>
              <p className="onboard-question">Qual é o seu estilo de jogo?</p>
              <div className="onboard-options">
                {PLAYSTYLES.map((s, i) => (
                  <div
                    key={s.key}
                    className="onboard-card"
                    style={{ animationDelay: `${i * 0.03}s` }}
                    onClick={withPulse(() => pickStyle(s.key))}
                  >
                    <span className="onboard-card-icon">{s.icon}</span>
                    {s.label}
                    <small>{s.hint}</small>
                  </div>
                ))}
              </div>
            </div>
          )}

          {onboardStep === "player" && (
            <div className="onboard-screen">
              <button className="onboard-back" onClick={withPulse(() => setOnboardStep("style"))}>← Voltar</button>
              <div className="onboard-progress">
                <span className="active" /><span className="active" /><span className="active" /><span /><span />
              </div>
              <p className="onboard-question">Em qual famoso do FF você se inspira?</p>
              <div className="onboard-options">
                {FAMOUS_PLAYERS.map((p, i) => (
                  <div
                    key={p.key}
                    className="onboard-card"
                    style={{ animationDelay: `${i * 0.03}s` }}
                    onClick={withPulse(() => pickPlayer(p.key))}
                  >
                    <span className="onboard-card-icon">{p.icon}</span>
                    {p.label}
                    <small>{p.hint}</small>
                  </div>
                ))}
              </div>
              <p className="onboard-disclaimer">
                A inspiração aplica só um leve ajuste de estilo sobre a sua configuração — não é a
                sensibilidade real e oficial de nenhum jogador.
              </p>
            </div>
          )}

          {onboardStep === "brand" && (
            <div className="onboard-screen">
              <button className="onboard-back" onClick={withPulse(() => setOnboardStep("player"))}>← Voltar</button>
              <div className="onboard-progress">
                <span className="active" /><span className="active" /><span className="active" /><span className="active" /><span />
              </div>
              <p className="onboard-question">Qual é a marca do seu celular?</p>
              <input
                type="text"
                className="onboard-search"
                placeholder="Pesquisar marca ou modelo (ex: Samsung, iPhone XR, Realme 12...)"
                value={brandSearch}
                onChange={(e) => setBrandSearch(e.target.value)}
              />
              {filteredModelsGlobal.length > 0 ? (
                <>
                  <p className="onboard-hint-text">Modelos encontrados — toque para gerar a sensi:</p>
                  <div className="onboard-options">
                    {filteredModelsGlobal.map((entry, i) => (
                      <div
                        className="onboard-card"
                        key={`${entry.brand}-${entry.model}`}
                        style={{ animationDelay: `${i * 0.03}s` }}
                        onClick={withPulse(() => pickModelDirect(entry.brand, entry))}
                      >
                        {entry.model}
                        <small>{entry.brand}</small>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="onboard-options">
                  {filteredBrands.length > 0 ? (
                    filteredBrands.map((brand, i) => (
                      <div
                        className="onboard-card"
                        key={brand}
                        style={{ animationDelay: `${i * 0.03}s` }}
                        onClick={withPulse(() => pickBrand(brand))}
                      >
                        {brand}
                      </div>
                    ))
                  ) : (
                    <p className="onboard-empty">Nenhuma marca ou modelo encontrado.</p>
                  )}
                </div>
              )}
            </div>
          )}

          {onboardStep === "model" && selBrand && (
            <div className="onboard-screen">
              <button className="onboard-back" onClick={withPulse(() => setOnboardStep("brand"))}>← Voltar</button>
              <div className="onboard-progress">
                <span className="active" /><span className="active" /><span className="active" /><span className="active" /><span className="active" />
              </div>
              <p className="onboard-question">Qual modelo do {selBrand} você usa?</p>
              <input
                type="text"
                className="onboard-search"
                placeholder="Pesquisar modelo..."
                value={modelSearch}
                onChange={(e) => setModelSearch(e.target.value)}
              />
              <div className="onboard-options">
                {filteredModels.length > 0 ? (
                  filteredModels.map((entry, i) => (
                    <div
                      className="onboard-card"
                      key={entry.model}
                      style={{ animationDelay: `${i * 0.03}s` }}
                      onClick={withPulse(() => pickModel(entry))}
                    >
                      {entry.model}
                    </div>
                  ))
                ) : (
                  <p className="onboard-empty">Nenhum modelo encontrado.</p>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="shell">
          <div className="hero">
            <div className="eyebrow-row">
              <span className="eyebrow">CONFIGURAÇÃO DE MIRA</span>
              <button className="back-link" onClick={withPulse(restartOnboarding)}>← Trocar sensibilidade</button>
            </div>
            <h1 className="title">SENSI <span>AI</span> FF</h1>
            <div className="credits">
              <span>Instagram: Raylton_Lima7</span>
              <span>TikTok: raylton_npc</span>
            </div>
            <p className="subtitle">
              Ajuste cada mira manualmente, descreva pro assistente o que você sente, ou gere um
              código para compartilhar sua configuração.
            </p>
            {(selPref || selStyle) && (
              <div className="profile-chips">
                {selPref && <span className="chip">{PREF_LABELS[selPref] || selPref}</span>}
                {selStyle && <span className="chip">{styleLabel(selStyle)}</span>}
                {selPlayer && selPlayer !== "nenhum" && <span className="chip chip-accent">Inspiração: {playerLabel(selPlayer)}</span>}
              </div>
            )}
          </div>

          <div className="grid">
            <div>
              <div className="panel">
                <div className="panel-title">Ajuste manual</div>
                {CATEGORIES.map((cat) => (
                  <RangeSlider key={cat.key} field={cat} value={config[cat.key]} onChange={updateValue} />
                ))}

                <div className="regen-row">
                  <button
                    className="btn-secondary"
                    onClick={withPulse(regenerateSensitivity)}
                    disabled={regenCount >= MAX_REGEN}
                  >
                    {regenCount >= MAX_REGEN ? "Limite de gerações atingido" : "Gerar novamente sensibilidade"}
                  </button>
                  <span className="regen-count">{regenCount}/{MAX_REGEN} gerações usadas</span>
                </div>
              </div>

              <div className="panel">
                <div className="panel-title">DPI e HUD</div>
                <div className="badge-panel">
                  <div className="badge-row">
                    <span className="badge-label">DPI de referência</span>
                    <span className="badge-value">{config.dpi}</span>
                  </div>
                  <div className="badge-row">
                    <span className="badge-label">Tamanho dos botões</span>
                    <span className="badge-value">{config.buttonSize}%</span>
                  </div>
                </div>
                <RangeSlider field={DPI_FIELD} value={config.dpi} onChange={updateValue} />
                <RangeSlider field={BUTTON_SIZE_FIELD} value={config.buttonSize} onChange={updateValue} unit="%" />
              </div>
            </div>

            <div>
              <div className="panel">
                <div className="panel-title">Assistente inteligente</div>
                <textarea
                  placeholder='Descreve o que você sente, ex: "minha sensi tá muito pesada" ou "não consigo mirar de longe"'
                  value={complaint}
                  onChange={(e) => setComplaint(e.target.value)}
                />
                <div style={{ marginTop: 10 }}>
                  <button className="btn-primary" onClick={withPulse(askAssistant)} disabled={aiLoading}>
                    {aiLoading ? "Ajustando..." : "Ajustar pra mim"}
                  </button>
                </div>
              </div>

              <div className="panel">
                <div className="panel-title">Compartilhar</div>
                <button className="btn-ghost" onClick={withPulse(generateShareCode)}>Gerar código deste perfil</button>
                {shareCode && <div className="share-code">{shareCode}</div>}

                <div style={{ marginTop: 16 }}>
                  <div className="save-row">
                    <input
                      type="text"
                      placeholder="Colar código recebido"
                      value={importCode}
                      onChange={(e) => setImportCode(e.target.value)}
                    />
                    <button className="btn-ghost" onClick={withPulse(importFromCode)}>Importar</button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="panel feedback-panel">
            <div className="panel-title">Pesquisa de satisfação</div>
            <p className="feedback-question">Você gostou da sensibilidade?</p>
            <div className="feedback-choices">
              <button
                className={`btn-ghost feedback-btn ${feedbackChoice === "sim" ? "feedback-btn-active" : ""}`}
                onClick={withPulse(() => chooseFeedback("sim"))}
              >
                Sim, gostei
              </button>
              <button
                className={`btn-ghost feedback-btn ${feedbackChoice === "nao" ? "feedback-btn-active" : ""}`}
                onClick={withPulse(() => chooseFeedback("nao"))}
              >
                Não, quero ajustar
              </button>
            </div>

            {feedbackChoice === "nao" && (
              <div className="feedback-followup">
                <textarea
                  placeholder='Fale o que aconteceu, ex: "sensibilidade tá difícil de mirar na sniper" ou "perco muito nos tiros de perto"'
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                />
                <button
                  className="btn-primary"
                  style={{ marginTop: 10 }}
                  onClick={withPulse(submitFeedback)}
                  disabled={feedbackLoading}
                >
                  {feedbackLoading ? "Gerando sensibilidade perfeita..." : "Gerar sensibilidade perfeita"}
                </button>
                {feedbackDone && (
                  <p className="feedback-done">Sensibilidade ajustada automaticamente com base no que você contou.</p>
                )}
              </div>
            )}
          </div>

          <div className="status-bar">{status}</div>
        </div>
      )}
    </div>
  );
}

// Monta a mensagem de status mostrada após a geração inicial da sensibilidade,
// reunindo preferência, estilo de jogo, inspiração e aparelho escolhidos.
function buildGeneratedStatus(pref, style, player, brand, model, cfg) {
  const styleLabel = (PLAYSTYLES.find((s) => s.key === style) || {}).label || "Equilibrado";
  const playerEntry = FAMOUS_PLAYERS.find((p) => p.key === player);
  const playerPart = playerEntry && playerEntry.key !== "nenhum" ? `, inspirado em ${playerEntry.label}` : "";
  return `Sensibilidade ${pref} (${styleLabel}${playerPart}) gerada para ${brand} (${model}) — DPI sugerido: ${cfg.dpi}, botões: ${cfg.buttonSize}%.`;
}
