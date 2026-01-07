// ===============================
// GLOBAL PRODUCT STATE
// ===============================

let productCategory = "Photostrip"; 
let psState = {
  numStrips: 4,
  templateType: "template1",
  bgColor: "#FAF9F6",
  frameShape: "rounded",
  filter: "none",
  stickers: [{ id: 1, x: 50, y: 50, text: "❤️" }], // Ubah posisi awal stiker ke tengah inner
  photoUrls: [], // Array untuk menyimpan Data URL foto
  // BARU: Kontrol Tataletak untuk Photostrip
  photoLayout: {
    fit: 'cover',
    scale: 100,
    xPos: 50,
    yPos: 50,
  }
};

// --- STATE UNTUK KEYCHAIN ---
let kcState = {
  type: "rectangle",
  photoName: "Pilih Foto Anda",
  photoUrl: null, // Data URL foto tunggal

  photoLayout: {
    fit: 'cover',
    scale: 100,
    xPos: 50,
    yPos: 50,
  }
};

// ==============================================
// GLOBAL STATE & DATA
// ==============================================

let isRegisterMode = false;
let currentPage = "home";

const MOCK_TEMPLATES = {
  photostrip: {
    template1: { name: "Minimalis Klasik", strips: [1, 2, 3, 4] },
    template2: { name: "Cinta Retro", strips: [2, 4] },
  },
  // PATH FOTO DIUBAH KE ABSOLUTE (FOLDER STATIC)
  scrapbook: [
    {
      name: "Petualangan Kita",
      theme: "Travel",
      img: "static/img/travel.jpeg", 
    },
    {
      name: "Kisah Romantis",
      theme: "Love",
      img: "static/img/cinta.jpeg", 
    },
    {
      name: "Kenangan Sekolah",
      theme: "School",
      img: "static/img/high school.jpeg", 
    },
  ],
  memoriesbook: [
    {
      name: "Buku Tahunan",
      theme: "Yearbook",
      img: "static/img/yearbook.jpeg", 
    },
    {
    name: "Kronologi Hidup",
    theme: "Life Event",
    img: "static/img/life event.jpeg", 
    },
  ],
};
const PHOTOSTRIP_FRAMES = [
  { name: "Kotak", shape: "square", radius: "0px" },
  { name: "Oval", shape: "oval", radius: "50%" }, // Ini mungkin butuh penanganan khusus
  { name: "Rounded Square", shape: "rounded", radius: "15px" }, // Diperbesar
  { name: "Persegi Panjang", shape: "long-rect", radius: "10px" },
];
const STICKER_EMOJIS = ["✨", "🌸", "⭐", "🎈", "🐾"];

// Tipe Keychain Lengkap (SETELAH MODIFIKASI TERAKHIR)
const KEYCHAIN_TYPES = [
  { name: "Rectangle", shape: "rectangle", ratio: "50/53" }, // 50x53mm
  { name: "Rectangular", shape: "rectangular", ratio: "42/57" }, // 42x57mm (approx rectangle)
  { name: "Square (M)", shape: "square(m)", ratio: "40/40" }, // 40x40mm
  { name: "Square (L)", shape: "square(l)", ratio: "50/50" }, // 50x50mm
  { name: "Shield", shape: "pointed", ratio: "44/34" }, // Ganti nama Pointed
  { name: "Curve", shape: "flat arc", ratio: "41/51" }, // Ganti nama Flat Arc
  { name: "Octagonal", shape: "octagonal", ratio: "58/41" },
  { name: "Circle", shape: "sunflower", ratio: "55/55" }, // Ganti nama Sunflower
];

// ==============================================
// Photostrip Logic
// ==============================================
let selectedPhotos = [];
// --- Drag Logic ---
let isDragging = false;
let draggedItemId = null;

// ==============================================
// Keychain Shape Style
// ==============================================

// Objek untuk memetakan nama bentuk ke properti CSS untuk simulasi
const KC_SHAPE_STYLES = {
  rectangle: { 
    style: "border-radius: 35px; width: 220px; height: 280px; background-color: rgba(255, 255, 255, 0.30); backdrop-filter: blur(4px);" // Proporsional memanjang sedikit
  },
  rectangular: { 
    style: "border-radius: 15px; width: 210px; height: 310px; background-color: rgba(255, 255, 255, 0.30); backdrop-filter: blur(4px);" 
  },
  "square(m)": { 
    style: "border-radius: 25px; width: 240px; height: 240px; background-color: rgba(255, 255, 255, 0.30); backdrop-filter: blur(4px);" // Persegi sempurna
  },
  "square(l)": { 
    style: "border-radius: 35px; width: 270px; height: 270px; background-color: rgba(255, 255, 255, 0.30); backdrop-filter: blur(4px);" // Persegi besar
  },
  pointed: { // Shield
    style: "clip-path: polygon(0 0, 100% 0, 100% 70%, 50% 100%, 0 70%); width: 250px; height: 280px; background-color: rgba(255, 255, 255, 0.30); backdrop-filter: blur(4px);"
  },
  "flat arc": { // Curve
    style: "border-radius: 120px 120px 20px 20px; width: 240px; height: 280px; background-color: rgba(255, 255, 255, 0.30); backdrop-filter: blur(4px);"
  },
  octagonal: {
    style: "clip-path: polygon(30% 0%, 70% 0%, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0% 70%, 0% 30%); width: 260px; height: 260px; background-color: rgba(255, 255, 255, 0.30); backdrop-filter: blur(4px);"
  },
  sunflower: { // Circle
    style: "border-radius: 999px; width: 260px; height: 260px; background-color: rgba(255, 255, 255, 0.30); backdrop-filter: blur(4px);" // Bulat sempurna
  }
};