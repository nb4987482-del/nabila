const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' },
  pingInterval: 10000,
  pingTimeout: 10000,
});

app.use(express.static(path.join(__dirname, 'public')));
app.use('/petak_umpet', express.static(path.join(__dirname, 'public')));

// ==============================
// KONSTANTA GAME
// ==============================
const PORT = process.env.PORT || 3000;

const MAX_PLAYERS = 8;
const MIN_PLAYERS = 2;

const HIDE_PHASE_SECONDS = 15;
const SEEK_PHASE_SECONDS = 90;
const MIN_SEEK_SECONDS = 30;
const MAX_SEEK_SECONDS = 300;

const PLAYER_RADIUS = 18;
const HIDER_SPEED = 215;
const SEEKER_SPEED = 238;

const SEEKER_VISION_RADIUS = 235;
const CATCH_RADIUS = 66;
const HIDE_INTERACT_RADIUS = 58;
const HIDE_COOLDOWN_MS = 2000;
const SEEKER_ACTION_COOLDOWN_MS = 450;

const DIFFICULTY_PRESETS = {
  mudah: {
    label: 'Mudah',
    hideDuration: 20,
    visionRadius: 195,
    seekerSpeed: 220,
    hiderSpeed: 225,
    hideCooldownMs: 1500,
  },
  sedang: {
    label: 'Sedang',
    hideDuration: 15,
    visionRadius: 235,
    seekerSpeed: 238,
    hiderSpeed: 215,
    hideCooldownMs: 2000,
  },
  sulit: {
    label: 'Sulit',
    hideDuration: 10,
    visionRadius: 285,
    seekerSpeed: 258,
    hiderSpeed: 205,
    hideCooldownMs: 2800,
  },
};

function getDifficultyConfig(room) {
  return DIFFICULTY_PRESETS[room.difficulty] || DIFFICULTY_PRESETS.sedang;
}

const SIM_TICK_HZ = 30;
const SNAPSHOT_HZ = 20;

const PLAYER_COLORS = [
  '#FF595E', // Merah koral
  '#1982C4', // Biru cerah
  '#8AC926', // Hijau limau
  '#FFCA3A', // Kuning emas
  '#6A4C93', // Ungu
  '#FF924C', // Oranye
  '#00BBF9', // Cyan
  '#F15BB5', // Pink magenta
];

// ==============================
// DEFINISI PETA (SINGLE SOURCE OF TRUTH)
// ==============================
const MAP = {
  width: 1600,
  height: 1100,
  rooms: [
    { id: 'living', name: 'Ruang Tamu', x: 24, y: 24, w: 486, h: 356, floorColor: '#2b2d42' },
    { id: 'library', name: 'Perpustakaan', x: 530, y: 24, w: 540, h: 356, floorColor: '#312b3f' },
    { id: 'kitchen', name: 'Dapur', x: 1090, y: 24, w: 486, h: 356, floorColor: '#27373c' },
    { id: 'hall', name: 'Koridor Tengah', x: 24, y: 400, w: 1552, h: 300, floorColor: '#252a38' },
    { id: 'bedroom', name: 'Kamar Tidur', x: 24, y: 720, w: 486, h: 356, floorColor: '#33293a' },
    { id: 'garden', name: 'Taman Dalam', x: 530, y: 720, w: 540, h: 356, floorColor: '#22382c' },
    { id: 'storage', name: 'Gudang', x: 1090, y: 720, w: 486, h: 356, floorColor: '#352f28' },
  ],
  walls: [
    // Batas luar
    { x: 0, y: 0, w: 1600, h: 24, kind: 'wall' },
    { x: 0, y: 1076, w: 1600, h: 24, kind: 'wall' },
    { x: 0, y: 24, w: 24, h: 1052, kind: 'wall' },
    { x: 1576, y: 24, w: 24, h: 1052, kind: 'wall' },

    // Sekat horizontal atas (y = 380) dengan 3 pintu lebar 110px
    { x: 24, y: 380, w: 196, h: 20, kind: 'wall' },
    { x: 330, y: 380, w: 190, h: 20, kind: 'wall' },
    { x: 520, y: 380, w: 225, h: 20, kind: 'wall' },
    { x: 855, y: 380, w: 225, h: 20, kind: 'wall' },
    { x: 1080, y: 380, w: 190, h: 20, kind: 'wall' },
    { x: 1380, y: 380, w: 196, h: 20, kind: 'wall' },

    // Sekat vertikal baris atas dengan 2 pintu lebar 110px
    { x: 510, y: 24, w: 20, h: 121, kind: 'wall' },
    { x: 510, y: 255, w: 20, h: 125, kind: 'wall' },
    { x: 1070, y: 24, w: 20, h: 121, kind: 'wall' },
    { x: 1070, y: 255, w: 20, h: 125, kind: 'wall' },

    // Sekat horizontal bawah (y = 700) dengan 3 pintu lebar 110px
    { x: 24, y: 700, w: 196, h: 20, kind: 'wall' },
    { x: 330, y: 700, w: 190, h: 20, kind: 'wall' },
    { x: 520, y: 700, w: 225, h: 20, kind: 'wall' },
    { x: 855, y: 700, w: 225, h: 20, kind: 'wall' },
    { x: 1080, y: 700, w: 190, h: 20, kind: 'wall' },
    { x: 1380, y: 700, w: 196, h: 20, kind: 'wall' },

    // Sekat vertikal baris bawah dengan 2 pintu lebar 110px
    { x: 510, y: 720, w: 20, h: 125, kind: 'wall' },
    { x: 510, y: 955, w: 20, h: 121, kind: 'wall' },
    { x: 1070, y: 720, w: 20, h: 125, kind: 'wall' },
    { x: 1070, y: 955, w: 20, h: 121, kind: 'wall' },

    // Pilar / furnitur solid di tiap ruangan
    { x: 420, y: 495, w: 130, h: 110, kind: 'pillar' },
    { x: 1050, y: 495, w: 130, h: 110, kind: 'pillar' },
    { x: 190, y: 150, w: 120, h: 48, kind: 'furniture', label: 'Sofa' },
    { x: 750, y: 140, w: 100, h: 110, kind: 'furniture', label: 'Rak Buku' },
    { x: 1270, y: 150, w: 120, h: 48, kind: 'furniture', label: 'Meja Dapur' },
    { x: 185, y: 865, w: 130, h: 70, kind: 'furniture', label: 'Kasur' },
    { x: 750, y: 850, w: 100, h: 90, kind: 'furniture', label: 'Air Mancur' },
    { x: 1280, y: 860, w: 110, h: 75, kind: 'furniture', label: 'Peti' },
  ],
  doors: [
    { id: 'd1', x: 220, y: 380, w: 110, h: 20, orientation: 'h' },
    { id: 'd2', x: 745, y: 380, w: 110, h: 20, orientation: 'h' },
    { id: 'd3', x: 1270, y: 380, w: 110, h: 20, orientation: 'h' },
    { id: 'd4', x: 510, y: 145, w: 20, h: 110, orientation: 'v' },
    { id: 'd5', x: 1070, y: 145, w: 20, h: 110, orientation: 'v' },
    { id: 'd6', x: 220, y: 700, w: 110, h: 20, orientation: 'h' },
    { id: 'd7', x: 745, y: 700, w: 110, h: 20, orientation: 'h' },
    { id: 'd8', x: 1270, y: 700, w: 110, h: 20, orientation: 'h' },
    { id: 'd9', x: 510, y: 845, w: 20, h: 110, orientation: 'v' },
    { id: 'd10', x: 1070, y: 845, w: 20, h: 110, orientation: 'v' },
  ],
  hidingSpots: [
    { id: 'hs1', type: 'lemari', x: 75, y: 80, r: 26 },
    { id: 'hs2', type: 'tong', x: 455, y: 80, r: 22 },
    { id: 'hs3', type: 'lemari', x: 580, y: 75, r: 26 },
    { id: 'hs4', type: 'lemari', x: 1010, y: 325, r: 26 },
    { id: 'hs5', type: 'tong', x: 1140, y: 80, r: 22 },
    { id: 'hs6', type: 'lemari', x: 1515, y: 320, r: 26 },
    { id: 'hs7', type: 'semak', x: 105, y: 550, r: 28 },
    { id: 'hs8', type: 'tong', x: 800, y: 445, r: 22 },
    { id: 'hs9', type: 'semak', x: 1495, y: 550, r: 28 },
    { id: 'hs10', type: 'lemari', x: 75, y: 1010, r: 26 },
    { id: 'hs11', type: 'tong', x: 455, y: 1015, r: 22 },
    { id: 'hs12', type: 'semak', x: 585, y: 780, r: 28 },
    { id: 'hs13', type: 'semak', x: 1010, y: 1010, r: 28 },
    { id: 'hs14', type: 'tong', x: 1140, y: 1015, r: 22 },
    { id: 'hs15', type: 'tong', x: 1515, y: 780, r: 22 },
  ],
  seekerSpawn: { x: 800, y: 550 },
  hiderSpawns: [
    { x: 250, y: 260 },
    { x: 650, y: 200 },
    { x: 1340, y: 260 },
    { x: 250, y: 800 },
    { x: 650, y: 900 },
    { x: 1340, y: 800 },
    { x: 260, y: 550 },
  ],
};

const OUTER_WALLS = [
  { x: 0, y: 0, w: 1600, h: 24, kind: 'wall' },
  { x: 0, y: 1076, w: 1600, h: 24, kind: 'wall' },
  { x: 0, y: 24, w: 24, h: 1052, kind: 'wall' },
  { x: 1576, y: 24, w: 24, h: 1052, kind: 'wall' },
];

const SEKOLAH_MAP = {
  width: 1600,
  height: 1100,
  rooms: [
    { id: 'living', name: 'Kelas 1A', x: 24, y: 24, w: 596, h: 346, floorColor: '#2a3447' },
    { id: 'library', name: 'Perpustakaan', x: 24, y: 370, w: 596, h: 360, floorColor: '#332b42' },
    { id: 'bedroom', name: 'Lab Komputer', x: 24, y: 730, w: 596, h: 346, floorColor: '#253244' },
    { id: 'hall', name: 'Lorong Utama', x: 620, y: 24, w: 360, h: 1052, floorColor: '#242a38' },
    { id: 'kitchen', name: 'Kantin', x: 980, y: 24, w: 596, h: 346, floorColor: '#2b3b36' },
    { id: 'garden', name: 'Aula', x: 980, y: 370, w: 596, h: 360, floorColor: '#362d3c' },
    { id: 'storage', name: 'UKS', x: 980, y: 730, w: 596, h: 346, floorColor: '#2b3c3c' },
  ],
  walls: [
    ...OUTER_WALLS,
    // Dinding vertikal lorong kiri (x=610) dengan 3 pintu
    { x: 610, y: 24, w: 20, h: 126, kind: 'wall' },
    { x: 610, y: 260, w: 20, h: 240, kind: 'wall' },
    { x: 610, y: 610, w: 20, h: 240, kind: 'wall' },
    { x: 610, y: 960, w: 20, h: 116, kind: 'wall' },
    // Dinding vertikal lorong kanan (x=970) dengan 3 pintu
    { x: 970, y: 24, w: 20, h: 126, kind: 'wall' },
    { x: 970, y: 260, w: 20, h: 240, kind: 'wall' },
    { x: 970, y: 610, w: 20, h: 240, kind: 'wall' },
    { x: 970, y: 960, w: 20, h: 116, kind: 'wall' },
    // Sekat antar kelas kiri (y=360 & y=720)
    { x: 24, y: 360, w: 236, h: 20, kind: 'wall' },
    { x: 370, y: 360, w: 240, h: 20, kind: 'wall' },
    { x: 24, y: 720, w: 236, h: 20, kind: 'wall' },
    { x: 370, y: 720, w: 240, h: 20, kind: 'wall' },
    // Sekat antar ruangan kanan (y=360 & y=720)
    { x: 990, y: 360, w: 230, h: 20, kind: 'wall' },
    { x: 1330, y: 360, w: 246, h: 20, kind: 'wall' },
    { x: 990, y: 720, w: 230, h: 20, kind: 'wall' },
    { x: 1330, y: 720, w: 246, h: 20, kind: 'wall' },
    // Pilar lorong & furnitur sekolah
    { x: 755, y: 250, w: 90, h: 90, kind: 'pillar' },
    { x: 755, y: 760, w: 90, h: 90, kind: 'pillar' },
    { x: 240, y: 150, w: 130, h: 50, kind: 'furniture', label: 'Meja Guru' },
    { x: 250, y: 510, w: 120, h: 90, kind: 'furniture', label: 'Rak Buku' },
    { x: 240, y: 880, w: 140, h: 55, kind: 'furniture', label: 'Meja PC' },
    { x: 1220, y: 150, w: 140, h: 50, kind: 'furniture', label: 'Meja Kantin' },
    { x: 1230, y: 500, w: 130, h: 100, kind: 'furniture', label: 'Panggung' },
    { x: 1230, y: 880, w: 120, h: 65, kind: 'furniture', label: 'Ranjang UKS' },
  ],
  doors: [
    { id: 'd1', x: 610, y: 150, w: 20, h: 110, orientation: 'v' },
    { id: 'd2', x: 610, y: 500, w: 20, h: 110, orientation: 'v' },
    { id: 'd3', x: 610, y: 850, w: 20, h: 110, orientation: 'v' },
    { id: 'd4', x: 970, y: 150, w: 20, h: 110, orientation: 'v' },
    { id: 'd5', x: 970, y: 500, w: 20, h: 110, orientation: 'v' },
    { id: 'd6', x: 970, y: 850, w: 20, h: 110, orientation: 'v' },
    { id: 'd7', x: 260, y: 360, w: 110, h: 20, orientation: 'h' },
    { id: 'd8', x: 260, y: 720, w: 110, h: 20, orientation: 'h' },
    { id: 'd9', x: 1220, y: 360, w: 110, h: 20, orientation: 'h' },
    { id: 'd10', x: 1220, y: 720, w: 110, h: 20, orientation: 'h' },
  ],
  hidingSpots: [
    { id: 'hs1', type: 'lemari', x: 80, y: 80, r: 26 },
    { id: 'hs2', type: 'lemari', x: 540, y: 80, r: 26 },
    { id: 'hs3', type: 'lemari', x: 80, y: 550, r: 26 },
    { id: 'hs4', type: 'tong', x: 540, y: 430, r: 22 },
    { id: 'hs5', type: 'lemari', x: 80, y: 1010, r: 26 },
    { id: 'hs6', type: 'tong', x: 540, y: 1010, r: 22 },
    { id: 'hs7', type: 'tong', x: 800, y: 100, r: 22 },
    { id: 'hs8', type: 'tong', x: 800, y: 1000, r: 22 },
    { id: 'hs9', type: 'lemari', x: 1050, y: 80, r: 26 },
    { id: 'hs10', type: 'tong', x: 1510, y: 80, r: 22 },
    { id: 'hs11', type: 'lemari', x: 1510, y: 550, r: 26 },
    { id: 'hs12', type: 'semak', x: 1050, y: 660, r: 28 },
    { id: 'hs13', type: 'lemari', x: 1050, y: 1010, r: 26 },
    { id: 'hs14', type: 'lemari', x: 1510, y: 1010, r: 26 },
  ],
  seekerSpawn: { x: 800, y: 550 },
  hiderSpawns: [
    { x: 160, y: 260 },
    { x: 160, y: 650 },
    { x: 160, y: 950 },
    { x: 1420, y: 260 },
    { x: 1420, y: 650 },
    { x: 1420, y: 950 },
    { x: 800, y: 180 },
  ],
};

const TAMAN_MAP = {
  width: 1600,
  height: 1100,
  rooms: [
    { id: 'living', name: 'Taman Bunga', x: 24, y: 24, w: 520, h: 400, floorColor: '#203828' },
    { id: 'kitchen', name: 'Area Piknik', x: 1056, y: 24, w: 520, h: 400, floorColor: '#273a25' },
    { id: 'hall', name: 'Plaza Taman', x: 544, y: 24, w: 512, h: 1052, floorColor: '#233529' },
    { id: 'bedroom', name: 'Taman Bermain', x: 24, y: 676, w: 520, h: 400, floorColor: '#25372b' },
    { id: 'storage', name: 'Kebun Raya', x: 1056, y: 676, w: 520, h: 400, floorColor: '#223a26' },
  ],
  walls: [
    ...OUTER_WALLS,
    // Pagar tanaman L di 4 sudut taman (terbuka lebar)
    { x: 24, y: 410, w: 220, h: 22, kind: 'wall' },
    { x: 370, y: 410, w: 170, h: 22, kind: 'wall' },
    { x: 1060, y: 410, w: 170, h: 22, kind: 'wall' },
    { x: 1360, y: 410, w: 216, h: 22, kind: 'wall' },
    { x: 24, y: 668, w: 220, h: 22, kind: 'wall' },
    { x: 370, y: 668, w: 170, h: 22, kind: 'wall' },
    { x: 1060, y: 668, w: 170, h: 22, kind: 'wall' },
    { x: 1360, y: 668, w: 216, h: 22, kind: 'wall' },
    // Pagar tanaman vertikal kecil
    { x: 524, y: 120, w: 22, h: 180, kind: 'wall' },
    { x: 1054, y: 120, w: 22, h: 180, kind: 'wall' },
    { x: 524, y: 800, w: 22, h: 180, kind: 'wall' },
    { x: 1054, y: 800, w: 22, h: 180, kind: 'wall' },
    // Objek taman 3D
    { x: 745, y: 495, w: 110, h: 110, kind: 'furniture', label: 'Air Mancur' },
    { x: 740, y: 130, w: 120, h: 75, kind: 'furniture', label: 'Gazebo' },
    { x: 740, y: 890, w: 120, h: 80, kind: 'furniture', label: 'Kolam' },
    { x: 210, y: 170, w: 110, h: 65, kind: 'furniture', label: 'Gazebo' },
    { x: 1270, y: 180, w: 120, h: 55, kind: 'furniture', label: 'Meja Piknik' },
    { x: 210, y: 860, w: 120, h: 60, kind: 'furniture', label: 'Ayunan' },
    { x: 1270, y: 850, w: 120, h: 70, kind: 'furniture', label: 'Rumah Kaca' },
  ],
  doors: [],
  hidingSpots: [
    { id: 'hs1', type: 'semak', x: 85, y: 85, r: 28 },
    { id: 'hs2', type: 'semak', x: 455, y: 85, r: 28 },
    { id: 'hs3', type: 'semak', x: 85, y: 340, r: 28 },
    { id: 'hs4', type: 'tong', x: 1125, y: 85, r: 22 },
    { id: 'hs5', type: 'semak', x: 1505, y: 85, r: 28 },
    { id: 'hs6', type: 'semak', x: 1505, y: 340, r: 28 },
    { id: 'hs7', type: 'semak', x: 120, y: 550, r: 28 },
    { id: 'hs8', type: 'tong', x: 450, y: 550, r: 22 },
    { id: 'hs9', type: 'tong', x: 1150, y: 550, r: 22 },
    { id: 'hs10', type: 'semak', x: 1480, y: 550, r: 28 },
    { id: 'hs11', type: 'semak', x: 85, y: 1005, r: 28 },
    { id: 'hs12', type: 'semak', x: 455, y: 1005, r: 28 },
    { id: 'hs13', type: 'semak', x: 1125, y: 1005, r: 28 },
    { id: 'hs14', type: 'semak', x: 1505, y: 1005, r: 28 },
  ],
  seekerSpawn: { x: 800, y: 350 },
  hiderSpawns: [
    { x: 150, y: 260 },
    { x: 1430, y: 260 },
    { x: 150, y: 800 },
    { x: 1430, y: 800 },
    { x: 300, y: 550 },
    { x: 1300, y: 550 },
    { x: 800, y: 740 },
  ],
};

const KANTOR_MAP = {
  width: 1600,
  height: 1100,
  rooms: [
    { id: 'living', name: 'Resepsionis', x: 24, y: 24, w: 436, h: 516, floorColor: '#282d3d' },
    { id: 'bedroom', name: 'Ruang Kerja', x: 24, y: 540, w: 436, h: 536, floorColor: '#262b3b' },
    { id: 'library', name: 'Ruang Rapat', x: 460, y: 24, w: 680, h: 356, floorColor: '#2c3246' },
    { id: 'hall', name: 'Koridor Kantor', x: 460, y: 380, w: 680, h: 340, floorColor: '#222634' },
    { id: 'garden', name: 'Ruang Server', x: 460, y: 720, w: 680, h: 356, floorColor: '#1f2937' },
    { id: 'kitchen', name: 'Pantry', x: 1140, y: 24, w: 436, h: 516, floorColor: '#28373b' },
    { id: 'storage', name: 'Arsip', x: 1140, y: 540, w: 436, h: 536, floorColor: '#302b28' },
  ],
  walls: [
    ...OUTER_WALLS,
    // Sekat vertikal sayap kiri (x=450) & kanan (x=1130)
    { x: 450, y: 24, w: 20, h: 176, kind: 'wall' },
    { x: 450, y: 310, w: 20, h: 480, kind: 'wall' },
    { x: 450, y: 900, w: 20, h: 176, kind: 'wall' },
    { x: 1130, y: 24, w: 20, h: 176, kind: 'wall' },
    { x: 1130, y: 310, w: 20, h: 480, kind: 'wall' },
    { x: 1130, y: 900, w: 20, h: 176, kind: 'wall' },
    // Sekat horizontal sayap kiri & kanan (y=530)
    { x: 24, y: 530, w: 156, h: 20, kind: 'wall' },
    { x: 290, y: 530, w: 160, h: 20, kind: 'wall' },
    { x: 1150, y: 530, w: 150, h: 20, kind: 'wall' },
    { x: 1410, y: 530, w: 166, h: 20, kind: 'wall' },
    // Sekat ruang rapat (y=370) & ruang server (y=710)
    { x: 470, y: 370, w: 270, h: 20, kind: 'wall' },
    { x: 850, y: 370, w: 280, h: 20, kind: 'wall' },
    { x: 470, y: 710, w: 270, h: 20, kind: 'wall' },
    { x: 850, y: 710, w: 280, h: 20, kind: 'wall' },
    // Furnitur kantor
    { x: 170, y: 210, w: 130, h: 55, kind: 'furniture', label: 'Resepsionis' },
    { x: 170, y: 770, w: 130, h: 65, kind: 'furniture', label: 'Meja Kerja' },
    { x: 720, y: 150, w: 160, h: 75, kind: 'furniture', label: 'Meja Rapat' },
    { x: 740, y: 850, w: 120, h: 80, kind: 'furniture', label: 'Rak Server' },
    { x: 1290, y: 210, w: 130, h: 55, kind: 'furniture', label: 'Meja Pantry' },
    { x: 1290, y: 770, w: 130, h: 70, kind: 'furniture', label: 'Lemari Arsip' },
  ],
  doors: [
    { id: 'd1', x: 450, y: 200, w: 20, h: 110, orientation: 'v' },
    { id: 'd2', x: 450, y: 790, w: 20, h: 110, orientation: 'v' },
    { id: 'd3', x: 1130, y: 200, w: 20, h: 110, orientation: 'v' },
    { id: 'd4', x: 1130, y: 790, w: 20, h: 110, orientation: 'v' },
    { id: 'd5', x: 180, y: 530, w: 110, h: 20, orientation: 'h' },
    { id: 'd6', x: 1300, y: 530, w: 110, h: 20, orientation: 'h' },
    { id: 'd7', x: 740, y: 370, w: 110, h: 20, orientation: 'h' },
    { id: 'd8', x: 740, y: 710, w: 110, h: 20, orientation: 'h' },
  ],
  hidingSpots: [
    { id: 'hs1', type: 'lemari', x: 75, y: 80, r: 26 },
    { id: 'hs2', type: 'tong', x: 390, y: 80, r: 22 },
    { id: 'hs3', type: 'lemari', x: 75, y: 1010, r: 26 },
    { id: 'hs4', type: 'lemari', x: 390, y: 1010, r: 26 },
    { id: 'hs5', type: 'lemari', x: 525, y: 80, r: 26 },
    { id: 'hs6', type: 'tong', x: 1070, y: 80, r: 22 },
    { id: 'hs7', type: 'tong', x: 530, y: 550, r: 22 },
    { id: 'hs8', type: 'tong', x: 1070, y: 550, r: 22 },
    { id: 'hs9', type: 'lemari', x: 525, y: 1010, r: 26 },
    { id: 'hs10', type: 'lemari', x: 1070, y: 1010, r: 26 },
    { id: 'hs11', type: 'tong', x: 1200, y: 80, r: 22 },
    { id: 'hs12', type: 'lemari', x: 1515, y: 80, r: 26 },
    { id: 'hs13', type: 'lemari', x: 1200, y: 1010, r: 26 },
    { id: 'hs14', type: 'lemari', x: 1515, y: 1010, r: 26 },
  ],
  seekerSpawn: { x: 800, y: 550 },
  hiderSpawns: [
    { x: 230, y: 120 },
    { x: 230, y: 950 },
    { x: 600, y: 200 },
    { x: 600, y: 900 },
    { x: 1360, y: 120 },
    { x: 1360, y: 950 },
    { x: 1000, y: 550 },
  ],
};

const MAPS = {
  rumah: MAP,
  sekolah: SEKOLAH_MAP,
  taman: TAMAN_MAP,
  kantor: KANTOR_MAP,
};

function getMap(room) {
  return (room && MAPS[room.mapId]) || MAPS.rumah;
}

// ==============================
// UTILITAS & FISIKA
// ==============================
const rooms = new Map();

function generateRoomCode() {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // Hindari I dan O agar tidak tertukar
  let code = '';
  for (let attempt = 0; attempt < 50; attempt++) {
    code = '';
    for (let i = 0; i < 4; i++) {
      code += letters[Math.floor(Math.random() * letters.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return Math.random().toString(36).substring(2, 6).toUpperCase();
}

function sanitizeName(name) {
  if (typeof name !== 'string') return 'Pemain';
  const cleaned = name.trim().replace(/\s+/g, ' ').slice(0, 16);
  return cleaned || 'Pemain';
}

function getRoomIdAt(x, y, map = MAP) {
  for (const room of map.rooms) {
    if (x >= room.x && x <= room.x + room.w && y >= room.y && y <= room.y + room.h) {
      return room.id;
    }
  }
  return null;
}

function computeSeekerProximity(room) {
  if (room.phase !== 'seeking') return 0;
  const seeker = room.players.get(room.seekerId);
  if (!seeker) return 0;
  const map = getMap(room);

  const seekerRoom = getRoomIdAt(seeker.x, seeker.y, map);
  const enclosedRoom = seekerRoom && seekerRoom !== 'hall';
  let bestLevel = 0;

  for (const p of room.players.values()) {
    if (p.role !== 'hider' || p.caught) continue;
    const d = Math.hypot(seeker.x - p.x, seeker.y - p.y);
    const sameEnclosedRoom = enclosedRoom && getRoomIdAt(p.x, p.y, map) === seekerRoom;

    if (d <= 140) {
      return 3;
    } else if (d <= 250 || (sameEnclosedRoom && d <= 390)) {
      if (bestLevel < 2) bestLevel = 2;
    } else if (d <= 360 || sameEnclosedRoom) {
      if (bestLevel < 1) bestLevel = 1;
    }
  }

  // Umpan suara (decoy) aktif juga memicu detak jantung Pencari
  const now = Date.now();
  if (room.decoys && room.decoys.length > 0) {
    for (const dec of room.decoys) {
      if (dec.expiresAt <= now) continue;
      const d = Math.hypot(seeker.x - dec.x, seeker.y - dec.y);
      const sameEnclosedRoom = enclosedRoom && getRoomIdAt(dec.x, dec.y) === seekerRoom;
      if (d <= 140) return 3;
      if (d <= 250 || (sameEnclosedRoom && d <= 390)) {
        if (bestLevel < 2) bestLevel = 2;
      } else if (d <= 360 || sameEnclosedRoom) {
        if (bestLevel < 1) bestLevel = 1;
      }
    }
  }

  return bestLevel;
}

function distSq(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

function resolveCircleWallCollisions(player, room) {
  const map = getMap(room);
  const colliders = [...map.walls];
  if (room && room.doorStates) {
    for (const door of map.doors) {
      if (!room.doorStates[door.id]) {
        colliders.push(door);
      }
    }
  }

  for (const wall of colliders) {
    const closestX = Math.max(wall.x, Math.min(player.x, wall.x + wall.w));
    const closestY = Math.max(wall.y, Math.min(player.y, wall.y + wall.h));
    const dx = player.x - closestX;
    const dy = player.y - closestY;
    const d2 = dx * dx + dy * dy;

    if (d2 < PLAYER_RADIUS * PLAYER_RADIUS) {
      const d = Math.sqrt(d2);
      if (d > 0.0001) {
        const overlap = PLAYER_RADIUS - d;
        player.x += (dx / d) * overlap;
        player.y += (dy / d) * overlap;
      } else {
        // Fallback jika pusat lingkaran berada tepat di dalam AABB
        const leftPen = player.x - wall.x;
        const rightPen = wall.x + wall.w - player.x;
        const topPen = player.y - wall.y;
        const bottomPen = wall.y + wall.h - player.y;
        const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
        if (minPen === leftPen) player.x = wall.x - PLAYER_RADIUS;
        else if (minPen === rightPen) player.x = wall.x + wall.w + PLAYER_RADIUS;
        else if (minPen === topPen) player.y = wall.y - PLAYER_RADIUS;
        else player.y = wall.y + wall.h + PLAYER_RADIUS;
      }
    }
  }
}

function pickNextColor(room) {
  const used = new Set(Array.from(room.players.values()).map((p) => p.color));
  for (const c of PLAYER_COLORS) {
    if (!used.has(c)) return c;
  }
  return PLAYER_COLORS[room.players.size % PLAYER_COLORS.length];
}

function chooseNextSeekerId(room) {
  const players = Array.from(room.players.values());
  if (players.length === 0) return null;

  // Cari jumlah giliran pencari minimum agar adil & bergantian
  const minCount = Math.min(...players.map((p) => p.seekerCount));
  let candidates = players.filter((p) => p.seekerCount === minCount);

  // Hindari pencari yang sama berturut-turut bila ada pemain lain
  if (candidates.length > 1 && room.lastSeekerId) {
    const filtered = candidates.filter((p) => p.id !== room.lastSeekerId);
    if (filtered.length > 0) candidates = filtered;
  } else if (candidates.length === 1 && candidates[0].id === room.lastSeekerId && players.length > 1) {
    const others = players.filter((p) => p.id !== room.lastSeekerId);
    if (others.length > 0) candidates = others;
  }

  const chosen = candidates[Math.floor(Math.random() * candidates.length)];
  chosen.seekerCount += 1;
  room.lastSeekerId = chosen.id;
  return chosen.id;
}

// ==============================
// NAVIGASI & AI KOMPUTER (BOT)
// ==============================
const NAV_NODES = [
  // Living Room (sofa at x:190..310, y:150..198)
  { id: 'liv_n', x: 250, y: 90, neighbors: ['liv_w', 'liv_e'] },
  { id: 'liv_w', x: 115, y: 175, neighbors: ['liv_n', 'liv_s'] },
  { id: 'liv_e', x: 395, y: 175, neighbors: ['liv_n', 'liv_s', 'd_liv_lib'] },
  { id: 'liv_s', x: 250, y: 280, neighbors: ['liv_w', 'liv_e', 'd_liv_hall'] },

  // Library (bookshelf at x:750..850, y:140..250)
  { id: 'lib_n', x: 800, y: 85, neighbors: ['lib_w', 'lib_e'] },
  { id: 'lib_w', x: 640, y: 200, neighbors: ['lib_n', 'lib_s', 'd_liv_lib'] },
  { id: 'lib_e', x: 960, y: 200, neighbors: ['lib_n', 'lib_s', 'd_lib_kit'] },
  { id: 'lib_s', x: 800, y: 315, neighbors: ['lib_w', 'lib_e', 'd_lib_hall'] },

  // Kitchen (counter at x:1270..1390, y:150..198)
  { id: 'kit_n', x: 1330, y: 90, neighbors: ['kit_w', 'kit_e'] },
  { id: 'kit_w', x: 1190, y: 175, neighbors: ['kit_n', 'kit_s', 'd_lib_kit'] },
  { id: 'kit_e', x: 1470, y: 175, neighbors: ['kit_n', 'kit_s'] },
  { id: 'kit_s', x: 1330, y: 280, neighbors: ['kit_w', 'kit_e', 'd_kit_hall'] },

  // Pintu Atas & Tengah
  { id: 'd_liv_lib', x: 520, y: 200, neighbors: ['liv_e', 'lib_w'] },
  { id: 'd_lib_kit', x: 1080, y: 200, neighbors: ['lib_e', 'kit_w'] },
  { id: 'd_liv_hall', x: 275, y: 390, neighbors: ['liv_s', 'hall_w'] },
  { id: 'd_lib_hall', x: 800, y: 390, neighbors: ['lib_s', 'hall_c'] },
  { id: 'd_kit_hall', x: 1325, y: 390, neighbors: ['kit_s', 'hall_e'] },

  // Koridor Tengah (pillars at x:420..550 & x:1050..1180, y:495..605)
  { id: 'hall_w', x: 275, y: 550, neighbors: ['d_liv_hall', 'd_bed_hall', 'hall_cn', 'hall_cs'] },
  { id: 'hall_cn', x: 485, y: 445, neighbors: ['hall_w', 'hall_c'] },
  { id: 'hall_cs', x: 485, y: 655, neighbors: ['hall_w', 'hall_c'] },
  { id: 'hall_c', x: 800, y: 550, neighbors: ['d_lib_hall', 'd_gar_hall', 'hall_cn', 'hall_cs', 'hall_en', 'hall_es'] },
  { id: 'hall_en', x: 1115, y: 445, neighbors: ['hall_c', 'hall_e'] },
  { id: 'hall_es', x: 1115, y: 655, neighbors: ['hall_c', 'hall_e'] },
  { id: 'hall_e', x: 1325, y: 550, neighbors: ['d_kit_hall', 'd_sto_hall', 'hall_en', 'hall_es'] },

  // Pintu Bawah
  { id: 'd_bed_hall', x: 275, y: 710, neighbors: ['hall_w', 'bed_n'] },
  { id: 'd_gar_hall', x: 800, y: 710, neighbors: ['hall_c', 'gar_n'] },
  { id: 'd_sto_hall', x: 1325, y: 710, neighbors: ['hall_e', 'sto_n'] },
  { id: 'd_bed_gar', x: 520, y: 900, neighbors: ['bed_e', 'gar_w'] },
  { id: 'd_gar_sto', x: 1080, y: 900, neighbors: ['gar_e', 'sto_w'] },

  // Bedroom (bed at x:185..315, y:865..935)
  { id: 'bed_n', x: 250, y: 795, neighbors: ['d_bed_hall', 'bed_w', 'bed_e'] },
  { id: 'bed_w', x: 115, y: 900, neighbors: ['bed_n', 'bed_s'] },
  { id: 'bed_e', x: 395, y: 900, neighbors: ['bed_n', 'bed_s', 'd_bed_gar'] },
  { id: 'bed_s', x: 250, y: 1005, neighbors: ['bed_w', 'bed_e'] },

  // Garden (fountain at x:750..850, y:850..940)
  { id: 'gar_n', x: 800, y: 785, neighbors: ['d_gar_hall', 'gar_w', 'gar_e'] },
  { id: 'gar_w', x: 640, y: 900, neighbors: ['gar_n', 'gar_s', 'd_bed_gar'] },
  { id: 'gar_e', x: 960, y: 900, neighbors: ['gar_n', 'gar_s', 'd_gar_sto'] },
  { id: 'gar_s', x: 800, y: 1005, neighbors: ['gar_w', 'gar_e'] },

  // Storage (crate at x:1280..1390, y:860..935)
  { id: 'sto_n', x: 1335, y: 795, neighbors: ['d_sto_hall', 'sto_w', 'sto_e'] },
  { id: 'sto_w', x: 1195, y: 900, neighbors: ['sto_n', 'sto_s', 'd_gar_sto'] },
  { id: 'sto_e', x: 1475, y: 900, neighbors: ['sto_n', 'sto_s'] },
  { id: 'sto_s', x: 1335, y: 1005, neighbors: ['sto_w', 'sto_e'] },
];

const NAV_MAP = new Map(NAV_NODES.map((n) => [n.id, n]));

function segmentIntersectsRect(x1, y1, x2, y2, rx, ry, rw, rh) {
  let t0 = 0;
  let t1 = 1;
  const dx = x2 - x1;
  const dy = y2 - y1;

  const checks = [
    [-dx, x1 - rx],
    [dx, rx + rw - x1],
    [-dy, y1 - ry],
    [dy, ry + rh - y1],
  ];

  for (const [p, q] of checks) {
    if (Math.abs(p) < 1e-8) {
      if (q < 0) return false;
    } else {
      const r = q / p;
      if (p < 0) {
        if (r > t1) return false;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return false;
        if (r < t1) t1 = r;
      }
    }
  }
  return t0 <= t1;
}

function hasLineOfSight(ax, ay, bx, by, pad = 12, map = MAP) {
  for (const wall of map.walls) {
    if (
      segmentIntersectsRect(
        ax,
        ay,
        bx,
        by,
        wall.x - pad,
        wall.y - pad,
        wall.w + pad * 2,
        wall.h + pad * 2
      )
    ) {
      return false;
    }
  }
  return true;
}

function hasVisionLineOfSight(ax, ay, bx, by, room) {
  const map = getMap(room);
  for (const wall of map.walls) {
    if (wall.kind !== 'wall' && wall.kind !== 'pillar') continue;
    if (segmentIntersectsRect(ax, ay, bx, by, wall.x, wall.y, wall.w, wall.h)) {
      return false;
    }
  }
  if (room && room.doorStates) {
    for (const door of map.doors) {
      if (!room.doorStates[door.id]) {
        if (segmentIntersectsRect(ax, ay, bx, by, door.x, door.y, door.w, door.h)) {
          return false;
        }
      }
    }
  }
  return true;
}

function findBestNodeNear(x, y) {
  let bestVisible = null;
  let bestVisDist2 = Infinity;
  let bestAny = NAV_NODES[0];
  let bestAnyDist2 = Infinity;

  for (const node of NAV_NODES) {
    const d2 = distSq(x, y, node.x, node.y);
    if (d2 < bestAnyDist2) {
      bestAnyDist2 = d2;
      bestAny = node;
    }
    if (d2 < bestVisDist2 && hasLineOfSight(x, y, node.x, node.y, 8)) {
      bestVisDist2 = d2;
      bestVisible = node;
    }
  }
  return bestVisible || bestAny;
}

function getNextSteerPoint(ax, ay, tx, ty) {
  if (hasLineOfSight(ax, ay, tx, ty, 12)) {
    return { x: tx, y: ty };
  }

  const startNode = findBestNodeNear(ax, ay);
  const goalNode = findBestNodeNear(tx, ty);
  if (startNode.id === goalNode.id) {
    return { x: goalNode.x, y: goalNode.y };
  }

  // BFS singkat pada graf 40 node
  const queue = [startNode.id];
  const parent = new Map([[startNode.id, null]]);
  let found = false;

  while (queue.length > 0) {
    const currId = queue.shift();
    if (currId === goalNode.id) {
      found = true;
      break;
    }
    const curr = NAV_MAP.get(currId);
    for (const nextId of curr.neighbors) {
      if (!parent.has(nextId)) {
        parent.set(nextId, currId);
        queue.push(nextId);
      }
    }
  }

  if (!found) return { x: startNode.x, y: startNode.y };

  // Telusuri kembali ke node pertama setelah startNode
  let step = goalNode.id;
  while (parent.get(step) && parent.get(step) !== startNode.id) {
    step = parent.get(step);
  }

  const startDist2 = distSq(ax, ay, startNode.x, startNode.y);
  const nextNode = NAV_MAP.get(step);
  if (startDist2 < 24 * 24 || (nextNode && hasLineOfSight(ax, ay, nextNode.x, nextNode.y, 10))) {
    return { x: nextNode.x, y: nextNode.y };
  }
  return { x: startNode.x, y: startNode.y };
}

function pickRandomUnoccupiedSpot(room, excludePlayerId) {
  const map = getMap(room);
  const available = map.hidingSpots.filter(
    (spot) =>
      !Array.from(room.players.values()).some(
        (p) => p.id !== excludePlayerId && !p.caught && p.hidingSpotId === spot.id
      )
  );
  if (available.length === 0) return null;
  return available[Math.floor(Math.random() * available.length)];
}

function stepBotAI(room, bot, dt) {
  const now = Date.now();
  const ai = bot.ai;

  // Pencari diam selama fase sembunyi
  if (bot.role === 'seeker' && room.phase === 'hiding') {
    bot.inputX = 0;
    bot.inputY = 0;
    return;
  }

  if (bot.role === 'hider') {
    if (bot.caught || bot.spotted) {
      bot.inputX = 0;
      bot.inputY = 0;
      return;
    }

    const seeker = room.players.get(room.seekerId);
    const seekerDist2 = seeker ? distSq(bot.x, bot.y, seeker.x, seeker.y) : Infinity;

    if (bot.hidingSpotId) {
      bot.inputX = 0;
      bot.inputY = 0;
      // Jika pencari mendekat sangat dekat di fase mencari, kadang bot kabur keluar
      if (
        room.phase === 'seeking' &&
        seekerDist2 < 105 * 105 &&
        now - bot.lastHideToggleAt >= HIDE_COOLDOWN_MS &&
        now >= ai.nextDecisionAt
      ) {
        ai.nextDecisionAt = now + 750;
        if (Math.random() < 0.45) {
          handleAction(room, bot);
          const farNode = NAV_NODES[Math.floor(Math.random() * NAV_NODES.length)];
          ai.targetX = farNode.x;
          ai.targetY = farNode.y;
          ai.targetSpotId = null;
        }
      }
      return;
    }

    // Jika pencari dekat (< 240px) saat mencari, kabur ke titik terjauh dari pencari
    if (room.phase === 'seeking' && seeker && seekerDist2 < 240 * 240) {
      if (now >= ai.nextDecisionAt || ai.targetSpotId) {
        ai.targetSpotId = null;
        ai.nextDecisionAt = now + 600;
        let bestNode = NAV_NODES[0];
        let bestScore = -Infinity;
        for (let i = 0; i < 8; i++) {
          const cand = NAV_NODES[Math.floor(Math.random() * NAV_NODES.length)];
          const dSeeker = distSq(cand.x, cand.y, seeker.x, seeker.y);
          if (dSeeker > bestScore) {
            bestScore = dSeeker;
            bestNode = cand;
          }
        }
        ai.targetX = bestNode.x;
        ai.targetY = bestNode.y;
      }
    } else if (now - bot.lastHideToggleAt >= HIDE_COOLDOWN_MS) {
      // Cari tempat sembunyi kosong
      const targetSpot = ai.targetSpotId
        ? MAP.hidingSpots.find((s) => s.id === ai.targetSpotId)
        : null;

      const occupiedByOther =
        targetSpot &&
        Array.from(room.players.values()).some(
          (p) => p.id !== bot.id && !p.caught && p.hidingSpotId === targetSpot.id
        );

      if (!targetSpot || occupiedByOther) {
        const chosen = pickRandomUnoccupiedSpot(room, bot.id);
        if (chosen) {
          ai.targetSpotId = chosen.id;
          ai.targetX = chosen.x;
          ai.targetY = chosen.y;
        } else {
          const node = NAV_NODES[Math.floor(Math.random() * NAV_NODES.length)];
          ai.targetSpotId = null;
          ai.targetX = node.x;
          ai.targetY = node.y;
        }
      } else if (distSq(bot.x, bot.y, targetSpot.x, targetSpot.y) <= (HIDE_INTERACT_RADIUS - 10) ** 2) {
        handleAction(room, bot);
        return;
      }
    } else if (now >= ai.nextDecisionAt) {
      ai.nextDecisionAt = now + 1200;
      const node = NAV_NODES[Math.floor(Math.random() * NAV_NODES.length)];
      ai.targetX = node.x;
      ai.targetY = node.y;
    }
  } else if (bot.role === 'seeker') {
    const diff = getDifficultyConfig(room);
    const vision2 = diff.visionRadius * diff.visionRadius;
    let visibleTarget = null;
    let nearestDist2 = vision2;

    for (const p of room.players.values()) {
      if (p.role !== 'hider' || p.caught || p.hidingSpotId) continue;
      const d2 = distSq(bot.x, bot.y, p.x, p.y);
      if (d2 <= nearestDist2 && hasVisionLineOfSight(bot.x, bot.y, p.x, p.y, room)) {
        nearestDist2 = d2;
        visibleTarget = p;
      }
    }

    if (visibleTarget) {
      ai.targetX = visibleTarget.x;
      ai.targetY = visibleTarget.y;
      ai.targetSpotId = null;
      if (nearestDist2 <= (CATCH_RADIUS - 6) ** 2) {
        handleAction(room, bot);
      }
    } else {
      // Patroli mengecek tempat sembunyi secara adil (tanpa tahu isi di dalamnya)
      if (!ai.spotQueue || ai.spotQueue.length === 0) {
        ai.spotQueue = [...MAP.hidingSpots].sort(() => Math.random() - 0.5).map((s) => s.id);
      }

      if (!ai.targetSpotId) {
        ai.targetSpotId = ai.spotQueue.shift();
      }

      const spot = MAP.hidingSpots.find((s) => s.id === ai.targetSpotId);
      if (spot) {
        ai.targetX = spot.x;
        ai.targetY = spot.y;
        if (distSq(bot.x, bot.y, spot.x, spot.y) <= (CATCH_RADIUS - 10) ** 2) {
          handleAction(room, bot);
          ai.targetSpotId = null;
        }
      }
    }
  }

  // Gerakkan bot menuju target melalui waypoint graph
  if (ai.targetX == null || ai.targetY == null) {
    bot.inputX = 0;
    bot.inputY = 0;
    return;
  }

  const steer = getNextSteerPoint(bot.x, bot.y, ai.targetX, ai.targetY);
  let dx = steer.x - bot.x;
  let dy = steer.y - bot.y;
  const dist = Math.hypot(dx, dy);

  if (dist < 6) {
    bot.inputX = 0;
    bot.inputY = 0;
    return;
  }

  // Deteksi macet sementara dan geser tegak lurus agar mulus melewati sudut furnitur
  ai.stuckTimer += dt;
  if (ai.stuckTimer >= 0.45) {
    const moved = Math.hypot(bot.x - ai.lastPosX, bot.y - ai.lastPosY);
    ai.lastPosX = bot.x;
    ai.lastPosY = bot.y;
    ai.stuckTimer = 0;
    if (moved < 8) {
      ai.unstuckUntil = now + 350;
      ai.unstuckSign = Math.random() < 0.5 ? 1 : -1;
    }
  }

  dx /= dist;
  dy /= dist;

  if (now < ai.unstuckUntil) {
    const px = -dy * ai.unstuckSign;
    const py = dx * ai.unstuckSign;
    bot.inputX = Math.max(-1, Math.min(1, dx * 0.4 + px * 0.9));
    bot.inputY = Math.max(-1, Math.min(1, dy * 0.4 + py * 0.9));
  } else {
    bot.inputX = dx;
    bot.inputY = dy;
  }
}

// ==============================
// MANAJEMEN ROOM & STATE GAME
// ==============================
let botSeq = 1;

function createBotPlayer(room, botNumber) {
  const id = `bot_${Date.now()}_${botSeq++}`;
  return {
    id,
    name: `Komputer ${botNumber}`,
    color: pickNextColor(room),
    isBot: true,
    score: 0,
    roundPoints: 0,
    seekerCount: 0,
    role: 'hider',
    x: MAP.seekerSpawn.x,
    y: MAP.seekerSpawn.y,
    inputX: 0,
    inputY: 0,
    caught: false,
    spotted: false,
    hidingSpotId: null,
    lastHideToggleAt: 0,
    lastActionAt: 0,
    ai: {
      targetX: null,
      targetY: null,
      targetSpotId: null,
      spotQueue: [],
      nextDecisionAt: 0,
      stuckTimer: 0,
      lastPosX: 0,
      lastPosY: 0,
      unstuckUntil: 0,
      unstuckSign: 1,
    },
  };
}

function syncBotsInRoom(room) {
  const humans = Array.from(room.players.values()).filter((p) => !p.isBot);
  const bots = Array.from(room.players.values()).filter((p) => p.isBot);

  if (!room.useBots) {
    for (const b of bots) {
      room.players.delete(b.id);
    }
    return;
  }

  room.targetPlayers = Math.max(MIN_PLAYERS, Math.min(MAX_PLAYERS, Math.max(humans.length, room.targetPlayers)));
  const desiredBots = Math.max(0, room.targetPlayers - humans.length);

  if (bots.length > desiredBots) {
    const excess = bots.length - desiredBots;
    for (let i = 0; i < excess; i++) {
      room.players.delete(bots[bots.length - 1 - i].id);
    }
  } else if (bots.length < desiredBots) {
    const existingNums = new Set(
      bots.map((b) => {
        const m = b.name.match(/^Komputer (\d+)$/);
        return m ? Number(m[1]) : 0;
      })
    );
    let num = 1;
    for (let i = bots.length; i < desiredBots; i++) {
      while (existingNums.has(num)) num++;
      existingNums.add(num);
      const bot = createBotPlayer(room, num);
      room.players.set(bot.id, bot);
      num++;
    }
  }
}

function getLobbyPayload(room) {
  return {
    code: room.code,
    hostId: room.hostId,
    phase: room.phase,
    round: room.round,
    targetPlayers: room.targetPlayers,
    useBots: room.useBots,
    seekDuration: room.seekDuration,
    difficulty: room.difficulty,
    mapId: room.mapId,
    players: Array.from(room.players.values()).map((p) => ({
      id: p.id,
      name: p.name,
      color: p.color,
      score: p.score,
      isHost: p.id === room.hostId,
      isBot: Boolean(p.isBot),
    })),
  };
}

function broadcastLobby(room) {
  io.to(room.code).emit('room:update', getLobbyPayload(room));
}

function startRound(room) {
  syncBotsInRoom(room);

  if (room.players.size < MIN_PLAYERS) {
    room.phase = 'lobby';
    broadcastLobby(room);
    return;
  }

  const diff = getDifficultyConfig(room);

  const map = getMap(room);
  room.round += 1;
  room.phase = 'hiding';
  room.phaseEndsAt = Date.now() + diff.hideDuration * 1000;
  room.lastWinner = null;
  room.endReason = '';
  room.decoys = [];
  room.doorStates = {};
  for (const door of map.doors) {
    room.doorStates[door.id] = true; // Semua pintu terbuka di awal ronde
  }

  const seekerId = chooseNextSeekerId(room);
  room.seekerId = seekerId;

  // Acak urutan spawn penyembunyi
  const shuffledSpawns = [...map.hiderSpawns].sort(() => Math.random() - 0.5);
  let spawnIdx = 0;

  for (const player of room.players.values()) {
    player.inputX = 0;
    player.inputY = 0;
    player.caught = false;
    player.spotted = false;
    player.hidingSpotId = null;
    player.lastHideToggleAt = 0;
    player.lastActionAt = 0;
    player.decoysLeft = 2;
    player.roundPoints = 0;

    if (player.isBot) {
      player.ai = {
        targetX: null,
        targetY: null,
        targetSpotId: null,
        spotQueue: [],
        nextDecisionAt: 0,
        stuckTimer: 0,
        lastPosX: 0,
        lastPosY: 0,
        unstuckUntil: 0,
        unstuckSign: 1,
      };
    }

    if (player.id === seekerId) {
      player.role = 'seeker';
      player.x = map.seekerSpawn.x;
      player.y = map.seekerSpawn.y;
    } else {
      player.role = 'hider';
      const sp = shuffledSpawns[spawnIdx % shuffledSpawns.length];
      spawnIdx += 1;
      player.x = sp.x;
      player.y = sp.y;
    }

    if (player.isBot) {
      player.ai.lastPosX = player.x;
      player.ai.lastPosY = player.y;
    }
  }

  io.to(room.code).emit('game:started', {
    round: room.round,
    phase: room.phase,
    seekerId: room.seekerId,
    difficulty: room.difficulty,
    mapId: room.mapId,
    map: getMap(room),
    hideDuration: diff.hideDuration,
    seekDuration: room.seekDuration,
    visionRadius: diff.visionRadius,
    hideCooldownMs: diff.hideCooldownMs,
    doorStates: room.doorStates,
  });

  broadcastLobby(room);
  sendSnapshots(room);
}

function finishRound(room, winner, reason) {
  if (room.phase === 'results' || room.phase === 'lobby') return;

  room.phase = 'results';
  room.lastWinner = winner;
  room.endReason = reason;

  const hiders = Array.from(room.players.values()).filter((p) => p.role === 'hider');
  const seeker = room.players.get(room.seekerId);

  if (winner === 'seeker') {
    if (seeker) {
      seeker.score += 150;
      seeker.roundPoints += 150;
    }
  } else if (winner === 'hiders') {
    for (const hider of hiders) {
      if (!hider.caught) {
        hider.score += 200;
        hider.roundPoints += 200;
      } else {
        hider.score += 50;
        hider.roundPoints += 50;
      }
    }
  }

  const scoreboard = Array.from(room.players.values())
    .map((p) => ({
      id: p.id,
      name: p.name,
      color: p.color,
      role: p.role,
      caught: p.caught,
      score: p.score,
      roundPoints: p.roundPoints,
      isHost: p.id === room.hostId,
      isBot: Boolean(p.isBot),
    }))
    .sort((a, b) => b.score - a.score);

  io.to(room.code).emit('game:ended', {
    round: room.round,
    winner,
    reason,
    hostId: room.hostId,
    scoreboard,
  });

  broadcastLobby(room);
}

function handleAction(room, player) {
  const now = Date.now();

  if (player.role === 'hider') {
    if (player.caught || player.spotted) return;
    if (room.phase !== 'hiding' && room.phase !== 'seeking') return;

    const diff = getDifficultyConfig(room);
    if (now - player.lastHideToggleAt < diff.hideCooldownMs) {
      return;
    }

    if (player.hidingSpotId) {
      // Keluar dari tempat sembunyi
      player.hidingSpotId = null;
      player.lastHideToggleAt = now;
      io.to(player.id).emit('game:sfx', { type: 'hide_exit' });
      return;
    }

    // Cari tempat sembunyi terdekat yang masih kosong
    const map = getMap(room);
    let nearestSpot = null;
    let nearestDist2 = HIDE_INTERACT_RADIUS * HIDE_INTERACT_RADIUS;

    for (const spot of map.hidingSpots) {
      const occupied = Array.from(room.players.values()).some(
        (other) => other.id !== player.id && !other.caught && other.hidingSpotId === spot.id
      );
      if (occupied) continue;

      const d2 = distSq(player.x, player.y, spot.x, spot.y);
      if (d2 <= nearestDist2) {
        nearestDist2 = d2;
        nearestSpot = spot;
      }
    }

    if (nearestSpot) {
      player.hidingSpotId = nearestSpot.id;
      player.x = nearestSpot.x;
      player.y = nearestSpot.y;
      player.inputX = 0;
      player.inputY = 0;
      player.lastHideToggleAt = now;
      io.to(player.id).emit('game:sfx', { type: 'hide_enter' });
    }
    return;
  }

  if (player.role === 'seeker') {
    if (room.phase !== 'seeking') return;
    if (now - player.lastActionAt < SEEKER_ACTION_COOLDOWN_MS) return;

    player.lastActionAt = now;

    // Kirim efek swing/cari ke pencari (dan penonton/penyembunyi yang terlihat)
    io.to(room.code).emit('game:seekerAction', {
      seekerId: player.id,
      x: player.x,
      y: player.y,
    });

    const caughtNow = [];
    const catchDist2 = CATCH_RADIUS * CATCH_RADIUS;

    for (const target of room.players.values()) {
      if (target.role !== 'hider' || target.caught) continue;
      if (distSq(player.x, player.y, target.x, target.y) <= catchDist2) {
        target.caught = true;
        target.spotted = false;
        target.hidingSpotId = null;
        caughtNow.push(target);
        player.score += 100;
        player.roundPoints += 100;
      }
    }

    if (caughtNow.length > 0) {
      for (const c of caughtNow) {
        io.to(room.code).emit('game:caught', {
          caughtId: c.id,
          caughtName: c.name,
          seekerName: player.name,
        });
      }

      const remainingHiders = Array.from(room.players.values()).filter(
        (p) => p.role === 'hider' && !p.caught
      );

      if (remainingHiders.length === 0) {
        finishRound(room, 'seeker', 'Semua penyembunyi berhasil ditangkap!');
      }
    }
  }
}

function stepRoomSimulation(room, dt) {
  const now = Date.now();

  if (room.phase === 'hiding') {
    if (now >= room.phaseEndsAt) {
      room.phase = 'seeking';
      room.phaseEndsAt = now + room.seekDuration * 1000;
      io.to(room.code).emit('game:phaseChange', {
        phase: 'seeking',
        timeLeft: room.seekDuration,
      });
    }
  } else if (room.phase === 'seeking') {
    if (now >= room.phaseEndsAt) {
      const remainingHiders = Array.from(room.players.values()).filter(
        (p) => p.role === 'hider' && !p.caught
      );
      if (remainingHiders.length > 0) {
        finishRound(room, 'hiders', 'Waktu habis! Masih ada penyembunyi yang bertahan.');
      } else {
        finishRound(room, 'seeker', 'Semua penyembunyi berhasil ditangkap!');
      }
      return;
    }
  } else {
    return;
  }

  // Deteksi penyembunyi yang terlihat langsung oleh Pencari -> terkunci tidak bisa lari
  const diff = getDifficultyConfig(room);
  if (room.phase === 'seeking') {
    const seeker = room.players.get(room.seekerId);
    if (seeker) {
      const visionLimit2 =
        (diff.visionRadius + PLAYER_RADIUS * 0.75) *
        (diff.visionRadius + PLAYER_RADIUS * 0.75);

      for (const p of room.players.values()) {
        if (p.role !== 'hider' || p.caught || p.spotted || p.hidingSpotId) continue;
        if (
          distSq(seeker.x, seeker.y, p.x, p.y) <= visionLimit2 &&
          hasVisionLineOfSight(seeker.x, seeker.y, p.x, p.y, room)
        ) {
          p.spotted = true;
          p.inputX = 0;
          p.inputY = 0;
          io.to(room.code).emit('game:spotted', {
            spottedId: p.id,
            spottedName: p.name,
          });
        }
      }
    }
  }

  for (const player of room.players.values()) {
    if (player.isBot) {
      stepBotAI(room, player, dt);
    }

    // Pencari diam saat fase sembunyi
    if (player.role === 'seeker' && room.phase === 'hiding') continue;
    // Penyembunyi yang sembunyi, ketahuan/terkunci, atau sudah tertangkap tidak bergerak
    if (player.role === 'hider' && (player.hidingSpotId || player.caught || player.spotted)) continue;

    let ix = player.inputX;
    let iy = player.inputY;
    const len = Math.hypot(ix, iy);
    if (len > 0.001) {
      const scale = len > 1 ? 1 / len : 1;
      ix *= scale;
      iy *= scale;

      const speed = player.role === 'seeker' ? diff.seekerSpeed : diff.hiderSpeed;
      player.x += ix * speed * dt;
      player.y += iy * speed * dt;

      resolveCircleWallCollisions(player, room);

      // Bot otomatis membuka pintu tertutup jika mendekat
      const map = getMap(room);
      if (player.isBot && room.doorStates) {
        for (const door of map.doors) {
          if (!room.doorStates[door.id]) {
            const dcx = door.x + door.w / 2;
            const dcy = door.y + door.h / 2;
            if (distSq(player.x, player.y, dcx, dcy) <= 72 * 72) {
              room.doorStates[door.id] = true;
              io.to(room.code).emit('game:doors', room.doorStates);
              break;
            }
          }
        }
      }
    }
  }
}

function sendSnapshots(room) {
  if (room.phase !== 'hiding' && room.phase !== 'seeking') return;

  const now = Date.now();
  const timeLeft = Math.max(0, Math.ceil((room.phaseEndsAt - now) / 1000));
  const seeker = room.players.get(room.seekerId);
  const allPlayers = Array.from(room.players.values());

  const remainingHiders = allPlayers.filter((p) => p.role === 'hider' && !p.caught).length;
  const totalHiders = allPlayers.filter((p) => p.role === 'hider').length;

  // Batas jarak pandang pencari (+ radius pemain agar tidak putus di tepi cahaya)
  const diff = getDifficultyConfig(room);
  const visionLimit2 =
    (diff.visionRadius + PLAYER_RADIUS * 0.75) *
    (diff.visionRadius + PLAYER_RADIUS * 0.75);

  for (const recipient of allPlayers) {
    if (recipient.isBot) continue;

    const isSeekerRecipient = recipient.id === room.seekerId;
    const visiblePlayers = [];

    for (const p of allPlayers) {
      if (isSeekerRecipient) {
        // ANTI-CURANG: jangan pernah kirim posisi penyembunyi yang sedang bersembunyi
        // atau berada di luar jarak pandang pencari ke klien pencari!
        if (p.id === recipient.id) {
          visiblePlayers.push({
            id: p.id,
            name: p.name,
            color: p.color,
            role: p.role,
            x: Math.round(p.x * 10) / 10,
            y: Math.round(p.y * 10) / 10,
            caught: p.caught,
            hiding: false,
          });
          continue;
        }

        if (p.caught) {
          // Penyembunyi yang sudah tertangkap tidak aktif lagi (hanya status)
          continue;
        }

        if (p.hidingSpotId) {
          // Sedang bersembunyi di dalam objek: sembunyikan total dari payload pencari
          continue;
        }

        if (room.phase === 'hiding') {
          // Saat fase sembunyi, layar pencari gelap: jangan kirim posisi siapa pun
          continue;
        }

        if (
          seeker &&
          distSq(seeker.x, seeker.y, p.x, p.y) <= visionLimit2 &&
          hasVisionLineOfSight(seeker.x, seeker.y, p.x, p.y, room)
        ) {
          visiblePlayers.push({
            id: p.id,
            name: p.name,
            color: p.color,
            role: p.role,
            x: Math.round(p.x * 10) / 10,
            y: Math.round(p.y * 10) / 10,
            caught: false,
            spotted: Boolean(p.spotted),
            hiding: false,
          });
        }
      } else {
        // Penyembunyi & penonton melihat peta secara penuh
        visiblePlayers.push({
          id: p.id,
          name: p.name,
          color: p.color,
          role: p.role,
          x: Math.round(p.x * 10) / 10,
          y: Math.round(p.y * 10) / 10,
          caught: p.caught,
          spotted: Boolean(p.spotted),
          hiding: Boolean(p.hidingSpotId),
          hidingSpotId: p.hidingSpotId,
        });
      }
    }

    const hideCooldownLeftMs =
      recipient.role === 'hider'
        ? Math.max(0, diff.hideCooldownMs - (now - recipient.lastHideToggleAt))
        : 0;

    const seekerProximity = isSeekerRecipient ? computeSeekerProximity(room) : 0;

    io.to(recipient.id).emit('game:state', {
      t: now,
      phase: room.phase,
      timeLeft,
      remainingHiders,
      totalHiders,
      selfId: recipient.id,
      selfRole: recipient.role,
      selfCaught: recipient.caught,
      selfSpotted: Boolean(recipient.spotted),
      selfHiding: Boolean(recipient.hidingSpotId),
      selfHidingSpotId: isSeekerRecipient ? null : recipient.hidingSpotId,
      selfDecoysLeft: recipient.role === 'hider' ? recipient.decoysLeft || 0 : 0,
      hideCooldownLeftMs,
      seekerProximity,
      players: visiblePlayers,
    });
  }
}

// ==============================
// GAME LOOP GLOBAL
// ==============================
let lastSimTime = Date.now();
setInterval(() => {
  const now = Date.now();
  const dt = Math.min(0.1, (now - lastSimTime) / 1000);
  lastSimTime = now;

  for (const room of rooms.values()) {
    if (room.phase === 'hiding' || room.phase === 'seeking') {
      stepRoomSimulation(room, dt);
    }
  }
}, 1000 / SIM_TICK_HZ);

setInterval(() => {
  for (const room of rooms.values()) {
    if (room.phase === 'hiding' || room.phase === 'seeking') {
      sendSnapshots(room);
    }
  }
}, 1000 / SNAPSHOT_HZ);

// ==============================
// SOCKET.IO HANDLERS
// ==============================
io.on('connection', (socket) => {
  socket.on('room:create', ({ name, useBots, targetPlayers } = {}, callback) => {
    const cleanName = sanitizeName(name);
    const code = generateRoomCode();
    const botsEnabled = Boolean(useBots);
    const parsedTarget = Number(targetPlayers);
    const initialTarget = Number.isFinite(parsedTarget)
      ? Math.max(MIN_PLAYERS, Math.min(MAX_PLAYERS, Math.round(parsedTarget)))
      : botsEnabled
      ? 4
      : MAX_PLAYERS;

    const room = {
      code,
      hostId: socket.id,
      phase: 'lobby',
      round: 0,
      targetPlayers: initialTarget,
      useBots: botsEnabled,
      seekDuration: SEEK_PHASE_SECONDS,
      difficulty: 'sedang',
      mapId: 'rumah',
      seekerId: null,
      lastSeekerId: null,
      phaseEndsAt: 0,
      lastWinner: null,
      endReason: '',
      players: new Map(),
    };

    const player = {
      id: socket.id,
      name: cleanName,
      color: PLAYER_COLORS[0],
      isBot: false,
      score: 0,
      roundPoints: 0,
      seekerCount: 0,
      role: 'hider',
      x: MAP.seekerSpawn.x,
      y: MAP.seekerSpawn.y,
      inputX: 0,
      inputY: 0,
      caught: false,
      hidingSpotId: null,
      lastHideToggleAt: 0,
      lastActionAt: 0,
    };

    room.players.set(socket.id, player);
    syncBotsInRoom(room);
    rooms.set(code, room);
    socket.data.roomCode = code;
    socket.join(code);

    if (typeof callback === 'function') {
      callback({
        ok: true,
        playerId: socket.id,
        map: MAP,
        room: getLobbyPayload(room),
      });
    }
    broadcastLobby(room);
  });

  socket.on('room:settings', ({ targetPlayers, useBots, seekDuration, difficulty, mapId } = {}) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room) return;
    if (room.hostId !== socket.id) return;
    if (room.phase !== 'lobby' && room.phase !== 'results') return;

    const humanCount = Array.from(room.players.values()).filter((p) => !p.isBot).length;

    if (typeof useBots === 'boolean') {
      room.useBots = useBots;
    }

    if (typeof difficulty === 'string' && DIFFICULTY_PRESETS[difficulty]) {
      room.difficulty = difficulty;
    }

    if (typeof mapId === 'string' && MAPS[mapId]) {
      room.mapId = mapId;
    }

    if (targetPlayers !== undefined) {
      const parsed = Math.round(Number(targetPlayers));
      if (Number.isFinite(parsed)) {
        room.targetPlayers = Math.max(
          Math.max(MIN_PLAYERS, humanCount),
          Math.min(MAX_PLAYERS, parsed)
        );
      }
    }

    if (seekDuration !== undefined) {
      const parsedSeek = Math.round(Number(seekDuration));
      if (Number.isFinite(parsedSeek)) {
        room.seekDuration = Math.max(MIN_SEEK_SECONDS, Math.min(MAX_SEEK_SECONDS, parsedSeek));
      }
    }

    syncBotsInRoom(room);
    broadcastLobby(room);
  });

  socket.on('room:join', ({ name, code } = {}, callback) => {
    const cleanName = sanitizeName(name);
    const cleanCode = typeof code === 'string' ? code.trim().toUpperCase() : '';
    const room = rooms.get(cleanCode);

    if (!room) {
      if (typeof callback === 'function') {
        callback({ ok: false, error: 'Kode room tidak ditemukan.' });
      }
      return;
    }

    const humanCount = Array.from(room.players.values()).filter((p) => !p.isBot).length;
    const maxCap = Math.max(MIN_PLAYERS, Math.min(MAX_PLAYERS, room.targetPlayers));
    if (humanCount >= maxCap) {
      if (typeof callback === 'function') {
        callback({ ok: false, error: `Room sudah penuh (maksimal ${maxCap} pemain).` });
      }
      return;
    }

    if (room.phase !== 'lobby' && room.phase !== 'results') {
      if (typeof callback === 'function') {
        callback({
          ok: false,
          error: 'Ronde sedang berlangsung. Tunggu ronde selesai untuk bergabung.',
        });
      }
      return;
    }

    // Jika pakai bot, hapus satu bot sementara untuk memberi tempat pemain baru
    if (room.useBots) {
      const bots = Array.from(room.players.values()).filter((p) => p.isBot);
      if (room.players.size >= maxCap && bots.length > 0) {
        room.players.delete(bots[bots.length - 1].id);
      }
    }

    const player = {
      id: socket.id,
      name: cleanName,
      color: pickNextColor(room),
      isBot: false,
      score: 0,
      roundPoints: 0,
      seekerCount: 0,
      role: 'hider',
      x: MAP.seekerSpawn.x,
      y: MAP.seekerSpawn.y,
      inputX: 0,
      inputY: 0,
      caught: false,
      hidingSpotId: null,
      lastHideToggleAt: 0,
      lastActionAt: 0,
    };

    room.players.set(socket.id, player);
    syncBotsInRoom(room);
    socket.data.roomCode = cleanCode;
    socket.join(cleanCode);

    if (typeof callback === 'function') {
      callback({
        ok: true,
        playerId: socket.id,
        map: MAP,
        room: getLobbyPayload(room),
      });
    }

    broadcastLobby(room);
  });

  socket.on('game:start', () => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room) return;
    if (room.hostId !== socket.id) return;
    if (room.phase !== 'lobby' && room.phase !== 'results') return;

    syncBotsInRoom(room);

    if (room.players.size < MIN_PLAYERS) {
      socket.emit('room:notice', 'Minimal 2 pemain untuk memulai permainan (atau aktifkan Komputer/Bot).');
      return;
    }

    startRound(room);
  });

  socket.on('player:input', (input = {}) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room) return;
    const player = room.players.get(socket.id);
    if (!player) return;

    const ix = Number(input.x);
    const iy = Number(input.y);
    player.inputX = Number.isFinite(ix) ? Math.max(-1, Math.min(1, ix)) : 0;
    player.inputY = Number.isFinite(iy) ? Math.max(-1, Math.min(1, iy)) : 0;
  });

  socket.on('player:action', () => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room) return;
    const player = room.players.get(socket.id);
    if (!player) return;

    handleAction(room, player);
  });

  socket.on('player:door', () => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || (room.phase !== 'hiding' && room.phase !== 'seeking')) return;
    const player = room.players.get(socket.id);
    if (!player || player.caught || player.spotted || player.hidingSpotId) return;
    if (player.role === 'seeker' && room.phase === 'hiding') return;

    const map = getMap(room);
    let nearestDoor = null;
    let bestD2 = 76 * 76;
    for (const door of map.doors) {
      const dcx = door.x + door.w / 2;
      const dcy = door.y + door.h / 2;
      const d2 = distSq(player.x, player.y, dcx, dcy);
      if (d2 <= bestD2) {
        bestD2 = d2;
        nearestDoor = door;
      }
    }
    if (!nearestDoor) return;

    const currentlyOpen = Boolean(room.doorStates[nearestDoor.id]);
    if (currentlyOpen) {
      // Jangan tutup pintu jika ada pemain tepat di tengah ambang pintu
      const blocked = Array.from(room.players.values()).some((p) => {
        if (p.caught) return false;
        const pad = PLAYER_RADIUS * 0.7;
        return (
          p.x >= nearestDoor.x - pad &&
          p.x <= nearestDoor.x + nearestDoor.w + pad &&
          p.y >= nearestDoor.y - pad &&
          p.y <= nearestDoor.y + nearestDoor.h + pad
        );
      });
      if (blocked) {
        socket.emit('room:notice', 'Pintu terhalang pemain!');
        return;
      }
    }

    room.doorStates[nearestDoor.id] = !currentlyOpen;
    io.to(room.code).emit('game:doors', room.doorStates);
    io.to(room.code).emit('game:sfx', { type: currentlyOpen ? 'door_close' : 'door_open' });
  });

  socket.on('player:decoy', () => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || room.phase !== 'seeking') return;
    const player = room.players.get(socket.id);
    if (!player || player.role !== 'hider' || player.caught || player.spotted) return;
    if ((player.decoysLeft || 0) <= 0) return;

    player.decoysLeft -= 1;
    const decoy = {
      id: `dec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      x: player.x,
      y: player.y,
      expiresAt: Date.now() + 5000,
    };
    room.decoys.push(decoy);

    // Kirim efek visual ke penyembunyi/penonton & suara ke semua
    for (const p of room.players.values()) {
      if (p.isBot) continue;
      if (p.id !== room.seekerId) {
        io.to(p.id).emit('game:decoy', { x: decoy.x, y: decoy.y });
      }
    }
    io.to(room.code).emit('game:sfx', { type: 'decoy' });
  });

  socket.on('player:emote', ({ emoji } = {}) => {
    const ALLOWED_EMOTES = ['👋', '😱', '😂', '🤫'];
    if (!ALLOWED_EMOTES.includes(emoji)) return;
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || (room.phase !== 'hiding' && room.phase !== 'seeking')) return;
    const player = room.players.get(socket.id);
    if (!player) return;

    const now = Date.now();
    if (now - (player.lastEmoteAt || 0) < 1200) return;
    player.lastEmoteAt = now;

    const seeker = room.players.get(room.seekerId);
    const diff = getDifficultyConfig(room);
    const visionLimit2 = (diff.visionRadius + PLAYER_RADIUS) ** 2;

    for (const recipient of room.players.values()) {
      if (recipient.isBot) continue;
      if (recipient.id === room.seekerId && player.id !== room.seekerId) {
        // Anti-curang: jangan kirim emote penyembunyi yang sembunyi / di luar jarak pandang ke pencari
        if (
          player.hidingSpotId ||
          room.phase === 'hiding' ||
          !seeker ||
          distSq(seeker.x, seeker.y, player.x, player.y) > visionLimit2 ||
          !hasVisionLineOfSight(seeker.x, seeker.y, player.x, player.y, room)
        ) {
          continue;
        }
      }
      io.to(recipient.id).emit('game:emote', { playerId: player.id, emoji });
    }
  });

  socket.on('room:chat', ({ text } = {}) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room) return;
    const player = room.players.get(socket.id);
    if (!player || typeof text !== 'string') return;

    const clean = text.trim().replace(/\s+/g, ' ').slice(0, 80);
    if (!clean) return;

    const now = Date.now();
    if (now - (player.lastChatAt || 0) < 800) return;
    player.lastChatAt = now;

    io.to(room.code).emit('room:chat', {
      senderName: player.name,
      color: player.color,
      text: clean,
    });
  });

  socket.on('disconnect', () => {
    const code = socket.data.roomCode;
    if (!code) return;
    const room = rooms.get(code);
    if (!room) return;

    const leaving = room.players.get(socket.id);
    if (!leaving) return;

    room.players.delete(socket.id);

    const remainingHumans = Array.from(room.players.values()).filter((p) => !p.isBot);
    if (remainingHumans.length === 0) {
      rooms.delete(code);
      return;
    }

    // Jika host keluar, alihkan status host ke pemain manusia berikutnya
    if (room.hostId === socket.id) {
      const nextHost = remainingHumans[0];
      room.hostId = nextHost.id;
      io.to(room.code).emit(
        'room:notice',
        `${leaving.name} keluar. ${nextHost.name} sekarang menjadi Host!`
      );
    } else {
      io.to(room.code).emit('room:notice', `${leaving.name} terputus dari room.`);
    }

    // Tangani pemain yang keluar saat ronde berlangsung
    if (room.phase === 'hiding' || room.phase === 'seeking') {
      if (room.players.size < MIN_PLAYERS) {
        room.phase = 'lobby';
        io.to(room.code).emit('game:aborted', {
          reason: 'Pemain kurang dari 2 orang. Kembali ke lobi.',
        });
        broadcastLobby(room);
        return;
      }

      if (leaving.id === room.seekerId) {
        finishRound(room, 'hiders', `Pencari (${leaving.name}) keluar dari permainan!`);
        return;
      }

      const remainingHiders = Array.from(room.players.values()).filter(
        (p) => p.role === 'hider' && !p.caught
      );
      if (remainingHiders.length === 0) {
        finishRound(room, 'seeker', 'Semua penyembunyi tersisa telah keluar atau tertangkap!');
        return;
      }
    } else {
      syncBotsInRoom(room);
    }

    broadcastLobby(room);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Server Petak Umpet berjalan di http://localhost:${PORT}`);
});
