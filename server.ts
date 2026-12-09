import express from 'express';
import type { Request, Response } from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(express.json({ limit: '30mb' }));

let cachedAiClient: GoogleGenAI | null = null;
function getAiClient(): GoogleGenAI {
  if (!cachedAiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY belum dikonfigurasi di environment server.');
    }
    cachedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAiClient;
}

type OpsiPgType = 'ABC' | 'ABCD' | 'ABCDE';
type LevelKognitifType = 'C1' | 'C2' | 'C3' | 'C4' | 'C5' | 'C6';
type VisualModeType = 'tanpa' | 'otomatis' | 'semua' | 'kustom';
type VisualStyleType =
  | 'otomatis'
  | 'ilustrasi_sd'
  | 'diagram_ipa'
  | 'grafik_data'
  | 'geometri_matematika'
  | 'komik_cerita';

const VALID_COGNITIVE_LEVELS: LevelKognitifType[] = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'];

const COGNITIVE_VERBS: Record<LevelKognitifType, string> = {
  C1: 'mengidentifikasi dan menyebutkan konsep dasar',
  C2: 'menjelaskan dan memahami makna',
  C3: 'menerapkan dan menentukan penyelesaian kontekstual terkait',
  C4: 'menganalisis hubungan sebab-akibat dan membandingkan',
  C5: 'mengevaluasi, membuktikan, dan menyimpulkan argumen mengenai',
  C6: 'merancang gagasan atau solusi kreatif baru terkait',
};

function sanitizeLevels(levels?: unknown): LevelKognitifType[] {
  if (!Array.isArray(levels)) return ['C1', 'C2', 'C3', 'C4'];
  const filtered = VALID_COGNITIVE_LEVELS.filter((lvl) => levels.includes(lvl));
  return filtered.length > 0 ? filtered : ['C1', 'C2', 'C3', 'C4'];
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function truncateLabel(value: string, maxLen = 42): string {
  const clean = value.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trim()}…`;
}

function sanitizeSvgMarkup(rawSvg?: string): string | null {
  if (!rawSvg || typeof rawSvg !== 'string') return null;
  const match = rawSvg.match(/<svg[\s\S]*?<\/svg>/i);
  if (!match) return null;

  let svg = match[0]
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(?:href|xlink:href)\s*=\s*(?:"\s*(?:javascript:|https?:|\/\/)[^"]*"|'\s*(?:javascript:|https?:|\/\/)[^']*')/gi, '');

  if (!/xmlns\s*=/i.test(svg)) {
    svg = svg.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  if (!/viewBox\s*=/i.test(svg)) {
    svg = svg.replace(/<svg/i, '<svg viewBox="0 0 480 240"');
  }
  return svg;
}

function svgToDataUri(svg: string): string {
  return `data:image/svg+xml;base64,${Buffer.from(svg, 'utf-8').toString('base64')}`;
}

function resolveVisualTargetNumbers(
  total: number,
  mode?: VisualModeType,
  customNumbers?: unknown
): Set<number> {
  const targets = new Set<number>();
  if (mode === 'tanpa') return targets;
  if (mode === 'semua') {
    for (let i = 1; i <= total; i++) targets.add(i);
    return targets;
  }
  if (mode === 'kustom' && Array.isArray(customNumbers)) {
    for (const num of customNumbers) {
      const n = Number(num);
      if (Number.isInteger(n) && n >= 1 && n <= total) {
        targets.add(n);
      }
    }
    return targets;
  }
  // 'otomatis' default: attach visuals on key items (1, 3, 5, ... up to half of exam)
  for (let i = 1; i <= total; i++) {
    if (i === 1 || (i % 2 === 1 && targets.size < Math.max(2, Math.ceil(total / 2)))) {
      targets.add(i);
    }
  }
  return targets;
}

function resolveVisualThemeKey(
  style: VisualStyleType,
  mapel: string,
  topik: string,
  promptText: string
): 'siklus_alam' | 'tumbuhan' | 'geometri_matematika' | 'grafik_data' | 'komik_cerita' | 'ilustrasi_sd' {
  const combined = `${mapel} ${topik} ${promptText}`.toLowerCase();
  if (style === 'grafik_data') return 'grafik_data';
  if (style === 'geometri_matematika') return 'geometri_matematika';
  if (style === 'komik_cerita') return 'komik_cerita';
  if (style === 'diagram_ipa') {
    if (/(tumbuhan|daun|akar|fotosintesis|bunga|pohon|tanaman)/.test(combined)) return 'tumbuhan';
    return 'siklus_alam';
  }
  if (style === 'ilustrasi_sd') return 'ilustrasi_sd';

  // Automatic detection by keywords & subject
  if (/(grafik|diagram batang|tabel|statistik|anbk|data|survei|panen)/.test(combined)) return 'grafik_data';
  if (/(pecahan|segitiga|persegi|lingkaran|kubus|balok|sudut|jam|luas|keliling|matematika|hitung)/.test(combined)) {
    return 'geometri_matematika';
  }
  if (/(tumbuhan|daun|akar|fotosintesis|bunga|batang|tanaman)/.test(combined)) return 'tumbuhan';
  if (/(siklus|air|hujan|awan|cuaca|bumi|ekosistem|sungai|gunung|ipa|ipas|sains)/.test(combined)) return 'siklus_alam';
  if (/(cerita|tokoh|dialog|gotong royong|pancasila|keluarga|teman|sekolah|bahasa|ppkn|agama)/.test(combined)) {
    return 'komik_cerita';
  }
  return 'ilustrasi_sd';
}

function buildFallbackEducationalSvg(params: {
  nomor: number;
  mataPelajaran: string;
  topikBab: string;
  pertanyaan: string;
  visualStyle?: VisualStyleType;
  visualPrompt?: string;
  visualCaption?: string;
}): { visualImageUrl: string; visualCaption: string; visualPrompt: string; visualStyle: VisualStyleType } {
  const activeStyle: VisualStyleType = params.visualStyle || 'otomatis';
  const promptText = params.visualPrompt || params.pertanyaan || params.topikBab;
  const themeKey = resolveVisualThemeKey(activeStyle, params.mataPelajaran, params.topikBab, promptText);
  const safeTopik = escapeXml(truncateLabel(params.topikBab, 40));
  const safeMapel = escapeXml(truncateLabel(params.mataPelajaran, 28));
  const safeHint = escapeXml(truncateLabel(params.visualPrompt || params.pertanyaan, 52));
  let svg = '';
  let caption = params.visualCaption || '';

  if (themeKey === 'siklus_alam') {
    caption = caption || `Diagram Ilustrasi Alam: ${truncateLabel(params.topikBab, 38)}`;
    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 240">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#e0f2fe"/>
          <stop offset="100%" stop-color="#f8fafc"/>
        </linearGradient>
      </defs>
      <rect width="480" height="240" rx="14" fill="url(#sky)"/>
      <circle cx="72" cy="56" r="26" fill="#fbbf24" stroke="#f59e0b" stroke-width="3"/>
      <g stroke="#f59e0b" stroke-width="2.5" stroke-linecap="round">
        <line x1="72" y1="18" x2="72" y2="25"/><line x1="72" y1="87" x2="72" y2="94"/>
        <line x1="34" y1="56" x2="41" y2="56"/><line x1="103" y1="56" x2="110" y2="56"/>
        <line x1="45" y1="29" x2="50" y2="34"/><line x1="94" y1="78" x2="99" y2="83"/>
      </g>
      <g fill="#ffffff" stroke="#94a3b8" stroke-width="1.5">
        <ellipse cx="220" cy="54" rx="44" ry="20"/>
        <ellipse cx="195" cy="58" rx="28" ry="15" stroke="none"/>
        <ellipse cx="246" cy="58" rx="28" ry="15" stroke="none"/>
        <ellipse cx="372" cy="56" rx="46" ry="20"/>
        <ellipse cx="348" cy="60" rx="28" ry="15" stroke="none"/>
        <ellipse cx="395" cy="60" rx="26" ry="14" stroke="none"/>
      </g>
      <path d="M295 168 L368 88 L442 168 Z" fill="#86efac" stroke="#16a34a" stroke-width="2"/>
      <path d="M350 108 L368 88 L386 108 L374 104 L368 111 L361 104 Z" fill="#dcfce7"/>
      <rect x="0" y="168" width="275" height="72" fill="#38bdf8"/>
      <path d="M0 176 Q 35 166 70 176 T 140 176 T 210 176 T 275 176" fill="none" stroke="#bae6fd" stroke-width="3"/>
      <rect x="275" y="168" width="205" height="72" fill="#4ade80"/>
      <path d="M128 162 Q 118 135 128 112 Q 138 92 128 74" fill="none" stroke="#0284c7" stroke-width="2.5" stroke-dasharray="5,4"/>
      <polygon points="128,67 122,78 134,78" fill="#0284c7"/>
      <path d="M268 54 L318 54" stroke="#0369a1" stroke-width="2.5"/>
      <polygon points="325,54 314,48 314,60" fill="#0369a1"/>
      <g stroke="#2563eb" stroke-width="2.5" stroke-linecap="round">
        <line x1="354" y1="84" x2="348" y2="100"/><line x1="374" y1="84" x2="368" y2="100"/>
        <line x1="394" y1="84" x2="388" y2="100"/>
      </g>
      <rect x="92" y="122" width="76" height="20" rx="6" fill="#ffffff" fill-opacity="0.92" stroke="#0284c7"/>
      <text x="130" y="135" text-anchor="middle" font-family="sans-serif" font-size="10" font-weight="bold" fill="#0369a1">1. Menguap</text>
      <rect x="176" y="20" width="90" height="20" rx="6" fill="#ffffff" fill-opacity="0.92" stroke="#475569"/>
      <text x="221" y="33" text-anchor="middle" font-family="sans-serif" font-size="10" font-weight="bold" fill="#1e293b">2. Kondensasi</text>
      <rect x="330" y="20" width="88" height="20" rx="6" fill="#ffffff" fill-opacity="0.92" stroke="#1d4ed8"/>
      <text x="374" y="33" text-anchor="middle" font-family="sans-serif" font-size="10" font-weight="bold" fill="#1d4ed8">3. Hujan</text>
      <rect x="14" y="202" width="452" height="26" rx="8" fill="#0f172a" fill-opacity="0.82"/>
      <text x="240" y="219" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="bold" fill="#ffffff">${safeMapel} · ${safeTopik}</text>
    </svg>`;
  } else if (themeKey === 'tumbuhan') {
    caption = caption || `Ilustrasi Bagian & Proses Tumbuhan: ${truncateLabel(params.topikBab, 34)}`;
    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 240">
      <rect width="480" height="240" rx="14" fill="#f0fdf4"/>
      <circle cx="420" cy="48" r="24" fill="#fde047" stroke="#eab308" stroke-width="3"/>
      <rect x="0" y="176" width="480" height="64" fill="#92400e"/>
      <rect x="0" y="170" width="480" height="10" fill="#22c55e"/>
      <path d="M235 174 C215 190 198 205 182 214 M242 174 C244 196 246 210 250 222 M248 174 C268 188 286 202 302 212" fill="none" stroke="#fde68a" stroke-width="3.5" stroke-linecap="round"/>
      <rect x="235" y="74" width="12" height="102" rx="5" fill="#15803d"/>
      <ellipse cx="204" cy="126" rx="34" ry="15" transform="rotate(-22 204 126)" fill="#4ade80" stroke="#166534" stroke-width="2"/>
      <ellipse cx="278" cy="112" rx="34" ry="15" transform="rotate(20 278 112)" fill="#4ade80" stroke="#166534" stroke-width="2"/>
      <circle cx="241" cy="58" r="18" fill="#fb7185" stroke="#be123c" stroke-width="2"/>
      <circle cx="241" cy="58" r="8" fill="#facc15"/>
      <g font-family="sans-serif" font-size="10.5" font-weight="bold">
        <rect x="28" y="42" width="126" height="24" rx="6" fill="#ffffff" stroke="#be123c"/><text x="91" y="58" text-anchor="middle" fill="#9f1239">Bunga / Mahkota</text>
        <line x1="154" y1="54" x2="220" y2="58" stroke="#be123c" stroke-dasharray="4,3"/>
        <rect x="28" y="106" width="126" height="24" rx="6" fill="#ffffff" stroke="#15803d"/><text x="91" y="122" text-anchor="middle" fill="#166534">Daun (Fotosintesis)</text>
        <line x1="154" y1="118" x2="174" y2="122" stroke="#15803d" stroke-dasharray="4,3"/>
        <rect x="318" y="130" width="136" height="24" rx="6" fill="#ffffff" stroke="#166534"/><text x="386" y="146" text-anchor="middle" fill="#14532d">Batang Penyalur</text>
        <line x1="247" y1="142" x2="318" y2="142" stroke="#166534" stroke-dasharray="4,3"/>
        <rect x="318" y="190" width="136" height="24" rx="6" fill="#ffffff" stroke="#78350f"/><text x="386" y="206" text-anchor="middle" fill="#78350f">Akar Penyerap Air</text>
      </g>
      <text x="16" y="24" font-family="sans-serif" font-size="11" font-weight="bold" fill="#14532d">${safeTopik}</text>
    </svg>`;
  } else if (themeKey === 'geometri_matematika') {
    caption = caption || `Visual Matematika & Bangun: ${truncateLabel(params.topikBab, 36)}`;
    const isFraction = /(pecahan|bagian|arsir|seper)/.test(promptText.toLowerCase());
    svg = isFraction
      ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 240">
          <rect width="480" height="240" rx="14" fill="#eef2ff"/>
          <rect x="16" y="16" width="448" height="208" rx="12" fill="#ffffff" stroke="#c7d2fe" stroke-width="2"/>
          <text x="240" y="42" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="bold" fill="#312e81">Model Visual Pecahan · ${safeTopik}</text>
          <g transform="translate(125,130)">
            <circle cx="0" cy="0" r="56" fill="#e0e7ff" stroke="#4f46e5" stroke-width="2.5"/>
            <path d="M0,0 L0,-56 A56,56 0 0,1 56,0 Z" fill="#6366f1" stroke="#4f46e5" stroke-width="2"/>
            <path d="M0,0 L56,0 A56,56 0 0,1 0,56 Z" fill="#818cf8" stroke="#4f46e5" stroke-width="2"/>
            <path d="M0,0 L0,56 A56,56 0 0,1 -56,0 Z" fill="#a5b4fc" stroke="#4f46e5" stroke-width="2"/>
            <line x1="-56" y1="0" x2="56" y2="0" stroke="#312e81" stroke-width="2"/>
            <line x1="0" y1="-56" x2="0" y2="56" stroke="#312e81" stroke-width="2"/>
            <text x="0" y="76" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="bold" fill="#312e81">Bagian Diarsir: 3 / 4</text>
          </g>
          <g transform="translate(245,86)">
            <rect x="0" y="0" width="48" height="44" fill="#10b981" stroke="#065f46" stroke-width="2"/>
            <rect x="48" y="0" width="48" height="44" fill="#10b981" stroke="#065f46" stroke-width="2"/>
            <rect x="96" y="0" width="48" height="44" fill="#d1fae5" stroke="#065f46" stroke-width="2"/>
            <rect x="144" y="0" width="48" height="44" fill="#d1fae5" stroke="#065f46" stroke-width="2"/>
            <text x="96" y="68" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="bold" fill="#065f46">Pita Pecahan: 2 / 4 = 1 / 2</text>
            <rect x="12" y="84" width="168" height="24" rx="6" fill="#f1f5f9" stroke="#cbd5e1"/>
            <text x="96" y="100" text-anchor="middle" font-family="sans-serif" font-size="10.5" font-weight="bold" fill="#334155">Soal No. ${params.nomor} (${safeMapel})</text>
          </g>
        </svg>`
      : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 240">
          <rect width="480" height="240" rx="14" fill="#f8fafc"/>
          <g stroke="#e2e8f0" stroke-width="1">
            <line x1="0" y1="40" x2="480" y2="40"/><line x1="0" y1="80" x2="480" y2="80"/>
            <line x1="0" y1="120" x2="480" y2="120"/><line x1="0" y1="160" x2="480" y2="160"/>
            <line x1="0" y1="200" x2="480" y2="200"/>
            <line x1="80" y1="0" x2="80" y2="240"/><line x1="160" y1="0" x2="160" y2="240"/>
            <line x1="240" y1="0" x2="240" y2="240"/><line x1="320" y1="0" x2="320" y2="240"/>
            <line x1="400" y1="0" x2="400" y2="240"/>
          </g>
          <rect x="34" y="64" width="136" height="92" rx="4" fill="#bfdbfe" stroke="#1d4ed8" stroke-width="2.5"/>
          <text x="102" y="114" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="bold" fill="#1e3a8a">Persegi Panjang</text>
          <text x="102" y="174" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="bold" fill="#1d4ed8">p = 12 cm</text>
          <text x="184" y="114" font-family="sans-serif" font-size="11" font-weight="bold" fill="#1d4ed8">l = 8 cm</text>
          <polygon points="270,156 350,64 430,156" fill="#fde68a" stroke="#b45309" stroke-width="2.5"/>
          <line x1="350" y1="64" x2="350" y2="156" stroke="#b45309" stroke-dasharray="4,3" stroke-width="2"/>
          <text x="350" y="174" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="bold" fill="#92400e">Alas = 10 cm | t = 8 cm</text>
          <rect x="20" y="16" width="440" height="28" rx="8" fill="#1e293b"/>
          <text x="240" y="34" text-anchor="middle" font-family="sans-serif" font-size="11.5" font-weight="bold" fill="#ffffff">Sketsa Bangun Datar · ${safeTopik}</text>
        </svg>`;
  } else if (themeKey === 'grafik_data') {
    caption = caption || `Infografis Grafik Data: ${truncateLabel(params.topikBab, 38)}`;
    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 240">
      <rect width="480" height="240" rx="14" fill="#f8fafc"/>
      <rect x="16" y="14" width="448" height="212" rx="12" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>
      <text x="240" y="38" text-anchor="middle" font-family="sans-serif" font-size="12.5" font-weight="bold" fill="#0f172a">Grafik Data Pengamatan · ${safeTopik}</text>
      <g stroke="#e2e8f0" stroke-width="1">
        <line x1="66" y1="64" x2="438" y2="64"/><line x1="66" y1="98" x2="438" y2="98"/>
        <line x1="66" y1="132" x2="438" y2="132"/><line x1="66" y1="166" x2="438" y2="166"/>
      </g>
      <line x1="66" y1="58" x2="66" y2="188" stroke="#475569" stroke-width="2"/>
      <line x1="66" y1="188" x2="440" y2="188" stroke="#475569" stroke-width="2"/>
      <g font-family="sans-serif" font-size="10" fill="#64748b" text-anchor="end">
        <text x="58" y="68">40</text><text x="58" y="102">30</text><text x="58" y="136">20</text><text x="58" y="170">10</text>
      </g>
      <rect x="96" y="106" width="52" height="82" rx="4" fill="#10b981"/><text x="122" y="100" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="bold" fill="#065f46">24</text><text x="122" y="205" text-anchor="middle" font-family="sans-serif" font-size="10.5" font-weight="bold" fill="#334155">Kel. A</text>
      <rect x="184" y="72" width="52" height="116" rx="4" fill="#3b82f6"/><text x="210" y="66" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="bold" fill="#1d4ed8">34</text><text x="210" y="205" text-anchor="middle" font-family="sans-serif" font-size="10.5" font-weight="bold" fill="#334155">Kel. B</text>
      <rect x="272" y="120" width="52" height="68" rx="4" fill="#f59e0b"/><text x="298" y="114" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="bold" fill="#b45309">20</text><text x="298" y="205" text-anchor="middle" font-family="sans-serif" font-size="10.5" font-weight="bold" fill="#334155">Kel. C</text>
      <rect x="360" y="86" width="52" height="102" rx="4" fill="#8b5cf6"/><text x="386" y="80" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="bold" fill="#6d28d9">30</text><text x="386" y="205" text-anchor="middle" font-family="sans-serif" font-size="10.5" font-weight="bold" fill="#334155">Kel. D</text>
    </svg>`;
  } else if (themeKey === 'komik_cerita') {
    caption = caption || `Ilustrasi Situasi Cerita: ${truncateLabel(params.topikBab, 38)}`;
    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 240">
      <rect width="480" height="240" rx="14" fill="#fffbeb"/>
      <rect x="16" y="16" width="448" height="208" rx="12" fill="#ffffff" stroke="#fcd34d" stroke-width="2.5"/>
      <rect x="28" y="26" width="424" height="28" rx="6" fill="#fef3c7"/>
      <text x="240" y="44" text-anchor="middle" font-family="sans-serif" font-size="11.5" font-weight="bold" fill="#92400e">Situasi Belajar Siswa SD · ${safeTopik}</text>
      <circle cx="116" cy="120" r="24" fill="#fed7aa" stroke="#ea580c" stroke-width="2"/>
      <path d="M84 196 C84 156 148 156 148 196 Z" fill="#10b981"/>
      <circle cx="108" cy="116" r="3" fill="#1e293b"/><circle cx="124" cy="116" r="3" fill="#1e293b"/>
      <path d="M108 128 Q116 135 124 128" fill="none" stroke="#1e293b" stroke-width="2" stroke-linecap="round"/>
      <circle cx="364" cy="120" r="24" fill="#fde68a" stroke="#d97706" stroke-width="2"/>
      <path d="M332 196 C332 156 396 156 396 196 Z" fill="#3b82f6"/>
      <circle cx="356" cy="116" r="3" fill="#1e293b"/><circle cx="372" cy="116" r="3" fill="#1e293b"/>
      <path d="M356 128 Q364 135 372 128" fill="none" stroke="#1e293b" stroke-width="2" stroke-linecap="round"/>
      <rect x="158" y="72" width="166" height="58" rx="12" fill="#ecfdf5" stroke="#10b981" stroke-width="2"/>
      <text x="241" y="96" text-anchor="middle" font-family="sans-serif" font-size="10.5" font-weight="bold" fill="#065f46">"Mari kita diskusikan</text>
      <text x="241" y="114" text-anchor="middle" font-family="sans-serif" font-size="10.5" font-weight="bold" fill="#065f46">bersama dengan tertib!"</text>
      <rect x="164" y="148" width="154" height="44" rx="10" fill="#eff6ff" stroke="#3b82f6" stroke-width="1.8"/>
      <text x="241" y="167" text-anchor="middle" font-family="sans-serif" font-size="10" font-weight="bold" fill="#1e40af">${safeMapel}</text>
      <text x="241" y="182" text-anchor="middle" font-family="sans-serif" font-size="9.5" fill="#1e3a8a">Butir Soal No. ${params.nomor}</text>
    </svg>`;
  } else {
    caption = caption || `Ilustrasi Visual Edukatif: ${truncateLabel(params.topikBab, 38)}`;
    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 240">
      <defs>
        <linearGradient id="bgCard" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ecfdf5"/>
          <stop offset="100%" stop-color="#eff6ff"/>
        </linearGradient>
      </defs>
      <rect width="480" height="240" rx="14" fill="url(#bgCard)"/>
      <rect x="16" y="16" width="448" height="208" rx="12" fill="#ffffff" fill-opacity="0.92" stroke="#a7f3d0" stroke-width="2"/>
      <rect x="28" y="28" width="136" height="22" rx="6" fill="#059669"/>
      <text x="96" y="43" text-anchor="middle" font-family="sans-serif" font-size="10" font-weight="bold" fill="#ffffff">${safeMapel}</text>
      <rect x="380" y="28" width="72" height="22" rx="6" fill="#4f46e5"/>
      <text x="416" y="43" text-anchor="middle" font-family="sans-serif" font-size="10" font-weight="bold" fill="#ffffff">SOAL #${params.nomor}</text>
      <circle cx="240" cy="116" r="44" fill="#d1fae5" stroke="#059669" stroke-width="2.5"/>
      <rect x="218" y="96" width="44" height="36" rx="5" fill="#ffffff" stroke="#047857" stroke-width="2"/>
      <line x1="226" y1="106" x2="254" y2="106" stroke="#10b981" stroke-width="2.5"/>
      <line x1="226" y1="115" x2="254" y2="115" stroke="#10b981" stroke-width="2.5"/>
      <line x1="226" y1="124" x2="244" y2="124" stroke="#6ee7b7" stroke-width="2.5"/>
      <rect x="32" y="94" width="128" height="44" rx="10" fill="#eff6ff" stroke="#60a5fa" stroke-width="1.8"/>
      <text x="96" y="113" text-anchor="middle" font-family="sans-serif" font-size="10" font-weight="bold" fill="#1d4ed8">Amati Konsep</text>
      <text x="96" y="128" text-anchor="middle" font-family="sans-serif" font-size="9.5" fill="#1e40af">Pahami Stimulus</text>
      <line x1="160" y1="116" x2="196" y2="116" stroke="#059669" stroke-width="2" stroke-dasharray="4,3"/>
      <rect x="320" y="94" width="128" height="44" rx="10" fill="#fef3c7" stroke="#f59e0b" stroke-width="1.8"/>
      <text x="384" y="113" text-anchor="middle" font-family="sans-serif" font-size="10" font-weight="bold" fill="#92400e">Analisis Jawaban</text>
      <text x="384" y="128" text-anchor="middle" font-family="sans-serif" font-size="9.5" fill="#78350f">Sesuai Fakta</text>
      <line x1="284" y1="116" x2="320" y2="116" stroke="#f59e0b" stroke-width="2" stroke-dasharray="4,3"/>
      <rect x="28" y="176" width="424" height="36" rx="8" fill="#f8fafc" stroke="#cbd5e1"/>
      <text x="240" y="192" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="bold" fill="#0f172a">${safeTopik}</text>
      <text x="240" y="205" text-anchor="middle" font-family="sans-serif" font-size="9.5" fill="#475569">${safeHint}</text>
    </svg>`;
  }

  return {
    visualImageUrl: svgToDataUri(svg),
    visualCaption: caption,
    visualPrompt: promptText,
    visualStyle: activeStyle,
  };
}

interface DistribusiSoalInput {
  pilihanGanda?: number;
  isianSingkat?: number;
  uraian?: number;
  menjodohkan?: number;
  benarSalah?: number;
}

// Helper for fallback generation if API key is absent or offline
function generateFallbackCurriculum(payload: {
  tipe: 'rpm' | 'sts' | 'sas' | 'us' | 'anbk' | 'harian' | 'cp' | 'atp' | 'prota' | 'promes' | 'lkpd' | 'kktp' | 'jurnal';
  kelas: string;
  fase: string;
  mataPelajaran: string;
  topikBab: string;
  semester: string;
  alokasiWaktu?: string;
  modelPembelajaran?: string;
  catatanKhusus?: string;
  jumlahSoal?: number;
  jenisSoal?: string;
  opsiPg?: OpsiPgType;
  distribusiSoal?: DistribusiSoalInput;
  levelKognitifList?: LevelKognitifType[];
  visualMode?: VisualModeType;
  visualStyle?: VisualStyleType;
  visualPromptCustom?: string;
  visualCustomNumbers?: number[];
}) {
  const { 
    tipe, 
    kelas, 
    fase, 
    mataPelajaran, 
    topikBab, 
    semester, 
    alokasiWaktu = '2 JP (2 x 35 Menit)', 
    modelPembelajaran = 'Problem Based Learning (PBL)',
    jumlahSoal = 10,
    jenisSoal = 'Kombinasi (Pilihan Ganda, Isian, & Uraian)',
    opsiPg = 'ABCD',
    distribusiSoal,
    levelKognitifList,
    visualMode = 'otomatis',
    visualStyle = 'otomatis',
    visualPromptCustom = '',
    visualCustomNumbers
  } = payload;

  if (tipe === 'rpm') {
    return {
      judul: `Modul Ajar / RPM: ${mataPelajaran} - ${topikBab}`,
      kelas,
      fase,
      mataPelajaran,
      semester,
      alokasiWaktu,
      topikBab,
      modelPembelajaran,
      komponenRpm: {
        identitas: {
          satuanPendidikan: 'SD Negeri 002 Sei Beduk Kota Batam',
          mataPelajaran,
          faseKelas: `${fase} / ${kelas}`,
          alokasiWaktu,
          tahunAjaran: '2026/2027',
          guruPengampu: 'Guru Kelas / Tim Kurikulum SD'
        },
        capaianPembelajaran: `Peserta didik mampu memahami esensi dan konsep mendasar dari materi ${topikBab} pada mata pelajaran ${mataPelajaran} jenjang ${kelas} Sekolah Dasar serta mampu menghubungkannya dengan kehidupan sehari-hari secara kritis dan kreatif.`,
        tujuanPembelajaran: [
          `Peserta didik dapat mengidentifikasi konsep pokok mengenai ${topikBab} melalui media pengamatan nyata atau simulasi sederhana.`,
          `Peserta didik mampu menjelaskan proses, karakteristik, atau kaidah yang berkaitan dengan ${topikBab} dengan bahasa sendiri yang santun.`,
          `Peserta didik dapat menyelesaikan tugas pemecahan masalah atau proyek kecil secara kolaboratif bersama teman sekelas.`
        ],
        profilPelajarPancasila: [
          'Beriman, Bertakwa kepada Tuhan YME dan Berakhlak Mulia (Menghargai lingkungan sekitar dan bersyukur atas nikmat ilmu)',
          'Bernalar Kritis (Mengamati, bertanya, dan menganalisis sebab-akibat terkait topik)',
          'Bergotong Royong (Aktif berdiskusi dan saling membantu dalam kegiatan kelompok)'
        ],
        saranaPrasarana: [
          'Buku Panduan Guru & Siswa Kurikulum Merdeka Kemendikbudristek',
          'Media konkret / bahan ajar kontekstual ramah anak SD',
          'Lembar Kerja Peserta Didik (LKPD) Interaktif',
          'Papan tulis, kartu gambar pendukung, dan proyektor multimedia'
        ],
        targetPesertaDidik: `Peserta Didik Reguler ${kelas} SD dengan pembelajaran berdiferensiasi (auditori, visual, kinestetik)`,
        pemahamanBermakna: `Pemahaman tentang ${topikBab} memberikan wawasan nyata bagi anak-anak untuk bersikap bijak, mandiri, dan peduli terhadap lingkungan di sekitar mereka.`,
        pertanyaanPemantik: [
          `Anak-anak hebat, pernahkah kalian melihat atau mengalami hal yang berkaitan dengan ${topikBab} di rumah atau sekolah?`,
          `Menurut kalian, apa yang akan terjadi jika kita tidak memahami hal tersebut?`,
          `Bagaimana cara kita mempraktikkan hal baik dari pelajaran ini hari ini?`
        ],
        kegiatanPembelajaran: {
          pendahuluan: [
            'Guru membuka kelas dengan salam ceria, tepuk semangat anak SD, doa bersama, dan presensi (5 menit).',
            'Apersepsi: Guru mengaitkan materi sebelumnya dengan topik baru melalui tebak gambar / cerita pendek (5 menit).',
            'Penyampaian tujuan pembelajaran hari ini dan kesepakatan belajar menyenangkan (5 menit).'
          ],
          inti: [
            `Tahap 1 (Orientasi Masalah): Guru menyajikan fenomena kontekstual atau stimulus cerita pendek tentang ${topikBab} (10 menit).`,
            'Tahap 2 (Organisasi Belajar): Siswa dibentuk ke dalam kelompok kecil heterogen (3-4 anak) dan menerima LKPD (10 menit).',
            'Tahap 3 (Penyelidikan Terbimbing): Siswa melakukan eksplorasi kelompok, berdiskusi, dan mencari solusi dengan panduan guru (15 menit).',
            'Tahap 4 (Karya & Presentasi): Masing-masing kelompok menampilkan hasil diskusi atau karya visual mereka di depan kelas (15 menit).',
            'Tahap 5 (Evaluasi & Penguatan): Guru memberikan apresiasi "Bintang Hebat" serta meluruskan konsep yang belum tepat (10 menit).'
          ],
          penutup: [
            'Guru membimbing siswa menarik benang merah kesimpulan pembelajaran (5 menit).',
            'Refleksi belajar: Menempelkan stiker emotikon perasaan (senang, penasaran, paham) pada papan refleksi (3 menit).',
            'Doa bersama dan salam penutup (2 menit).'
          ]
        },
        asesmen: {
          diagnostik: 'Pertanyaan pemantik lisan di awal sesi untuk memetakan kesiapan belajar siswa.',
          formatif: 'Observasi keaktifan rubrik kolaborasi dan pemeriksaan pengerjaan LKPD kelompok selama proses belajar.',
          sumatif: 'Asesmen mandiri 5 soal uraian singkat / pilihan ganda di akhir jam pelajaran.'
        },
        pengayaanRemedial: 'Pengayaan: Siswa dengan capaian tinggi membuat peta pikiran kreatif. Remedial: Pendampingan individual / tutor sebaya dengan panduan kartu bergambar.',
        refleksiGuruDanSiswa: 'Apakah seluruh siswa berpartisipasi aktif? Model diferensiasi apa yang paling efektif mendorong antusiasme anak?'
      },
      lampiranLkpd: `LEMBAR KERJA PESERTA DIDIK (LKPD)\nMata Pelajaran: ${mataPelajaran} | ${kelas} SD\nTopik: ${topikBab}\nNama Kelompok: ........................\nAnggota: 1. ......... 2. ......... 3. .........\n\nPetunjuk:\n1. Bacalah petunjuk tugas bersama teman kelompokmu.\n2. Amatilah bahan amatan yang telah disiapkan oleh guru.\n3. Diskusikan jawaban dan tuliskan pada kolom yang tersedia!\n4. Hiaslah lembar kerja ini dengan rapi dan percaya diri!`,
      isAiGenerated: true
    };
  }

  if (tipe === 'cp') {
    return {
      judul: `Capaian Pembelajaran (CP) Resmi: ${mataPelajaran} - ${fase}`,
      kelas,
      fase,
      mataPelajaran,
      semester,
      alokasiWaktu: '1 Tahun Ajaran (Fasilitasi Fase)',
      topikBab,
      deskripsiUmum: `Dokumen Capaian Pembelajaran (CP) resmi Kurikulum Merdeka Kemendikbudristek untuk ${mataPelajaran} jenjang Sekolah Dasar (${fase}).`,
      kontenTeksLengkap: `A. RASIONAL MATA PELAJARAN ${mataPelajaran.toUpperCase()} SD
Pendidikan ${mataPelajaran} di Sekolah Dasar diarahkan untuk membekali peserta didik dengan kecakapan hidup, kemampuan bernalar kritis, bernalar kreatif, serta kepekaan sosial terhadap lingkungan sekitar mereka.

B. TUJUAN BELAJAR ${fase.toUpperCase()}
1. Mengembangkan pemahaman utuh mengenai esensi ${topikBab}.
2. Membentuk sikap mandiri, rasa ingin tahu yang tinggi, dan gotong royong.
3. Mengaplikasikan pengetahuan konsep secara bertahap dalam pemecahan masalah sederhana.

C. KARAKTERISTIK & ELEMEN MATA PELAJARAN
• Elemen Pemahaman Konsep: Peserta didik menguasai konsep dasar ${topikBab} melalui eksplorasi konkret.
• Elemen Keterampilan Proses: Mengamati, mempertanyakan, memprediksi, merencanakan, memproses data, dan mengomunikasikan hasil belajar.

D. DESKRIPSI CAPAIAN PER ELEMEN (FASE ${fase.charAt(5)}):
Pada akhir ${fase}, peserta didik menunjukkan kemahiran dalam menguraikan hubungan sebab-akibat terkait ${topikBab}, mempraktikkan keterampilan berpikir analitis ramah anak SD, serta mengekspresikan gagasan secara lisan dan tulisan dengan santun dan percaya diri.`,
      isAiGenerated: true
    };
  }

  if (tipe === 'atp') {
    return {
      judul: `Alur Tujuan Pembelajaran (ATP): ${mataPelajaran} - ${kelas}`,
      kelas,
      fase,
      mataPelajaran,
      semester,
      alokasiWaktu: '36 JP / Semester',
      topikBab,
      deskripsiUmum: `Alur Tujuan Pembelajaran (ATP) terstruktur berbasis urutan kompetensi logis dan pedagogis Kurikulum Merdeka SD.`,
      kontenTeksLengkap: `ALUR TUJUAN PEMBELAJARAN (ATP) KURIKULUM MERDEKA SD
Satuan Pendidikan: SD Negeri 002 Sei Beduk Kota Batam
Mata Pelajaran: ${mataPelajaran} | Jenjang: ${kelas} (${fase})
Tahun Ajaran: 2026/2027

URUTAN ALUR TUJUAN PEMBELAJARAN:
1. TP ${kelas.charAt(6)}.1: Mengidentifikasi karakteristik dan unsur-unsur dasar materi ${topikBab} (Alokasi: 4 JP | Profil: Mandiri & Bernalar Kritis).
2. TP ${kelas.charAt(6)}.2: Menjelaskan mekanisme, fungsi, dan keterkaitan materi ${topikBab} dalam konteks kehidupan sehari-hari anak SD (Alokasi: 6 JP | Profil: Bernalar Kritis).
3. TP ${kelas.charAt(6)}.3: Melakukan observasi kontekstual atau eksperimen sederhana di lingkungan sekolah/rumah (Alokasi: 6 JP | Profil: Bergotong Royong & Kreatif).
4. TP ${kelas.charAt(6)}.4: Menyusun laporan mini / karya visual kreatif hasil diskusi kelompok (Alokasi: 4 JP | Profil: Kreatif).
5. TP ${kelas.charAt(6)}.5: Mengevaluasi dan mempresentasikan solusi permasalahan kontekstual terkait topik (Alokasi: 4 JP | Profil: Mandiri).

PENILAIAN / ASESMEN:
- Asesmen Awal: Diagnostik non-kognitif & kognitif ringan.
- Asesmen Formatif: Lembar observasi, ceklis unjuk kerja, portofolio karya.
- Asesmen Sumatif: STS (Sumatif Tengah Semester) & SAS (Sumatif Akhir Semester).`,
      isAiGenerated: true
    };
  }

  if (tipe === 'prota') {
    return {
      judul: `Program Tahunan (PROTA): ${mataPelajaran} - ${kelas}`,
      kelas,
      fase,
      mataPelajaran,
      semester,
      alokasiWaktu: '72 JP (1 Tahun Ajaran)',
      topikBab,
      deskripsiUmum: `Rancangan alokasi jam mengajar tahunan Kurikulum Merdeka Sekolah Dasar untuk pemenuhan Capaian Pembelajaran.`,
      kontenTeksLengkap: `PROGRAM TAHUNAN (PROTA) KURIKULUM MERDEKA
Sekolah: SD Negeri 002 Sei Beduk Kota Batam
Kelas: ${kelas} (${fase}) | Mata Pelajaran: ${mataPelajaran}
Tahun Ajaran: 2026/2027

SEMESTER GANJIL:
Bab 1: Eksplorasi Dasar & ${topikBab} (12 JP)
Bab 2: Keterampilan Berpikir Kritis & Pengamatan Nyata (10 JP)
Bab 3: Asesmen Sumatif Tengah Semester (STS) & Pembahasan (4 JP)
Bab 4: Penerapan Kontekstual & Proyek Mini Anak SD (8 JP)
Bab 5: Asesmen Sumatif Akhir Semester (SAS) & Remedial (4 JP)
Total Semester Ganjil = 38 JP

SEMESTER GENAP:
Bab 6: Pendalaman Konsep Lanjutan ${topikBab} (12 JP)
Bab 7: Kolaborasi Tematik & Gelar Karya Siswa (10 JP)
Bab 8: Sumatif Tengah Semester Genap (4 JP)
Bab 9: Pemantapan Kompetensi & Ujian Kenaikan Kelas (8 JP)
Total Semester Genap = 34 JP
TOTAL ALOKASI KESELURUHAN = 72 JP / TAHUN`,
      isAiGenerated: true
    };
  }

  if (tipe === 'promes') {
    return {
      judul: `Program Semester (PROSEM): ${mataPelajaran} - ${kelas} (${semester})`,
      kelas,
      fase,
      mataPelajaran,
      semester,
      alokasiWaktu: '36 JP / Semester',
      topikBab,
      deskripsiUmum: `Distribusi rinci jam mengajar per minggu efektif pada semester ${semester} untuk jenjang ${kelas} SD.`,
      kontenTeksLengkap: `PROGRAM SEMESTER (PROSEM) KURIKULUM MERDEKA SD
Satuan Pendidikan: SD Negeri 002 Sei Beduk Kota Batam
Kelas / Fase: ${kelas} / ${fase} | Mapel: ${mataPelajaran}
Semester: ${semester} 2026/2027

DISTRIBUSI MINGGU EFEKTIF PER BULAN:
${semester === 'Ganjil' ? `• Juli: 3 Minggu Efektif (MPLS & Bab 1 Awal - 6 JP)
• Agustus: 4 Minggu Efektif (Bab 1 Lanjutan & Bab 2 - 8 JP)
• September: 4 Minggu Efektif (Pelaksanaan Asesmen STS & Refleksi - 8 JP)
• Oktober: 4 Minggu Efektif (Bab 3 Proyek Penguatan Karakter - 8 JP)
• November: 4 Minggu Efektif (Persiapan Ujian & Pemantapan TP - 8 JP)
• Desember: 2 Minggu Efektif (Asesmen SAS, Pengolahan E-Rapor & Pembagian Rapor)` : `• Januari: 4 Minggu Efektif (Bab 4 Pembukaan Semester Genap - 8 JP)
• Februari: 4 Minggu Efektif (Bab 5 Kolaborasi Sains & Bahasa - 8 JP)
• Maret: 4 Minggu Efektif (Asesmen Sumatif Tengah Semester Genap - 8 JP)
• April: 3 Minggu Efektif (Libur Idul Fitri & Proyek Akhir - 6 JP)
• Mei: 4 Minggu Efektif (Asesmen Akhir Tahun / US Kelas 6 - 8 JP)
• Juni: 2 Minggu Efektif (Pengolahan Raport & Kenaikan Kelas - 4 JP)`}

Catatan Guru: Seluruh distribusi jam telah memperhitungkan jadwal P5 (Projek Penguatan Profil Pelajar Pancasila) dan hari libur nasional.`,
      isAiGenerated: true
    };
  }

  if (tipe === 'lkpd') {
    return {
      judul: `Lembar Kerja Peserta Didik (LKPD): ${topikBab} - ${kelas}`,
      kelas,
      fase,
      mataPelajaran,
      semester,
      alokasiWaktu: '1 Pertemuan (2 JP)',
      topikBab,
      deskripsiUmum: `Lembar Kerja Peserta Didik (LKPD) ramah anak SD yang dilengkapi gambar, aktivitas seru, teka-teki pemantik, dan kolom refleksi.`,
      lampiranLkpd: `==========================================================
LEMBAR KERJA PESERTA DIDIK (LKPD) SD NEGERI 002 SEI BEDUK
==========================================================
Mata Pelajaran : ${mataPelajaran}
Kelas / Fase   : ${kelas} (${fase})
Topik / Materi : ${topikBab}
Nama Kelompok  : .......................................
Anggota        : 1. ..................... 3. .....................
                 2. ..................... 4. .....................

★ PETUNJUK MENYENANGKAN:
1. Bacalah basmalah / doa sebelum memulai kegiatan.
2. Amati gambar dan bahan amatan yang disediakan di meja belajarmu.
3. Kerjakan setiap tantangan di bawah bersama rekan satu kelompokmu!

[TANTANGAN 1: DETEKTIF CILIK]
Perhatikan lingkungan sekelilingmu atau bahan ajar guru.
Sebutkan 3 hal menarik yang kalian temukan terkait ${topikBab}:
a. ................................................................
b. ................................................................
c. ................................................................

[TANTANGAN 2: DISKUSI SERU]
Mengapa kita perlu mempelajari materi ${topikBab} ini? Apa manfaatnya untuk teman-teman dan keluarga di rumah?
Tuliskan pendapat kelompokmu:
...................................................................
...................................................................

[TANTANGAN 3: KARYA KREATIF]
Gambarlah skema sederhana atau buatlah slogan 1 kalimat tentang ${topikBab} pada kotak di bawah ini!
[                                                                 ]
[                                                                 ]
[                                                                 ]

★ REFLEKSI SAYA:
Berikan tanda centang (✓) pada emotikon yang sesuai:
[ ] Senang Sekali!   [ ] Cukup Paham   [ ] Perlu Bertanya Lagi`,
      rubrikPenilaian: 'Rubrik Penilaian LKPD SD: Partisipasi Aktif (Skor 1-4), Ketepatan Jawaban (Skor 1-4), Kerapian & Kreativitas Gambar/Slogan (Skor 1-4). Nilai Akhir = (Total Skor / 12) x 100.',
      isAiGenerated: true
    };
  }

  if (tipe === 'kktp') {
    return {
      judul: `Kriteria Ketercapaian Tujuan Pembelajaran (KKTP): ${mataPelajaran} - ${kelas}`,
      kelas,
      fase,
      mataPelajaran,
      semester,
      alokasiWaktu: 'Instrumen Penilaian Semester',
      topikBab,
      deskripsiUmum: `Instrumen KKTP Kurikulum Merdeka SD dengan pendekatan rubrik interval capaian dan panduan intervensi tindak lanjut.`,
      kontenTeksLengkap: `KRITERIA KETERCAPAIAN TUJUAN PEMBELAJARAN (KKTP) SD
Satuan Pendidikan: SD Negeri 002 Sei Beduk Kota Batam
Kelas: ${kelas} | Mata Pelajaran: ${mataPelajaran}
Materi Pokok: ${topikBab}

PENDEKATAN INTERVAL NILAI & KRITERIA KETERCAPAIAN:
1. Interval 0 - 65% (Perlu Bimbingan / Belum Tuntas):
   - Deskripsi: Peserta didik belum mampu mengidentifikasi konsep dasar ${topikBab}.
   - Tindak Lanjut: Diberikan bimbingan personal oleh guru dan tutor sebaya dengan kartu bergambar konkret.

2. Interval 66 - 75% (Cukup / Tuntas Bersyarat):
   - Deskripsi: Peserta didik mampu menjelaskan sebagian konsep dasar ${topikBab} namun masih memerlukan arahan dalam menyimpulkan tugas.
   - Tindak Lanjut: Diberikan latihan tambahan 2-3 soal terarah.

3. Interval 76 - 85% (Baik / Tuntas Mandiri):
   - Deskripsi: Peserta didik telah mampu memahami, menjelaskan, dan menyelesaikan tugas terkait ${topikBab} secara mandiri dan percaya diri.
   - Tindak Lanjut: Melanjutkan ke materi kompetensi selanjutnya.

4. Interval 86 - 100% (Sangat Baik / Mahir):
   - Deskripsi: Peserta didik menguasai konsep secara komprehensif, mampu memecahkan masalah kontekstual yang lebih kompleks, dan mampu membimbing teman lain.
   - Tindak Lanjut: Diberikan program pengayaan (enrichment) berupa proyek eksplorasi mini.`,
      isAiGenerated: true
    };
  }

  if (tipe === 'jurnal') {
    return {
      judul: `Jurnal Mengajar Harian Guru SD: ${mataPelajaran} - ${kelas}`,
      kelas,
      fase,
      mataPelajaran,
      semester,
      alokasiWaktu: 'Jurnal Pelaksanaan Harian',
      topikBab,
      deskripsiUmum: `Format Jurnal Mengajar Harian Guru Kelas / Guru Mata Pelajaran SD Kurikulum Merdeka terlengkap.`,
      kontenTeksLengkap: `JURNAL HARIAN MENGAJAR GURU SEKOLAH DASAR
Sekolah: SD Negeri 002 Sei Beduk Kota Batam
Guru Pengampu: Guru Kelas / Mapel SD
Mata Pelajaran: ${mataPelajaran} | Kelas: ${kelas} (${fase})
Hari / Tanggal: Rabu, 14 Oktober 2026 | Jam Ke: 1 - 2 (07.30 - 08.40 WIB)

1. TUJUAN PEMBELAJARAN (TP) HARI INI:
Peserta didik dapat memahami konsep pokok ${topikBab} serta mengidentifikasi contoh aplikasinya dalam kehidupan sehari-hari melalui diskusi terbimbing.

2. KEGIATAN PEMBELAJARAN YANG TERLAKSANA:
• Pembukaan: Doa pagi, cek kehadiran (28 hadir, 1 sakit), menyanyikan lagu Indonesia Raya & apersepsi cerita pendek.
• Kegiatan Inti: Menjelaskan materi ${topikBab} dengan media gambar, pembagian kelompok 4 orang, pengisian lembar LKPD, dan presentasi singkat perwakilan kelompok.
• Penutup: Refleksi bersama siswa dan penyampaian pesan pengingat untuk pembelajaran besok.

3. REKAPITULASI PRESENSI & KEAKTIFAN SISWA:
• Jumlah Siswa: 28 Siswa
• Hadir: 27 Siswa | Sakit: 1 Siswa (Daniel C.) | Izin: 0 | Alpa: 0
• Tingkat Partisipasi: 95% siswa sangat antusias dalam tanya jawab dan eksperimen kelompok.

4. REFLEKSI & CATATAN KHUSUS GURU:
Pembelajaran berjalan kondusif dan menyenangkan. Metode permainan tebak kata di awal sesi sangat efektif membangkitkan keaktifan anak SD yang biasanya pasif. 
Tindak Lanjut Esok: Memberikan apresiasi stiker bintang bagi kelompok yang paling tertib dan bersih dalam merapikan meja belajar.`,
      isAiGenerated: true
    };
  }

  // STS / SAS / US / ANBK / HARIAN
  const jenisUjianMap: Record<string, string> = {
    sts: 'Sumatif Tengah Semester (STS)',
    sas: 'Sumatif Akhir Semester (SAS)',
    us: 'Ujian Sekolah (US) / Asesmen Akhir SD',
    anbk: 'Asesmen Nasional Berbasis Komputer (ANBK) Literasi & Numerasi',
    harian: 'Penilaian Harian / Formatif (Ulangan Harian)'
  };
  const jenisUjian = jenisUjianMap[tipe] || 'Asesmen Sumatif SD';

  // Determine exact question sequence from distribusiSoal or fallback to jumlahSoal + jenisSoal
  const pgCount = Math.max(0, Math.min(50, Number(distribusiSoal?.pilihanGanda) || 0));
  const isianCount = Math.max(0, Math.min(50, Number(distribusiSoal?.isianSingkat) || 0));
  const uraianCount = Math.max(0, Math.min(50, Number(distribusiSoal?.uraian) || 0));
  const menjodohkanCount = Math.max(0, Math.min(50, Number(distribusiSoal?.menjodohkan) || 0));
  const benarSalahCount = Math.max(0, Math.min(50, Number(distribusiSoal?.benarSalah) || 0));
  const hasExplicitDistribution = (pgCount + isianCount + uraianCount + menjodohkanCount + benarSalahCount) > 0;

  const questionTypesSequence: Array<'Pilihan Ganda' | 'Isian Singkat' | 'Uraian' | 'Menjodohkan' | 'Benar/Salah'> = [];

  if (hasExplicitDistribution) {
    for (let i = 0; i < pgCount; i++) questionTypesSequence.push('Pilihan Ganda');
    for (let i = 0; i < isianCount; i++) questionTypesSequence.push('Isian Singkat');
    for (let i = 0; i < uraianCount; i++) questionTypesSequence.push('Uraian');
    for (let i = 0; i < menjodohkanCount; i++) questionTypesSequence.push('Menjodohkan');
    for (let i = 0; i < benarSalahCount; i++) questionTypesSequence.push('Benar/Salah');
  } else {
    const targetCount = Math.max(1, Math.min(50, Number(jumlahSoal) || 10));
    for (let i = 0; i < targetCount; i++) {
      const nomor = i + 1;
      if (jenisSoal.includes('Pilihan Ganda') && !jenisSoal.includes('Kombinasi') && !jenisSoal.includes('Campuran')) {
        questionTypesSequence.push('Pilihan Ganda');
      } else if (jenisSoal.includes('Isian') && !jenisSoal.includes('Kombinasi')) {
        questionTypesSequence.push('Isian Singkat');
      } else if (jenisSoal.includes('Uraian') && !jenisSoal.includes('Kombinasi')) {
        questionTypesSequence.push('Uraian');
      } else if (jenisSoal.includes('Menjodohkan')) {
        questionTypesSequence.push('Menjodohkan');
      } else if (jenisSoal.includes('Benar')) {
        questionTypesSequence.push('Benar/Salah');
      } else {
        const pgCut = Math.ceil(targetCount * 0.6);
        const isianCut = Math.ceil(targetCount * 0.8);
        if (nomor <= pgCut) questionTypesSequence.push('Pilihan Ganda');
        else if (nomor <= isianCut) questionTypesSequence.push('Isian Singkat');
        else questionTypesSequence.push('Uraian');
      }
    }
  }

  const targetCount = questionTypesSequence.length;
  const activeOpsi: OpsiPgType = opsiPg === 'ABC' || opsiPg === 'ABCDE' ? opsiPg : 'ABCD';
  const answerLetters = activeOpsi === 'ABC' ? ['A', 'B', 'C'] : activeOpsi === 'ABCDE' ? ['A', 'B', 'C', 'D', 'E'] : ['A', 'B', 'C', 'D'];
  const activeLevels = sanitizeLevels(levelKognitifList);
  const visualTargets = resolveVisualTargetNumbers(targetCount, visualMode, visualCustomNumbers);

  const generatedQuestions = questionTypesSequence.map((jenis, i) => {
    const nomor = i + 1;
    const cLevel: LevelKognitifType = activeLevels[i % activeLevels.length];
    const cognitiveVerb = COGNITIVE_VERBS[cLevel];

    let baseQuestion: Record<string, unknown>;
    if (jenis === 'Pilihan Ganda') {
      const pilihanObj: { a: string; b: string; c: string; d?: string; e?: string } = {
        a: `Pernyataan pertama mengenai konsep awal materi ${topikBab}`,
        b: `Penerapan tepat dan relevan dari ${topikBab} dalam kehidupan nyata peserta didik`,
        c: `Konsep ${topikBab} tidak memiliki hubungan dengan lingkungan sekitar`
      };
      if (activeOpsi === 'ABCD' || activeOpsi === 'ABCDE') {
        pilihanObj.d = `Penjelasan yang kurang tepat mengenai pokok materi ${mataPelajaran}`;
      }
      if (activeOpsi === 'ABCDE') {
        pilihanObj.e = `Alternatif kesimpulan lain yang belum sesuai dengan kaidah ${topikBab}`;
      }

      baseQuestion = {
        nomor,
        jenis,
        stimulus: tipe === 'anbk'
          ? `Teks/Infografis Literasi & Numerasi ANBK SD untuk butir ${nomor}: Studi kasus kontekstual mengenai ${topikBab}.`
          : `Stimulus kontekstual anak SD untuk butir ${nomor} terkait materi ${topikBab}.`,
        pertanyaan: `Berdasarkan pemahaman materi ${topikBab} pada butir soal nomor ${nomor}, manakah kesimpulan yang paling tepat sesuai kaidah pembelajaran ${mataPelajaran}?`,
        pilihan: pilihanObj,
        kunciJawaban: answerLetters[i % answerLetters.length],
        pembahasan: `Jawaban tepat adalah opsi kunci karena materi pokok ${topikBab} di ${kelas} menekankan pemahaman konsep yang bermakna dan aplikatif.`,
        levelKognitif: cLevel,
        indikatorSoal: `Disajikan stimulus materi ${topikBab}, peserta didik mampu ${cognitiveVerb} sesuai level kognitif ${cLevel}.`,
        bobot: 10
      };
    } else if (jenis === 'Isian Singkat') {
      baseQuestion = {
        nomor,
        jenis,
        pertanyaan: `Tuliskan istilah pokok atau contoh konkret penerapan dari ${topikBab} yang kalian amati di lingkungan sekolah atau rumah!`,
        kunciJawaban: `Penerapan tertib, teratur, dan disiplin sesuai kaidah materi ${topikBab}`,
        pembahasan: `Peserta didik menunjukkan pemahaman inti mengenai ${topikBab} dengan menuliskan jawaban singkat yang tepat dan lugas.`,
        levelKognitif: cLevel,
        indikatorSoal: `Peserta didik mampu ${cognitiveVerb} ${topikBab} melalui isian singkat (${cLevel}).`,
        bobot: 15
      };
    } else if (jenis === 'Menjodohkan') {
      baseQuestion = {
        nomor,
        jenis,
        pertanyaan: `Jodohkanlah pernyataan tentang aspek ${topikBab} berikut dengan pasangan karakteristik yang tepat!`,
        kunciJawaban: 'Pasangan A-2, B-3, C-1',
        pembahasan: 'Mencocokkan karakteristik materi dengan fungsi kontekstualnya.',
        levelKognitif: cLevel,
        indikatorSoal: `Peserta didik mampu ${cognitiveVerb} pasangan karakteristik ${topikBab} secara tepat (${cLevel}).`,
        bobot: 15
      };
    } else if (jenis === 'Benar/Salah') {
      baseQuestion = {
        nomor,
        jenis,
        pertanyaan: `Tentukan BENAR atau SALAH pernyataan berikut: "Penerapan konsep ${topikBab} selalu berhubungan erat dengan kehidupan sehari-hari siswa di jenjang ${kelas} SD."`,
        kunciJawaban: 'BENAR',
        pembahasan: 'Pembelajaran Kurikulum Merdeka selalu berbasis pada keterkaitan materi dengan dunia nyata anak SD.',
        levelKognitif: cLevel,
        indikatorSoal: `Disajikan pernyataan kontekstual, peserta didik dapat ${cognitiveVerb} kebenaran konsep ${topikBab} (${cLevel}).`,
        bobot: 10
      };
    } else {
      baseQuestion = {
        nomor,
        jenis,
        pertanyaan: `Jelaskan secara mendalam dan berikan analisis sederhana mengapa pemahaman mengenai ${topikBab} sangat penting bagi peserta didik kelas ${kelas}! Tuliskan minimal 2 alasan logis!`,
        kunciJawaban: `1. Membangun kecakapan bernalar kritis terhadap fenomena ${topikBab}. 2. Menumbuhkan karakter mandiri dan tanggung jawab dalam pengaplikasian sehari-hari.`,
        pembahasan: `Mengembangkan daya nalar analitis HOTS (Higher Order Thinking Skills) ramah anak Sekolah Dasar.`,
        levelKognitif: cLevel,
        indikatorSoal: `Peserta didik mampu ${cognitiveVerb} argumentasi uraian terkait ${topikBab} (${cLevel}).`,
        bobot: 20
      };
    }

    if (visualTargets.has(nomor)) {
      const visualData = buildFallbackEducationalSvg({
        nomor,
        mataPelajaran,
        topikBab,
        pertanyaan: String(baseQuestion.pertanyaan || topikBab),
        visualStyle,
        visualPrompt: visualPromptCustom || `${topikBab} - ${String(baseQuestion.pertanyaan || '')}`,
      });
      return { ...baseQuestion, ...visualData };
    }
    return baseQuestion;
  });

  const computedSummaryParts: string[] = [];
  if (hasExplicitDistribution) {
    if (pgCount > 0) computedSummaryParts.push(`${pgCount} PG (${activeOpsi})`);
    if (isianCount > 0) computedSummaryParts.push(`${isianCount} Isian`);
    if (uraianCount > 0) computedSummaryParts.push(`${uraianCount} Uraian`);
    if (menjodohkanCount > 0) computedSummaryParts.push(`${menjodohkanCount} Menjodohkan`);
    if (benarSalahCount > 0) computedSummaryParts.push(`${benarSalahCount} Benar/Salah`);
  }
  const finalJenisSoal = computedSummaryParts.length > 0 ? computedSummaryParts.join(', ') : jenisSoal;

  const defaultDurasi =
    tipe === 'us' ? '90 Menit' : tipe === 'anbk' ? '75 Menit' : tipe === 'harian' ? '45 Menit' : '60 Menit';

  return {
    judul: `Naskah Bank Soal ${jenisUjian}: ${mataPelajaran} - ${kelas}`,
    kelas,
    fase,
    mataPelajaran,
    semester,
    alokasiWaktu: alokasiWaktu || defaultDurasi,
    topikBab,
    jumlahSoal: targetCount,
    jenisSoal: finalJenisSoal,
    opsiPg: activeOpsi,
    levelKognitifTarget: activeLevels,
    visualMode,
    visualStyle,
    visualPromptCustom: visualPromptCustom || undefined,
    distribusiSoal: hasExplicitDistribution
      ? {
          pilihanGanda: pgCount,
          isianSingkat: isianCount,
          uraian: uraianCount,
          menjodohkan: menjodohkanCount,
          benarSalah: benarSalahCount
        }
      : undefined,
    deskripsiUmum: `Naskah bank soal resmi Kurikulum Merdeka SD berisi ${targetCount} butir soal (${finalJenisSoal}) pada level kognitif ${activeLevels.join(', ')} lengkap dengan kisi-kisi, kunci jawaban, dan pembahasan.`,
    soalList: generatedQuestions,
    rubrikPenilaian: `Pedoman Penskoran: Total ${targetCount} butir soal (${finalJenisSoal}) | Level Kognitif: ${activeLevels.join(', ')}. Pilihan Ganda = 10 poin/soal, Isian Singkat = 15 poin/soal, Menjodohkan = 15 poin/soal, Benar/Salah = 10 poin/soal, Uraian = 20 poin/soal. Nilai Akhir = (Total Skor Perolehan / Total Skor Maksimal) x 100.`,
    isAiGenerated: true
  };
}

// POST: /api/gemini/generate-curriculum
app.post('/api/gemini/generate-curriculum', async (req: Request, res: Response) => {
  const { 
    tipe, 
    kelas, 
    fase, 
    mataPelajaran, 
    topikBab, 
    semester, 
    alokasiWaktu, 
    modelPembelajaran, 
    catatanKhusus,
    jumlahSoal,
    jenisSoal,
    opsiPg = 'ABCD',
    distribusiSoal,
    levelKognitifList,
    visualMode = 'otomatis',
    visualStyle = 'otomatis',
    visualPromptCustom = '',
    visualCustomNumbers
  } = req.body;

  if (!tipe || !kelas || !mataPelajaran || !topikBab) {
    res.status(400).json({ error: 'Parameter tipe, kelas, mataPelajaran, dan topikBab wajib diisi.' });
    return;
  }

  const isSoalType = ['sts', 'sas', 'us', 'anbk', 'harian'].includes(tipe);
  const activeOpsi: OpsiPgType = opsiPg === 'ABC' || opsiPg === 'ABCDE' ? opsiPg : 'ABCD';
  const activeLevels = sanitizeLevels(levelKognitifList);
  const activeVisualMode: VisualModeType =
    visualMode === 'tanpa' || visualMode === 'semua' || visualMode === 'kustom' ? visualMode : 'otomatis';
  const activeVisualStyle: VisualStyleType =
    visualStyle === 'ilustrasi_sd' ||
    visualStyle === 'diagram_ipa' ||
    visualStyle === 'grafik_data' ||
    visualStyle === 'geometri_matematika' ||
    visualStyle === 'komik_cerita'
      ? visualStyle
      : 'otomatis';

  // Check if GEMINI_API_KEY is available
  if (!process.env.GEMINI_API_KEY) {
    const fallback = generateFallbackCurriculum({
      tipe,
      kelas,
      fase: fase || 'Fase B',
      mataPelajaran,
      topikBab,
      semester: semester || 'Ganjil',
      alokasiWaktu,
      modelPembelajaran,
      catatanKhusus,
      jumlahSoal: Number(jumlahSoal) || 10,
      jenisSoal: jenisSoal || 'Kombinasi (Pilihan Ganda, Isian, & Uraian)',
      opsiPg: activeOpsi,
      distribusiSoal,
      levelKognitifList: activeLevels,
      visualMode: activeVisualMode,
      visualStyle: activeVisualStyle,
      visualPromptCustom,
      visualCustomNumbers
    });
    res.json({ document: fallback, mode: 'template_engine' });
    return;
  }

  const pgCount = Math.max(0, Number(distribusiSoal?.pilihanGanda) || 0);
  const isianCount = Math.max(0, Number(distribusiSoal?.isianSingkat) || 0);
  const uraianCount = Math.max(0, Number(distribusiSoal?.uraian) || 0);
  const menjodohkanCount = Math.max(0, Number(distribusiSoal?.menjodohkan) || 0);
  const benarSalahCount = Math.max(0, Number(distribusiSoal?.benarSalah) || 0);
  const totalFromDist = pgCount + isianCount + uraianCount + menjodohkanCount + benarSalahCount;
  const totalRequested = totalFromDist > 0 ? totalFromDist : (Number(jumlahSoal) || 10);
  const visualTargetSet = resolveVisualTargetNumbers(totalRequested, activeVisualMode, visualCustomNumbers);
  const visualNumbersArray = Array.from(visualTargetSet).sort((a, b) => a - b);

  const pgOptionInstruction =
    activeOpsi === 'ABC'
      ? 'WAJIB tepat 3 opsi jawaban saja yaitu key "a", "b", dan "c" (JANGAN sertakan "d" atau "e"). Kunci jawaban hanya A, B, atau C.'
      : activeOpsi === 'ABCDE'
      ? 'WAJIB tepat 5 opsi jawaban yaitu key "a", "b", "c", "d", dan "e". Kunci jawaban A, B, C, D, atau E.'
      : 'WAJIB tepat 4 opsi jawaban saja yaitu key "a", "b", "c", dan "d" (JANGAN sertakan "e"). Kunci jawaban A, B, C, atau D.';

  const visualInstruction =
    visualNumbersArray.length > 0
      ? `- Ilustrasi Visual SVG: Untuk soal nomor [${visualNumbersArray.join(', ')}], WAJIB sertakan field "visualCaption" (judul gambar singkat dalam Bahasa Indonesia), "visualPrompt" (deskripsi gambar), dan "svgCode" berisi kode SVG edukatif ramah anak SD yang rapi, berwarna cerah, berlabel jelas, viewBox="0 0 480 240", xmlns="http://www.w3.org/2000/svg" (tanpa <script> atau URL eksternal). Gaya visual: ${activeVisualStyle}. Permintaan khusus guru: ${visualPromptCustom || 'Sesuaikan ilustrasi/diagram/grafik dengan konteks pertanyaan'}.`
      : '- Ilustrasi Visual: Tidak perlu menyertakan gambar visual.';

  const soalInstructionBlock = isSoalType
    ? `- Total Jumlah Butir Soal yang Wajib Dibuat: ${totalRequested} butir soal bernomor urut 1 sampai ${totalRequested}
${
  totalFromDist > 0
    ? `- Rincian Jumlah Tepat per Bentuk Soal (WAJIB DIPATUHI):
  * Pilihan Ganda: ${pgCount} soal (Format Opsi Pilihan Ganda: ${activeOpsi} -> ${pgOptionInstruction})
  * Isian Singkat: ${isianCount} soal
  * Uraian: ${uraianCount} soal
  * Menjodohkan: ${menjodohkanCount} soal
  * Benar/Salah: ${benarSalahCount} soal`
    : `- Bentuk / Jenis Soal: ${jenisSoal || 'Kombinasi (Pilihan Ganda, Isian Singkat, Uraian)'}
- Format Opsi Pilihan Ganda: ${activeOpsi} -> ${pgOptionInstruction}`
}
- Target Level Kognitif (Taksonomi Bloom): ${activeLevels.join(', ')} (WAJIB distribusikan field "levelKognitif" pada soal menggunakan level terpilih ini dan wajib isi "indikatorSoal" yang spesifik untuk Kisi-Kisi Soal!)
${visualInstruction}
PENTING KHUSUS SOAL: Pastikan jumlah soal tiap bentuk sama persis dengan rincian di atas dan nilai field "jenis" pada setiap item soal menggunakan salah satu dari: "Pilihan Ganda", "Isian Singkat", "Uraian", "Menjodohkan", atau "Benar/Salah".`
    : '';

  try {
    const prompt = `Anda adalah seorang Ahli Kurikulum Merdeka Pendidikan Dasar (SD) dari Kementerian Pendidikan, Kebudayaan, Riset, dan Teknologi Indonesia.
Tolong susun dokumen perangkat ajar resmi berkualitas tinggi dengan format JSON murni.

Informasi Input:
- Tipe Dokumen: ${tipe} (rpm = Rencana Pelaksanaan Pembelajaran/Modul Ajar, sts = Soal Sumatif Tengah Semester, sas = Soal Sumatif Akhir Semester, us = Soal Ujian Sekolah Akhir SD, anbk = Soal ANBK Literasi & Numerasi AKM SD, harian = Soal Penilaian Harian / Ulangan Harian, cp = Capaian Pembelajaran, atp = Alur Tujuan Pembelajaran, prota = Program Tahunan, promes = Program Semester, lkpd = Lembar Kerja Siswa, kktp = Kriteria Ketercapaian TP, jurnal = Jurnal Harian Mengajar Guru)
- Jenjang: Sekolah Dasar (SD)
- Kelas: ${kelas}
- Fase: ${fase || 'Sesuai jenjang kelas SD'}
- Mata Pelajaran: ${mataPelajaran}
- Topik / Bab: ${topikBab}
- Semester: ${semester || 'Ganjil'}
- Alokasi Waktu: ${alokasiWaktu || '2 x 35 Menit'}
- Model Pembelajaran: ${modelPembelajaran || 'Problem Based Learning (PBL) Berdiferensiasi'}
- Catatan Tambahan: ${catatanKhusus || 'Sesuai standar Kurikulum Merdeka SD'}
${soalInstructionBlock}

Bila tipe adalah 'rpm':
Kembalikan JSON dengan struktur:
{
  "judul": "Modul Ajar / RPM ...",
  "kelas": "${kelas}",
  "fase": "${fase}",
  "mataPelajaran": "${mataPelajaran}",
  "semester": "${semester}",
  "alokasiWaktu": "${alokasiWaktu}",
  "topikBab": "${topikBab}",
  "modelPembelajaran": "${modelPembelajaran}",
  "deskripsiUmum": "...",
  "komponenRpm": {
    "identitas": {
      "satuanPendidikan": "SD Negeri 002 Sei Beduk Kota Batam",
      "mataPelajaran": "${mataPelajaran}",
      "faseKelas": "${fase} / ${kelas}",
      "alokasiWaktu": "${alokasiWaktu}",
      "tahunAjaran": "2026/2027",
      "guruPengampu": "Guru Pengampu SD"
    },
    "capaianPembelajaran": "...",
    "tujuanPembelajaran": ["TP 1", "TP 2", "TP 3"],
    "profilPelajarPancasila": ["dimensi 1", "dimensi 2", "dimensi 3"],
    "saranaPrasarana": ["alat 1", "buku 2", "media 3"],
    "targetPesertaDidik": "...",
    "pemahamanBermakna": "...",
    "pertanyaanPemantik": ["pertanyaan 1", "pertanyaan 2"],
    "kegiatanPembelajaran": {
      "pendahuluan": ["kegiatan 1", "kegiatan 2"],
      "inti": ["kegiatan 1", "kegiatan 2", "kegiatan 3"],
      "penutup": ["kegiatan 1", "kegiatan 2"]
    },
    "asesmen": {
      "diagnostik": "...",
      "formatif": "...",
      "sumatif": "..."
    },
    "pengayaanRemedial": "...",
    "refleksiGuruDanSiswa": "..."
  },
  "lampiranLkpd": "teks petunjuk tugas LKPD interaktif siswa SD...",
  "isAiGenerated": true
}

Bila tipe adalah 'sts', 'sas', 'us', 'anbk', atau 'harian':
Kembalikan JSON dengan struktur:
{
  "judul": "Naskah Soal ...",
  "kelas": "${kelas}",
  "fase": "${fase}",
  "mataPelajaran": "${mataPelajaran}",
  "semester": "${semester}",
  "alokasiWaktu": "${alokasiWaktu || '60 Menit'}",
  "topikBab": "${topikBab}",
  "deskripsiUmum": "...",
  "soalList": [
    {
      "nomor": 1,
      "jenis": "Pilihan Ganda",
      "stimulus": "bacaan cerita atau infografis menarik...",
      "pertanyaan": "...",
      "pilihan": ${
        activeOpsi === 'ABC'
          ? '{ "a": "...", "b": "...", "c": "..." }'
          : activeOpsi === 'ABCDE'
          ? '{ "a": "...", "b": "...", "c": "...", "d": "...", "e": "..." }'
          : '{ "a": "...", "b": "...", "c": "...", "d": "..." }'
      },
      "kunciJawaban": "A",
      "pembahasan": "...",
      "levelKognitif": "C1/C2/C3/C4",
      "indikatorSoal": "...",
      "visualCaption": "opsional jika soal bergambar",
      "visualPrompt": "opsional deskripsi visual",
      "svgCode": "opsional <svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 480 240\">...</svg>",
      "bobot": 10
    }
  ],
  "rubrikPenilaian": "...",
  "isAiGenerated": true
}

Bila tipe adalah 'cp', 'atp', 'prota', 'promes', 'lkpd', 'kktp', atau 'jurnal':
Kembalikan JSON dengan struktur:
{
  "judul": "...",
  "kelas": "${kelas}",
  "fase": "${fase}",
  "mataPelajaran": "${mataPelajaran}",
  "semester": "${semester}",
  "alokasiWaktu": "...",
  "topikBab": "${topikBab}",
  "deskripsiUmum": "...",
  "kontenTeksLengkap": "...",
  "lampiranLkpd": "...",
  "rubrikPenilaian": "...",
  "isAiGenerated": true
}

PENTING: Hanya kembalikan output valid JSON tanpa teks pembuka atau penutup markdown (tanpa \`\`\`json).`;

    const response = await getAiClient().models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const rawText = response.text || '';
    let parsedData;
    try {
      parsedData = JSON.parse(rawText.trim());
    } catch {
      const cleaned = rawText.replace(/^```json\s*/i, '').replace(/\s*```$/i, '').trim();
      parsedData = JSON.parse(cleaned);
    }

    // Normalize Pilihan Ganda options, levelKognitif, indikatorSoal, and visual SVG
    if (isSoalType && Array.isArray(parsedData?.soalList)) {
      parsedData.soalList = parsedData.soalList.map((item: Record<string, unknown>, idx: number) => {
        const nomor = idx + 1;
        const rawLevel = typeof item.levelKognitif === 'string' ? item.levelKognitif.trim().toUpperCase() : '';
        const normalizedLevel: LevelKognitifType = VALID_COGNITIVE_LEVELS.includes(rawLevel as LevelKognitifType)
          ? (rawLevel as LevelKognitifType)
          : activeLevels[idx % activeLevels.length];
        const fallbackIndikator = `Peserta didik mampu ${COGNITIVE_VERBS[normalizedLevel]} ${topikBab} (${normalizedLevel}).`;
        const indikatorSoal =
          typeof item.indikatorSoal === 'string' && item.indikatorSoal.trim()
            ? item.indikatorSoal
            : fallbackIndikator;

        let visualFields: Record<string, unknown> = {};
        if (visualTargetSet.has(nomor)) {
          const cleanSvg = sanitizeSvgMarkup(typeof item.svgCode === 'string' ? item.svgCode : undefined);
          if (cleanSvg) {
            visualFields = {
              visualImageUrl: svgToDataUri(cleanSvg),
              visualCaption:
                typeof item.visualCaption === 'string' && item.visualCaption.trim()
                  ? item.visualCaption.trim()
                  : `Ilustrasi Soal ${nomor}: ${truncateLabel(topikBab, 36)}`,
              visualPrompt:
                typeof item.visualPrompt === 'string' && item.visualPrompt.trim()
                  ? item.visualPrompt.trim()
                  : visualPromptCustom || String(item.pertanyaan || topikBab),
              visualStyle: activeVisualStyle,
            };
          } else {
            visualFields = buildFallbackEducationalSvg({
              nomor,
              mataPelajaran,
              topikBab,
              pertanyaan: String(item.pertanyaan || topikBab),
              visualStyle: activeVisualStyle,
              visualPrompt:
                typeof item.visualPrompt === 'string' && item.visualPrompt.trim()
                  ? item.visualPrompt.trim()
                  : visualPromptCustom || String(item.pertanyaan || topikBab),
              visualCaption: typeof item.visualCaption === 'string' ? item.visualCaption : undefined,
            });
          }
        }

        const baseCleaned: Record<string, unknown> = {
          ...item,
          nomor,
          levelKognitif: normalizedLevel,
          indikatorSoal,
          ...visualFields,
        };
        delete baseCleaned.svgCode;

        if (item.jenis === 'Pilihan Ganda' && item.pilihan && typeof item.pilihan === 'object') {
          const p = item.pilihan as Record<string, string | undefined>;
          const normalizedPilihan: { a: string; b: string; c: string; d?: string; e?: string } = {
            a: p.a || 'Opsi A',
            b: p.b || 'Opsi B',
            c: p.c || 'Opsi C',
          };
          if (activeOpsi === 'ABCD' || activeOpsi === 'ABCDE') {
            normalizedPilihan.d = p.d || 'Opsi D';
          }
          if (activeOpsi === 'ABCDE') {
            normalizedPilihan.e = p.e || 'Opsi E';
          }
          return {
            ...baseCleaned,
            pilihan: normalizedPilihan,
          };
        }
        return baseCleaned;
      });
      parsedData.opsiPg = activeOpsi;
      parsedData.levelKognitifTarget = activeLevels;
      parsedData.visualMode = activeVisualMode;
      parsedData.visualStyle = activeVisualStyle;
      if (visualPromptCustom) {
        parsedData.visualPromptCustom = visualPromptCustom;
      }
      if (totalFromDist > 0) {
        parsedData.distribusiSoal = {
          pilihanGanda: pgCount,
          isianSingkat: isianCount,
          uraian: uraianCount,
          menjodohkan: menjodohkanCount,
          benarSalah: benarSalahCount,
        };
      }
    }

    res.json({ document: parsedData, mode: 'gemini_smart_ai' });
  } catch (error: unknown) {
    console.error('Gemini API curriculum error, using fallback:', error);
    const fallback = generateFallbackCurriculum({
      tipe,
      kelas,
      fase: fase || 'Fase B',
      mataPelajaran,
      topikBab,
      semester: semester || 'Ganjil',
      alokasiWaktu,
      modelPembelajaran,
      catatanKhusus,
      jumlahSoal: Number(jumlahSoal) || 10,
      jenisSoal: jenisSoal || 'Kombinasi (Pilihan Ganda, Isian, & Uraian)',
      opsiPg: activeOpsi,
      distribusiSoal,
      levelKognitifList: activeLevels,
      visualMode: activeVisualMode,
      visualStyle: activeVisualStyle,
      visualPromptCustom,
      visualCustomNumbers
    });
    res.json({ document: fallback, mode: 'smart_fallback', error: String(error) });
  }
});

// POST: /api/gemini/generate-visual (Generate / Regenerate visual SVG per question using free-tier gemini-4-hydrogen + vector fallback)
app.post('/api/gemini/generate-visual', async (req: Request, res: Response) => {
  const {
    nomor = 1,
    mataPelajaran = 'IPAS',
    kelas = 'Kelas 4',
    topikBab = 'Materi Pembelajaran SD',
    pertanyaan = '',
    visualStyle = 'otomatis',
    visualPrompt = '',
  } = req.body || {};

  const activeStyle: VisualStyleType =
    visualStyle === 'ilustrasi_sd' ||
    visualStyle === 'diagram_ipa' ||
    visualStyle === 'grafik_data' ||
    visualStyle === 'geometri_matematika' ||
    visualStyle === 'komik_cerita'
      ? visualStyle
      : 'otomatis';

  const finalPrompt = String(visualPrompt || pertanyaan || topikBab).trim();

  if (!process.env.GEMINI_API_KEY) {
    const fallbackVisual = buildFallbackEducationalSvg({
      nomor: Number(nomor) || 1,
      mataPelajaran: String(mataPelajaran),
      topikBab: String(topikBab),
      pertanyaan: String(pertanyaan),
      visualStyle: activeStyle,
      visualPrompt: finalPrompt,
    });
    res.json({ ...fallbackVisual, mode: 'vector_engine' });
    return;
  }

  try {
    const prompt = `Anda adalah Desainer Ilustrasi Edukatif Sekolah Dasar (SD) Indonesia.
Buatkan 1 ilustrasi vektor SVG yang jelas, menarik, berwarna cerah ramah anak SD, dan mendidik untuk melengkapi soal berikut:
- Mata Pelajaran: ${mataPelajaran} (${kelas})
- Topik: ${topikBab}
- Pertanyaan Soal No.${nomor}: ${pertanyaan}
- Gaya Visual: ${activeStyle}
- Keinginan / Deskripsi Visual Guru: ${finalPrompt}

Aturan Wajib:
1. Kembalikan JSON murni dengan struktur:
   {
     "visualCaption": "Judul gambar singkat bahasa Indonesia",
     "svgCode": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 480 240\">...</svg>"
   }
2. Gunakan bentuk SVG rapi (<rect>, <circle>, <ellipse>, <path>, <polygon>, <line>, <text>, <defs>/<linearGradient>).
3. Pastikan semua teks di dalam SVG memakai font-family="sans-serif", mudah dibaca, tidak saling bertumpuk, dan berada di dalam area 480x240.
4. DILARANG menggunakan <script>, <foreignObject>, atau URL eksternal.
5. Jangan menyertakan kunci jawaban secara langsung di dalam gambar.`;

    const response = await getAiClient().models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            visualCaption: { type: Type.STRING },
            svgCode: { type: Type.STRING },
          },
        },
      },
    });

    const rawText = (response.text || '').trim();
    const parsed = JSON.parse(rawText);
    const cleanSvg = sanitizeSvgMarkup(parsed?.svgCode);

    if (cleanSvg) {
      res.json({
        visualImageUrl: svgToDataUri(cleanSvg),
        visualCaption:
          typeof parsed?.visualCaption === 'string' && parsed.visualCaption.trim()
            ? parsed.visualCaption.trim()
            : `Ilustrasi Soal ${nomor}: ${truncateLabel(String(topikBab), 36)}`,
        visualPrompt: finalPrompt,
        visualStyle: activeStyle,
        mode: 'gemini_smart_ai',
      });
      return;
    }

    const fallbackVisual = buildFallbackEducationalSvg({
      nomor: Number(nomor) || 1,
      mataPelajaran: String(mataPelajaran),
      topikBab: String(topikBab),
      pertanyaan: String(pertanyaan),
      visualStyle: activeStyle,
      visualPrompt: finalPrompt,
      visualCaption: typeof parsed?.visualCaption === 'string' ? parsed.visualCaption : undefined,
    });
    res.json({ ...fallbackVisual, mode: 'vector_fallback' });
  } catch (err: unknown) {
    console.error('Gemini generate-visual error, using vector fallback:', err);
    const fallbackVisual = buildFallbackEducationalSvg({
      nomor: Number(nomor) || 1,
      mataPelajaran: String(mataPelajaran),
      topikBab: String(topikBab),
      pertanyaan: String(pertanyaan),
      visualStyle: activeStyle,
      visualPrompt: finalPrompt,
    });
    res.json({ ...fallbackVisual, mode: 'vector_fallback' });
  }
});

// Persistent shared state snapshot for Share & Publish continuity
const PUBLIC_SNAPSHOT_PATH = path.resolve(__dirname, 'public', 'sims-latest-snapshot.json');
const DIST_SNAPSHOT_PATH = path.resolve(__dirname, 'dist', 'sims-latest-snapshot.json');
const TMP_SNAPSHOT_PATH = '/tmp/sims-latest-snapshot.json';
const SNAPSHOT_HISTORY_DIR = path.resolve(__dirname, 'public', 'sims-snapshot-history');
const TMP_SNAPSHOT_HISTORY_DIR = '/tmp/sims-snapshot-history';

function getWritableHistoryDir(): string {
  if (process.env.VERCEL) return TMP_SNAPSHOT_HISTORY_DIR;
  try {
    if (!fs.existsSync(SNAPSHOT_HISTORY_DIR)) {
      fs.mkdirSync(SNAPSHOT_HISTORY_DIR, { recursive: true });
    }
    fs.accessSync(SNAPSHOT_HISTORY_DIR, fs.constants.W_OK);
    return SNAPSHOT_HISTORY_DIR;
  } catch {
    return TMP_SNAPSHOT_HISTORY_DIR;
  }
}

interface StoredSnapshotFile {
  updatedAt: number;
  version: number;
  data: Record<string, unknown>;
}

const DEFAULT_MOCK_USER_IDS = new Set([
  'usr-admin-1',
  'usr-guru-1',
  'usr-siswa-1',
  'usr-ortu-1',
]);

function isDefaultMockSnapshotServer(data?: Record<string, unknown> | null): boolean {
  if (!data || typeof data !== 'object') return true;
  const profile = data.schoolProfile as Record<string, unknown> | undefined;
  if (!profile) return true;

  const isDefaultSchool =
    profile.namaSekolah === 'SD Negeri 002 Sei Beduk Kota Batam' &&
    profile.npsn === '10404456' &&
    profile.kepalaSekolah === 'Hj. Nurhayati, S.Pd., M.M.' &&
    !profile.logoUrl;
  if (!isDefaultSchool) return false;

  const users = Array.isArray(data.users) ? (data.users as Array<Record<string, unknown>>) : [];
  const adminUser = users.find((u) => u.id === 'usr-admin-1');
  const hasCustomUsers =
    users.length !== 4 ||
    users.some((u) => !DEFAULT_MOCK_USER_IDS.has(String(u.id || ''))) ||
    !adminUser ||
    adminUser.namaLengkap !== 'Ismail, S.Pd.I., M.Pd' ||
    adminUser.username !== 'admin' ||
    adminUser.email !== 'ismailspdi37@gmail.com' ||
    (adminUser.password !== undefined && adminUser.password !== 'admin');
  if (hasCustomUsers) return false;

  const teachers = Array.isArray(data.teachers)
    ? (data.teachers as Array<Record<string, unknown>>)
    : [];
  if (
    teachers.length !== 6 ||
    teachers[0]?.namaLengkap !== 'Zuraida' ||
    teachers[1]?.namaLengkap !== 'Dedi Saputra'
  ) {
    return false;
  }

  const students = Array.isArray(data.students)
    ? (data.students as Array<Record<string, unknown>>)
    : [];
  if (
    students.length !== 14 ||
    students[0]?.namaLengkap !== 'Raffi Ahmad Pratama' ||
    students.some((s) => Boolean(s.fotoUrl || s.foto))
  ) {
    return false;
  }

  const events = Array.isArray(data.events)
    ? (data.events as Array<Record<string, unknown>>)
    : [];
  if (
    events.length !== 2 ||
    events.some(
      (ev) =>
        (Array.isArray(ev.fotoKegiatan) && ev.fotoKegiatan.length > 0) ||
        (Array.isArray(ev.fotoDokumentasi) && ev.fotoDokumentasi.length > 0)
    )
  ) {
    return false;
  }

  const letters = Array.isArray(data.letters) ? data.letters : [];
  if (letters.length !== 2) return false;

  const grades = Array.isArray(data.grades) ? data.grades : [];
  if (grades.length !== 4) return false;

  const documentations = Array.isArray(data.documentations) ? data.documentations : [];
  if (documentations.length !== 1) return false;

  const curriculumDocs = Array.isArray(data.curriculumDocs) ? data.curriculumDocs : [];
  if (curriculumDocs.length !== 4) return false;

  const admUjian = data.admUjian as Record<string, unknown> | undefined;
  const admSettings = admUjian?.settings as Record<string, unknown> | undefined;
  const admParticipants = Array.isArray(admUjian?.participants) ? admUjian.participants : null;
  if (
    admSettings &&
    (admSettings.namaSekolah !== 'SD Negeri 002 Sei Beduk Kota Batam' ||
      admSettings.kepalaSekolah !== 'Hj. Nurhayati, S.Pd., M.M.' ||
      (admParticipants && admParticipants.length !== 14))
  ) {
    return false;
  }

  return true;
}

function archiveSnapshotToHistory(snapshot: StoredSnapshotFile): void {
  try {
    if (isDefaultMockSnapshotServer(snapshot.data)) return;
    const historyDir = getWritableHistoryDir();
    if (!fs.existsSync(historyDir)) {
      fs.mkdirSync(historyDir, { recursive: true });
    }
    const fileName = `snapshot-v${snapshot.version}-${snapshot.updatedAt}.json`;
    const targetPath = path.resolve(historyDir, fileName);
    if (!fs.existsSync(targetPath)) {
      fs.writeFileSync(targetPath, JSON.stringify(snapshot), 'utf-8');
    }

    // Keep up to 12 newest history snapshots
    const entries = fs
      .readdirSync(historyDir)
      .filter((f) => /^snapshot-v\d+-\d+\.json$/.test(f))
      .map((f) => {
        const full = path.resolve(historyDir, f);
        const stat = fs.statSync(full);
        return { f, full, mtime: stat.mtimeMs };
      })
      .sort((a, b) => b.mtime - a.mtime);

    for (const stale of entries.slice(12)) {
      try {
        fs.unlinkSync(stale.full);
      } catch {
        // ignore cleanup error
      }
    }
  } catch (err) {
    console.warn('Warning archiving snapshot history:', err);
  }
}

function readLatestSnapshotFile(): StoredSnapshotFile | null {
  const candidates = [TMP_SNAPSHOT_PATH, PUBLIC_SNAPSHOT_PATH, DIST_SNAPSHOT_PATH];
  for (const filePath of candidates) {
    try {
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, 'utf-8');
        const parsed = JSON.parse(raw) as Partial<StoredSnapshotFile>;
        if (
          parsed &&
          typeof parsed.updatedAt === 'number' &&
          parsed.data &&
          typeof parsed.data === 'object'
        ) {
          return {
            updatedAt: parsed.updatedAt,
            version: typeof parsed.version === 'number' ? parsed.version : 1,
            data: parsed.data,
          };
        }
      }
    } catch (err) {
      console.warn(`Warning reading snapshot ${filePath}:`, err);
    }
  }
  return null;
}

function writeLatestSnapshotFile(snapshot: StoredSnapshotFile): void {
  const serialized = JSON.stringify(snapshot);
  try {
    const tmpFile = `${TMP_SNAPSHOT_PATH}.tmp`;
    fs.writeFileSync(tmpFile, serialized, 'utf-8');
    fs.renameSync(tmpFile, TMP_SNAPSHOT_PATH);
  } catch {
    // ignore /tmp write errors if unavailable
  }

  if (process.env.VERCEL) return;

  try {
    const publicDir = path.dirname(PUBLIC_SNAPSHOT_PATH);
    if (!fs.existsSync(publicDir)) {
      fs.mkdirSync(publicDir, { recursive: true });
    }
    const tmpPublic = `${PUBLIC_SNAPSHOT_PATH}.tmp`;
    fs.writeFileSync(tmpPublic, serialized, 'utf-8');
    fs.renameSync(tmpPublic, PUBLIC_SNAPSHOT_PATH);

    const distDir = path.dirname(DIST_SNAPSHOT_PATH);
    if (fs.existsSync(distDir)) {
      const tmpDist = `${DIST_SNAPSHOT_PATH}.tmp`;
      fs.writeFileSync(tmpDist, serialized, 'utf-8');
      fs.renameSync(tmpDist, DIST_SNAPSHOT_PATH);
    }
  } catch (err) {
    console.warn('Warning writing public/dist snapshot (fallback /tmp used):', err);
  }
}

app.get('/api/sims-state', (_req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  const existing = readLatestSnapshotFile();
  if (!existing) {
    res.json({ exists: false });
    return;
  }
  res.json({
    exists: true,
    updatedAt: existing.updatedAt,
    version: existing.version,
    data: existing.data,
  });
});

app.post('/api/sims-state', (req: Request, res: Response) => {
  try {
    const { updatedAt, data, force } = req.body as {
      updatedAt?: number;
      data?: Record<string, unknown>;
      force?: boolean;
    };

    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      res.status(400).json({ error: 'Payload data tidak valid.' });
      return;
    }

    const existing = readLatestSnapshotFile();
    const nextUpdatedAt = typeof updatedAt === 'number' && updatedAt > 0 ? updatedAt : Date.now();

    // Never overwrite a customized server snapshot (or redundantly bump existing default snapshot) with default mock data unless forced
    if (existing && !force && isDefaultMockSnapshotServer(data)) {
      res.json({
        ok: true,
        updatedAt: existing.updatedAt,
        version: existing.version,
        skippedDefaultOverwrite: true,
      });
      return;
    }

    // Do not overwrite a newer snapshot with an older payload unless forced
    if (existing && !force && existing.updatedAt > nextUpdatedAt) {
      res.json({
        ok: true,
        updatedAt: existing.updatedAt,
        version: existing.version,
        skippedStale: true,
      });
      return;
    }

    if (existing) {
      archiveSnapshotToHistory(existing);
    }

    const nextSnapshot: StoredSnapshotFile = {
      updatedAt: nextUpdatedAt,
      version: (existing?.version || 0) + 1,
      data,
    };

    writeLatestSnapshotFile(nextSnapshot);
    res.json({
      ok: true,
      updatedAt: nextSnapshot.updatedAt,
      version: nextSnapshot.version,
    });
  } catch (err) {
    console.error('Error saving /api/sims-state:', err);
    res.status(500).json({ error: 'Gagal menyimpan snapshot data aplikasi.' });
  }
});

app.get('/api/sims-state/history', (_req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const historyDir = fs.existsSync(SNAPSHOT_HISTORY_DIR)
      ? SNAPSHOT_HISTORY_DIR
      : getWritableHistoryDir();
    if (!fs.existsSync(historyDir)) {
      res.json({ items: [] });
      return;
    }
    const files = fs
      .readdirSync(historyDir)
      .filter((f) => /^snapshot-v\d+-\d+\.json$/.test(f));

    const items = files
      .map((fileName) => {
        try {
          const full = path.resolve(historyDir, fileName);
          const stat = fs.statSync(full);
          const parsed = JSON.parse(fs.readFileSync(full, 'utf-8')) as Partial<StoredSnapshotFile>;
          const profile = (parsed.data?.schoolProfile as Record<string, unknown>) || {};
          const teachers = Array.isArray(parsed.data?.teachers) ? parsed.data.teachers : [];
          const students = Array.isArray(parsed.data?.students) ? parsed.data.students : [];
          return {
            id: fileName,
            updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : stat.mtimeMs,
            version: typeof parsed.version === 'number' ? parsed.version : 1,
            sizeBytes: stat.size,
            namaSekolah: String(profile.namaSekolah || 'Sekolah'),
            kepalaSekolah: String(profile.kepalaSekolah || '-'),
            teachersCount: teachers.length,
            studentsCount: students.length,
          };
        } catch {
          return null;
        }
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => b.updatedAt - a.updatedAt);

    res.json({ items });
  } catch (err) {
    console.error('Error reading snapshot history:', err);
    res.json({ items: [] });
  }
});

app.post('/api/sims-state/restore-history', (req: Request, res: Response) => {
  try {
    const { id } = req.body as { id?: string };
    const safeName = typeof id === 'string' ? path.basename(id) : '';
    if (!/^snapshot-v\d+-\d+\.json$/.test(safeName)) {
      res.status(400).json({ error: 'ID snapshot riwayat tidak valid.' });
      return;
    }
    const primaryPath = path.resolve(SNAPSHOT_HISTORY_DIR, safeName);
    const tmpPath = path.resolve(TMP_SNAPSHOT_HISTORY_DIR, safeName);
    const targetPath = fs.existsSync(tmpPath) ? tmpPath : primaryPath;
    if (!fs.existsSync(targetPath)) {
      res.status(404).json({ error: 'File riwayat snapshot tidak ditemukan.' });
      return;
    }
    const parsed = JSON.parse(fs.readFileSync(targetPath, 'utf-8')) as Partial<StoredSnapshotFile>;
    if (!parsed?.data || typeof parsed.data !== 'object') {
      res.status(400).json({ error: 'Isi snapshot tidak valid.' });
      return;
    }

    const existing = readLatestSnapshotFile();
    if (existing) {
      archiveSnapshotToHistory(existing);
    }

    const nextSnapshot: StoredSnapshotFile = {
      updatedAt: Date.now(),
      version: (existing?.version || 0) + 1,
      data: parsed.data,
    };
    writeLatestSnapshotFile(nextSnapshot);

    res.json({
      exists: true,
      updatedAt: nextSnapshot.updatedAt,
      version: nextSnapshot.version,
      data: nextSnapshot.data,
    });
  } catch (err) {
    console.error('Error restoring snapshot history:', err);
    res.status(500).json({ error: 'Gagal memulihkan snapshot dari riwayat server.' });
  }
});

// Health check endpoint for Cloud Run and monitoring
app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', uptime: process.uptime() });
});

// Setup dev server with Vite middlewares, or static serving in production
async function startServer() {
  const distPath = path.resolve(__dirname, 'dist');
  const distIndexPath = path.resolve(distPath, 'index.html');
  const hasDistIndex = fs.existsSync(distIndexPath);
  const isProd = process.env.NODE_ENV === 'production';
  const httpServer = http.createServer(app);

  if (isProd && hasDistIndex) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(distIndexPath);
    });
  } else {
    const disableHmr = process.env.DISABLE_HMR === 'true';

    if (disableHmr) {
      app.get('/@vite/client', (_req, res) => {
        res.setHeader('Content-Type', 'application/javascript');
        res.send(`
export const ErrorOverlay = class {};
export const createHotContext = () => ({
  accept() {},
  dispose() {},
  prune() {},
  invalidate() {},
  decline() {},
  on() {},
  off() {},
  send() {},
});
export const updateStyle = (id, content) => {
  let style = document.querySelector('style[data-vite-dev-id="' + id + '"]');
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('data-vite-dev-id', id);
    document.head.appendChild(style);
  }
  style.textContent = content;
};
export const removeStyle = (id) => {
  const style = document.querySelector('style[data-vite-dev-id="' + id + '"]');
  if (style) style.remove();
};
export const injectQuery = (url) => url;
`);
      });
    }

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: disableHmr ? false : { server: httpServer },
        ws: disableHmr ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server SIMS SD running at http://0.0.0.0:${PORT}`);
  });
}

if (process.env.VERCEL) {
  const distPath = path.resolve(__dirname, 'dist');
  const distIndexPath = path.resolve(distPath, 'index.html');
  if (fs.existsSync(distIndexPath)) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(distIndexPath);
    });
  }
} else {
  startServer();
}

export { app };
export default app;
