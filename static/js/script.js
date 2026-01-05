let currentUser = null; // Tetap simpan ini untuk simulasi login
let isAuthReady = false; 
let isMobileMenuOpen = false; // Status menu mobile

// --- INIT JAVASCRIPT UTAMA (Load setelah DOM siap) ---
window.onload = function () {
    console.log("window.onload: Memulai inisialisasi konten.");
    isAuthReady = true; 
    
    const authStatusEl = document.getElementById('auth-status');
    const userGreetingEl = document.getElementById('user-greeting');
    
    const isLoggedIn = authStatusEl ? authStatusEl.getAttribute('data-logged-in') === "true" : false;
    // Perbaikan: Ambil nama dari textContent jika elemen ada
    const userNameFromServer = userGreetingEl ? userGreetingEl.textContent.trim() : "";

    if (isLoggedIn && userNameFromServer !== "") {
        currentUser = { name: userNameFromServer, uid: "db_user" };
    }

    initProductPages(); 
    // loadReviews() DIHAPUS karena menyebabkan error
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

// --- STATE UNTUK PHOTOSTRIP ---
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
// NAVIGASI & AUTENTIKASI (Semua diekspos ke window)
// ==============================================

function navigate(pageId) {
  currentPage = pageId;
  document.querySelectorAll(".page-section").forEach((section) => {
    section.classList.remove("active");
  });

  const pageElement = document.getElementById("page-" + pageId);
  if (pageElement) {
    pageElement.classList.add("active");
    window.scrollTo(0, 0); // Scroll to top
    if (pageId === "photostrip") updatePhotostripCustomization();
    if (pageId === "keychain") updateKeychainVisualization();
  }
}
window.navigate = navigate; // FIX: Ekspos ke window

function handleNavClick(target) {
  const isHomePage = currentPage === "home";
  const targetSection = target.replace("#", "");

  if (isHomePage) {
    const section = document.querySelector(target);
    if (section) section.scrollIntoView({ behavior: "smooth" });
  } else {
    // Navigasi ini diarahkan ke Flask route oleh tag <a>
    // Biarkan fungsi ini untuk kompatibilitas jika web Anda diubah menjadi SPA.
    navigate("home");
    setTimeout(() => {
      const section = document.querySelector(target);
      if (section) section.scrollIntoView({ behavior: "smooth" });
    }, 50);
  }
}
window.handleNavClick = handleNavClick;

// Fungsi ini menggantikan openAuthModal() dan closeAuthModal()
async function handleAuthSubmit(event, mode) {
    event.preventDefault();
    
    // Ambil data input
    const email = document.getElementById(`${mode}-email`).value;
    const password = document.getElementById(`${mode}-password`).value;
    const name = mode === 'register' ? document.getElementById('register-name').value : null;

    try {
        const response = await fetch('/auth_submit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mode, email, password, name })
        });

        // Cek jika response bukan JSON atau error server
        if (!response.ok) {
            const errorData = await response.json();
            alert(errorData.message || "Gagal melakukan autentikasi.");
            return;
        }

        const result = await response.json();

        if (result.success) {
            // Jika sukses, langsung arahkan ke halaman utama
            window.location.href = '/'; 
        } else {
            alert(result.message);
        }
    } catch (error) {
        console.error("Fetch Error:", error);
        // Pesan ini muncul jika server mati (seperti yang terjadi sekarang)
        alert("Gagal terhubung ke server. Pastikan Flask sedang berjalan tanpa error.");
    }
}
window.handleAuthSubmit = handleAuthSubmit;


function toggleMobileMenu() {
    const drawer = document.getElementById("mobile-menu-drawer");
    
    isMobileMenuOpen = !isMobileMenuOpen;

    if (isMobileMenuOpen) {
        drawer.classList.remove("-translate-y-full");
        drawer.classList.add("translate-y-0");
        // TUTUP sub menu saat menu utama dibuka/tutup
        const subMenu = document.getElementById('products-sub-menu');
        const icon = document.getElementById('products-icon');
        if (subMenu && !subMenu.classList.contains('hidden')) {
            subMenu.classList.add('hidden');
            icon.style.transform = 'rotate(0deg)';
        }
    } else {
        drawer.classList.remove("translate-y-0");
        drawer.classList.add("-translate-y-full");
    }
    
    // Pastikan Lucide di render jika DOM berubah
    if (typeof lucide !== 'undefined') lucide.createIcons();
}
window.toggleMobileMenu = toggleMobileMenu;

// --- LOGIKA SUB-MENU MOBILE (BARU) ---
function toggleMobileSubMenu(menuId) {
    const subMenu = document.getElementById(menuId);
    const icon = document.getElementById(menuId.replace('-sub-menu', '-icon'));
    
    if (!subMenu || !icon) return;

    if (subMenu.classList.contains('hidden')) {
        // Buka Sub-menu
        subMenu.classList.remove('hidden');
        // Putar ikon ke atas
        icon.style.transform = 'rotate(180deg)';
        // Pastikan ikon dirender
        if (typeof lucide !== 'undefined') lucide.createIcons();
    } else {
        // Tutup Sub-menu
        subMenu.classList.add('hidden');
        // Kembalikan ikon ke bawah
        icon.style.transform = 'rotate(0deg)';
    }
}
window.toggleMobileSubMenu = toggleMobileSubMenu; // Ekspos ke window
// --- END LOGIKA SUB-MENU MOBILE ---

/** ✅ BARU: Fungsi untuk mengarahkan ke halaman login */
function redirectToLogin() {
    window.location.href = '/login';
}
window.redirectToLogin = redirectToLogin; 

function updateAuthUI(loggedIn, name = currentUser?.name) {
  // Kontrol Desktop
  const greeting = document.getElementById("user-greeting");
  const loginBtn = document.getElementById("login-button");
  const registerBtn = document.getElementById("register-button");
  const logoutBtn = document.getElementById("logout-button");

  // Kontrol Mobile
  const mobileLoginBtn = document.getElementById("mobile-login-button");
  const mobileRegisterBtn = document.getElementById("mobile-register-button");
  const mobileLogoutBtn = document.getElementById("mobile-logout-button");
  const mobileGreeting = document.getElementById("mobile-user-greeting");


  // Dapatkan elemen Reviews (karena data tidak ada, kita sembunyikan fitur review)
  const reviewSection = document.getElementById("reviews"); 
  const reviewFormContainer = document.getElementById("review-form-container"); 
  const reviewsListWrapper = document.getElementById("reviews-list-wrapper");
  const reviewAuthMsg = document.getElementById("review-auth-message");
  const reviewSubmitBtn = document.getElementById("review-submit-button");
  
  // Dapatkan semua tombol pemesanan
  const psOrderBtn = document.getElementById("ps-order-button");
  const kcOrderBtn = document.getElementById("kc-order-button");
  // Perlu querySelectorAll ulang karena template dimuat dinamis oleh initCatalogPages
  const sbTemplates = document.querySelectorAll('#sb-templates button');
  const mbTemplates = document.querySelectorAll("#mb-templates button");
  
  // Jika reviewSection ada, sembunyikan atau tampilkan sesuai kebutuhan (Non-Firebase, kita sembunyikan form)
  if (reviewSection) {
      // Karena tidak ada Firebase, kita sembunyikan form dan tampilkan pesan data statis
      if (reviewFormContainer) reviewFormContainer.classList.add("hidden");
      if (reviewsListWrapper) {
          reviewsListWrapper.classList.remove("lg:col-span-3"); 
          reviewsListWrapper.classList.add("lg:col-span-5"); 
          reviewsListWrapper.innerHTML = `
            <div class="p-6 text-center text-gray-500 bg-gray-50 rounded-lg">
                <p class="text-xl font-semibold mb-2">Fitur Ulasan Dinamis Dinonaktifkan</p>
                <p>Ulasan saat ini membutuhkan koneksi ke database (Firebase/API) yang telah dihapus dari skrip ini.</p>
            </div>
          `;
      }
  }


  if (loggedIn) {
    // DESKTOP UI
    greeting.textContent = `Halo, ${name.split(" ")[0]}!`;
    greeting.classList.remove("hidden");
    loginBtn.classList.add("hidden");
    registerBtn.classList.add("hidden");
    logoutBtn.classList.remove("hidden");
    
    // MOBILE UI
    if (elements.greeting) {
        elements.greeting.textContent = loggedIn ? `Halo, ${name.split(" ")[0]}!` : "";
        elements.greeting.classList.toggle("hidden", !loggedIn);
    }
    if (elements.loginBtn) elements.loginBtn.classList.toggle("hidden", loggedIn);
    if (elements.registerBtn) elements.registerBtn.classList.toggle("hidden", loggedIn);
    if (elements.logoutBtn) elements.logoutBtn.classList.toggle("hidden", !loggedIn);

    // Sinkronisasi tombol order
    if (typeof updateKCOrderButtonState === "function") updateKCOrderButtonState();
    if (typeof updatePSOrderButtonState === "function") updatePSOrderButtonState();
      
    /** Fungsionalitas Tombol Pemesanan (Logged In) */
    if (psOrderBtn) {
        psOrderBtn.onclick = () => handleOrder('Photostrip');
        psOrderBtn.textContent = "Pesan Sekarang (via WA)";
    }
    if (kcOrderBtn) {
        kcOrderBtn.onclick = () => handleOrder('Keychain');
        kcOrderBtn.textContent = "Pesan Sekarang (via WA)";
    }

    // Katalog (Scrapbook & Memories Book)
    sbTemplates.forEach((btn) => {
        btn.disabled = false;
        btn.classList.remove("opacity-50", "cursor-not-allowed");
        const productName = btn.getAttribute('data-product-name');
        btn.onclick = () => handleOrder(productName);
        btn.textContent = "Pesan Template Ini (via WA)";
    });
    mbTemplates.forEach((btn) => {
        btn.disabled = false;
        btn.classList.remove("opacity-50", "cursor-not-allowed");
        const productName = btn.getAttribute('data-product-name');
        btn.onclick = () => handleOrder(productName);
        btn.textContent = "Pesan Template Ini (via WA)";
    });


  } else {
    // DESKTOP UI
    greeting.classList.add("hidden");
    loginBtn.classList.remove("hidden");
    registerBtn.classList.remove("hidden");
    logoutBtn.classList.add("hidden");

    // MOBILE UI
    if (mobileGreeting) mobileGreeting.classList.add('hidden');
    if (mobileLoginBtn) mobileLoginBtn.onclick = redirectToLogin;
    if (mobileRegisterBtn) mobileRegisterBtn.onclick = redirectToLogin;
    if (mobileLoginBtn) mobileLoginBtn.style.display = 'block';
    if (mobileRegisterBtn) mobileRegisterBtn.style.display = 'block';
    if (mobileLogoutBtn) mobileLogoutBtn.classList.add('hidden');
    
    /** Fungsionalitas Tombol Pemesanan (Logged Out - All Redirect to Login) */
    if (psOrderBtn) {
        psOrderBtn.onclick = redirectToLogin;
        psOrderBtn.textContent = "Login untuk Memesan";
    }
    if (kcOrderBtn) {
        kcOrderBtn.onclick = redirectToLogin;
        kcOrderBtn.textContent = "Login untuk Memesan";
    }

    // Katalog (Scrapbook & Memories Book): Aktifkan (remove disabled) tapi set onclick ke redirectToLogin
    sbTemplates.forEach((btn) => {
        btn.disabled = false; 
        btn.classList.remove("opacity-50", "cursor-not-allowed"); 
        btn.onclick = redirectToLogin;
        btn.textContent = "Login untuk Memesan";
    });
    mbTemplates.forEach((btn) => {
        btn.disabled = false;
        btn.classList.remove("opacity-50", "cursor-not-allowed");
        btn.onclick = redirectToLogin;
        btn.textContent = "Login untuk Memesan";
    });
  }

  // Perbarui status tombol pemesanan
  if (psOrderBtn) updatePSOrderButtonState();
  if (kcOrderBtn) updateKCOrderButtonState();

  // Panggil Lucide untuk merender ikon setelah status login berubah dan DOM dimodifikasi
  if (typeof lucide !== 'undefined') {
      lucide.createIcons();
  }
}

async function handleLogout() {
    try {
        const response = await fetch('/logout');
        const result = await response.json();
        if (result.success) window.location.href = '/';
    } catch (e) {
        window.location.href = '/';
    }
}
// Pastikan fungsi ini tersedia secara global agar bisa dipanggil oleh tombol HTML
window.handleLogout = handleLogout;

// ==============================================
// FIREBASE LOGIC (Order Submission) -> Diubah ke Flask API
// ==============================================

async function handleOrder(productName) {
    let orderDetails = {};

    // 1. Ambil data kustomisasi berdasarkan produk
    if (productName === 'Photostrip') {
        orderDetails = {
            bgColor: psState.bgColor,
            numStrips: psState.numStrips,
            frameShape: psState.frameShape
        };
    } else if (productName === 'Keychain') {
        // Mengambil data dari state keychain (pastikan kcState atau variabel serupa ada)
        orderDetails = {
            acrylicType: document.getElementById('kc-visual-title')?.innerText || "Persegi Panjang",
            rotation: document.querySelector('.kc-photo-container')?.style.transform || "0deg"
        };
    }

    const orderData = {
        product: productName,
        details: orderDetails
    };

    try {
        // 2. Kirim ke Database MySQL
        const response = await fetch('/api/order', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(orderData)
        });

        const result = await response.json();

        if (result.success) {
            // 3. Siapkan pesan WhatsApp
            const msg = encodeURIComponent(
                `Halo Memory Line!\n\nSaya ingin konfirmasi pesanan *${productName}*.\n` +
                `Order ID: #${result.order_id}\n\n` +
                `Mohon segera diproses ya, terima kasih!`
            );
            
            window.open(`https://wa.me/6289508297185?text=${msg}`, '_blank');
            
            // 4. Arahkan ke halaman Riwayat
            window.location.href = '/riwayat';
        } else {
            alert("Gagal menyimpan pesanan: " + result.message);
        }
    } catch (error) {
        console.error("Order Error:", error);
        alert("Terjadi kesalahan koneksi ke server.");
    }
}
window.handleOrder = handleOrder;

// ==============================================
// PHOTOSTRIP LOGIC
// ==============================================

function setNumStrips(n) {
    psState.numStrips = n;
    
    // Sinkronisasi Kuota: 1 Strip = 1 Foto
    const totalQuota = n; 
    const quotaEl = document.getElementById('photo-quota');
    const photoCountEl = document.getElementById('photo-count');
    
    if (quotaEl) quotaEl.innerText = totalQuota;
    
    // Jika jumlah foto yang sudah ada melebihi kuota baru, potong listnya
    if (selectedPhotos.length > totalQuota) {
        selectedPhotos = selectedPhotos.slice(0, totalQuota);
        renderPreviews();
    }
    
    checkPhotoStatus(); // Perbarui warna box (merah/hijau)
    updatePhotostripCustomization();
}
window.setNumStrips = setNumStrips;

function setFrameShape(shape) {
  psState.frameShape = shape;
  updatePhotostripCustomization();
}
window.setFrameShape = setFrameShape;

function handlePSMultiFileChange(input) {
  const files = Array.from(input.files).slice(0, psState.numStrips);
  psState.photoUrls = []; // Reset
  let processedCount = 0;

  if (files.length === 0) {
    updatePhotostripCustomization();
    return;
  }

  files.forEach((file) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      psState.photoUrls.push(reader.result);
      processedCount++;
      if (processedCount === files.length) {
        // Perbarui UI setelah semua file diproses
        updatePhotostripCustomization();
      }
    };
    reader.readAsDataURL(file);
  });
}
window.handlePSMultiFileChange = handlePSMultiFileChange;

function updateQty(val) {
    const qtyInput = document.getElementById('order-qty');
    if (!qtyInput) return; // Mencegah error null
    
    let currentQty = parseInt(qtyInput.value);
    currentQty = Math.max(1, currentQty + val);
    qtyInput.value = currentQty;

    // TAMBAHKAN INI: Update teks di rincian biaya
    const qtyText = document.getElementById('qty-text');
    if (qtyText) qtyText.innerText = currentQty;

    calculateShipping();
}

function handleAddSticker(emoji) {
  // Posisi awal stiker di tengah inner container
  psState.stickers.push({ id: Date.now(), x: 50, y: 50, text: emoji });
  updatePhotostripVisualization();
}
window.handleAddSticker = handleAddSticker;

function handleDeleteSticker(id) {
  psState.stickers = psState.stickers.filter((s) => s.id !== id);
  updatePhotostripVisualization();
}
window.handleDeleteSticker = handleDeleteSticker;

function updatePSOrderButtonState() {
  const psOrderBtn = document.getElementById("ps-order-button");
  const uploadCardIndicator = document.getElementById(
    "ps-upload-card-indicator"
  );

  if (!psOrderBtn) return;

  // Tombol tidak akan di-disable HANYA karena user belum login, 
  // karena sudah ditangani oleh updateAuthUI (fungsi tombol diubah ke redirectToLogin)
  const isReadyForOrder = currentUser && psState.photoUrls.length === psState.numStrips;
  
  // Jika sudah login, disable hanya jika syarat foto belum terpenuhi
  if (currentUser) {
      psOrderBtn.disabled = !isReadyForOrder;
      psOrderBtn.classList.toggle("opacity-50", !isReadyForOrder);
      psOrderBtn.classList.toggle("cursor-not-allowed", !isReadyForOrder);
  } else {
      // Jika belum login, tombol selalu terlihat aktif (tapi mengarah ke login)
      psOrderBtn.disabled = false;
      psOrderBtn.classList.remove("opacity-50", "cursor-not-allowed");
  }


  if (!currentUser) {
    psOrderBtn.textContent = "Login untuk Memesan";
    psOrderBtn.title = "Silakan Login untuk memesan produk ini.";
  } else if (psState.photoUrls.length < psState.numStrips) {
    psOrderBtn.textContent = "Pesan Sekarang (via WA)";
    psOrderBtn.title = `Unggah ${
      psState.numStrips - psState.photoUrls.length
    } foto lagi untuk memesan.`;
  } else {
    psOrderBtn.textContent = "Pesan Sekarang (via WA)";
    psOrderBtn.title = "Lanjutkan ke konsultasi WhatsApp";
  }

  // Indikasi visual status unggah
  if (uploadCardIndicator) {
    const uploadLabel = document.getElementById("ps-upload-label");
    const uploadNote = document.getElementById("ps-upload-note");

    if (psState.photoUrls.length === psState.numStrips) {
      uploadCardIndicator.classList.remove("bg-red-100", "border-red-400");
      // Ganti 'bg-success' dan 'text-success' dengan warna yang terdefinisi di CSS Anda
      uploadCardIndicator.classList.add("bg-green-100", "border-green-400"); 
      uploadLabel.classList.remove("text-red-800");
      uploadLabel.classList.add("text-green-800");
      uploadNote.classList.remove("text-red-600");
      uploadNote.classList.add("text-green-600");
      uploadNote.textContent = "Semua foto sudah diunggah!";
    } else {
      uploadCardIndicator.classList.remove("bg-green-100", "border-green-400");
      uploadCardIndicator.classList.add("bg-red-100", "border-red-400");
      uploadLabel.classList.remove("text-green-800");
      uploadLabel.classList.add("text-red-800");
      uploadNote.classList.remove("text-green-600");
      uploadNote.classList.add("text-red-600");
      uploadNote.textContent = `Pilih ${psState.numStrips} foto. Harus terisi semua untuk mengaktifkan tombol pesan.`;
    }
  }
}

// BARU: Fungsi utilitas untuk update layout foto dan display
function updatePhotoLayout(product, property, value) {
  let state, updateFunction, prefix;

  if (product === 'photostrip') {
    state = psState.photoLayout;
    updateFunction = updatePhotostripCustomization;
    prefix = 'ps';
  } else if (product === 'keychain') {
    state = kcState.photoLayout;
    updateFunction = updateKeychainVisualization;
    prefix = 'kc';
  } else {
    return;
  }

  // Update state
  if (property === 'scale' || property === 'xPos' || property === 'yPos') {
    state[property] = parseInt(value, 10);
  } else {
    state[property] = value;
  }

  // Update display
  const displayElement = document.getElementById(`${prefix}-photo-${property}-display`);
  if (displayElement) {
    if (property === 'scale') {
      displayElement.textContent = `${value}%`;
    } else if (property === 'xPos' || property === 'yPos') {
      displayElement.textContent = `${value}%`;
    }
  }

  // Re-render visualisasi
  updateFunction();
}
window.updatePhotoLayout = updatePhotoLayout; // Ekspos ke window

function updatePhotostripCustomization(isTemplateChange = false) {
  // Update state dari input form
  const psTemplateEl = document.getElementById("ps-template");
  const psBgColorEl = document.getElementById("ps-bg-color");
  const psFilterEl = document.getElementById("ps-filter");
  
  // BARU: Update state dari layout control
  const psFitEl = document.getElementById("ps-photo-fit");
  const psScaleEl = document.getElementById("ps-photo-scale");
  const psXPosEl = document.getElementById("ps-photo-xpos");
  const psYPosEl = document.getElementById("ps-photo-ypos");


  if (psTemplateEl) psState.templateType = psTemplateEl.value;
  if (psBgColorEl) psState.bgColor = psBgColorEl.value;
  if (psFilterEl) psState.filter = psFilterEl.value;
  
  // BARU: Update layout state dari form (Pastikan elemen ada sebelum diakses)
  if (psFitEl) psState.photoLayout.fit = psFitEl.value;
  if (psScaleEl) psState.photoLayout.scale = parseInt(psScaleEl.value, 10);
  if (psXPosEl) psState.photoLayout.xPos = parseInt(psXPosEl.value, 10);
  if (psYPosEl) psState.photoLayout.yPos = parseInt(psYPosEl.value, 10);


  // Update display warna latar
  const psBgColorDisplayEl = document.getElementById("ps-bg-color-display");
  if (psBgColorDisplayEl) psBgColorDisplayEl.textContent = psState.bgColor;
  
  // BARU: Update display layout control jika tidak ada event oninput
  const updateLayoutDisplay = (id, value, isPercent = true) => {
    const el = document.getElementById(id);
    if (el) el.textContent = isPercent ? `${value}%` : value;
  };
  updateLayoutDisplay("ps-photo-scale-display", psState.photoLayout.scale);
  updateLayoutDisplay("ps-photo-xpos-display", psState.photoLayout.xPos);
  updateLayoutDisplay("ps-photo-ypos-display", psState.photoLayout.yPos);


  // Handle template logic
  const currentTemplate = MOCK_TEMPLATES.photostrip[psState.templateType];
  const isCustom = psState.templateType === "custom";
  const stripButtons = document.querySelectorAll("#ps-strip-buttons button");
  const templateNote = document.getElementById("ps-template-note");

  // Update strip buttons and visibility
  stripButtons.forEach((btn) => {
    const n = parseInt(btn.getAttribute("data-strips"));
    const isAvailable =
      isCustom || (currentTemplate && currentTemplate.strips.includes(n));

    btn.disabled = !isAvailable;
    btn.classList.toggle("opacity-50", !isAvailable);
    btn.classList.toggle("cursor-not-allowed", !isAvailable);
    btn.textContent = `${n} Strip`;

    if (n === psState.numStrips) {
      btn.style.backgroundColor = "var(--primary-color)";
      btn.style.color = "var(--bg-color)";
      btn.classList.add("shadow-md");
    } else {
      btn.style.backgroundColor = "white";
      btn.style.color = "var(--primary-color)";
      btn.classList.remove("shadow-md");
    }
  });

  if (
    !isCustom &&
    currentTemplate &&
    !currentTemplate.strips.includes(psState.numStrips)
  ) {
    templateNote.textContent = `Template **${
      currentTemplate.name
    }** hanya mendukung ${currentTemplate.strips.join(", ")} foto.`;
    templateNote.classList.remove("hidden");
    // Set default strip jika template baru tidak mendukung jumlah strip saat ini
    if (isTemplateChange)
      setNumStrips(currentTemplate.strips[currentTemplate.strips.length - 1]);
  } else {
    templateNote.classList.add("hidden");
  }

  // Update frame button visual
  document.querySelectorAll("#ps-frame-buttons button").forEach((btn) => {
    const shape = btn.getAttribute("data-shape");
    if (shape === psState.frameShape) {
      btn.style.backgroundColor = "var(--accent-color)";
      btn.style.color = "white";
      btn.classList.add("shadow-md");
    } else {
      btn.style.backgroundColor = "white";
      btn.style.color = "var(--accent-color)";
      btn.classList.remove("shadow-md");
    }
  });

  // Update status upload label dan note (sebelum visualisasi)
  const uploadLabel = document.getElementById("ps-upload-label");
  const uploadNote = document.getElementById("ps-upload-note");
  if (uploadLabel)
    uploadLabel.textContent = `6. Unggah Foto (${psState.photoUrls.length}/${psState.numStrips} Foto)`;
  if (uploadNote)
    uploadNote.textContent = `Pilih ${psState.numStrips} foto. Harus terisi semua untuk mengaktifkan tombol pesan.`;

  updatePhotostripVisualization();
  updatePSOrderButtonState();
}
window.updatePhotostripCustomization = updatePhotostripCustomization;

function updatePhotostripVisualization() {
  const container = document.getElementById("photostrip-visualizer");
  if (!container) return;

  const strips = psState.numStrips;
  const containerHeight = 780; // Tinggi Kontainer Photostrip (Baru)
  const innerHeight = containerHeight - 6; // 780 - (3px border luar * 2) = 774px

  const textSlotHeight = 35; // Tinggi untuk area teks/logo di atas (diperbesar)
  const emptyFooterHeight = 35; // Tinggi untuk area kosong di bawah (diperbesar)
  const photoGap = 15; // Jarak vertikal antar foto (diperbesar)
  const innerPaddingVertical = 15; // Padding vertikal di dalam inner (diperbesar)

  // Hitung sisa tinggi yang tersedia untuk semua slot foto
  const totalFixedVerticalSpace =
    textSlotHeight + emptyFooterHeight + innerPaddingVertical * 2;
  const totalGapHeight = (strips - 1) * photoGap;
  const availablePhotoHeight =
    innerHeight - totalFixedVerticalSpace - totalGapHeight;

  // Tinggi final untuk setiap slot foto
  const finalSlotHeight = availablePhotoHeight / strips;

  const frameStyles = PHOTOSTRIP_FRAMES;
  const selectedFrame = frameStyles.find((f) => f.shape === psState.frameShape);
  const borderRadius = selectedFrame
    ? selectedFrame.radius === "50%"
      ? "50%"
      : selectedFrame.radius
    : "10px";
  const filterStyle =
    psState.filter !== "none" ? `${psState.filter}(100%)` : "none";
    
  // BARU: Properti Layout
  const { scale, xPos, yPos } = psState.photoLayout;
  const backgroundSizeStyle = psState.photoLayout.fit === 'cover' ? `${scale}%` : 'contain';
  const backgroundPositionStyle = psState.photoLayout.fit === 'cover' ? `${xPos}% ${yPos}%` : 'center center';
  

  // --- Logika Visualisasi HTML Baru ---
  let html = `
                <div 
                    id="photostrip-inner-container"
                    class="photostrip-inner"
                    style="
                        background-color: ${psState.bgColor}; 
                        filter: ${filterStyle};
                        padding: ${innerPaddingVertical}px 10px; /* Padding vertikal, horizontal 10px */
                        gap: 0;
                        height: 100%;
                    "
                >
                    <div class="flex items-center justify-center font-bold" style="height: ${textSlotHeight}px; color: var(--primary-color); font-size: 1.1rem; margin-bottom: ${photoGap}px; flex-shrink: 0;">
                       MEMORY LINE 
                    </div>
            `;

  // Cari bagian loop for di dalam updatePhotostripVisualization:
for (let i = 0; i < strips; i++) {
    // Ambil URL foto dari array global
    const currentPhotoUrl = selectedPhotos[i] || ""; 

    html += `
        <div class="photo-slot-container" style="height: ${finalSlotHeight}px; margin-bottom: ${i < strips - 1 ? photoGap : 0}px; width: 100%; flex-shrink: 0;">
            <div class="photo-slot" style="
                height: 100%; 
                border-radius: ${borderRadius};
                border: 2px solid var(--primary-color); 
                /* Pastikan URL foto terdeteksi di sini */
                background-image: ${currentPhotoUrl ? `url('${currentPhotoUrl}')` : "none"}; 
                background-size: ${backgroundSizeStyle}; 
                background-position: ${backgroundPositionStyle}; 
                background-repeat: no-repeat;
                display: flex;
                align-items: center;
                justify-content: center;
                color: ${currentPhotoUrl ? "transparent" : "#9ca3af"};
            ">
                ${currentPhotoUrl ? "" : `Slot ${i + 1}`}
            </div>
        </div>`;
}

  // Footer Photostrip (Area kosong)
  html += `
                    <div style="height: ${emptyFooterHeight}px; flex-shrink: 0;"></div>
                </div>
            `;

  // Tambahkan stiker (di luar photostrip-inner untuk positioning, tapi relatif terhadap area photostrip-area)
  psState.stickers.forEach((s) => {
    html += `
                    <div
                        id="sticker-${s.id}"
                        class="photostrip-sticker absolute cursor-move text-4xl"
                        style="left: ${s.x}%; top: ${s.y}%; transform: translate(-50%, -50%);"
                        onmousedown="startDrag(event, ${s.id})"
                        ontouchstart="startDrag(event, ${s.id})"
                    >
                        ${s.text}
                    </div>
                `;
  });

  container.innerHTML = html;
  updateStickerList();
}

function updateStickerList() {
  const list = document.getElementById("ps-sticker-list");
  if (!list) return;

  list.innerHTML = psState.stickers
    .map(
      (s) => `
                <button
                    onclick="handleDeleteSticker(${s.id})"
                    class="px-3 py-1 bg-red-100 text-red-600 rounded-full text-sm hover:bg-red-200 transition-colors"
                    title="Hapus Stiker ${s.text}"
                >
                    Hapus ${s.text}
                </button>
            `
    )
    .join("");
}

// --- Drag Logic ---
let isDragging = false;
let draggedItemId = null;

function startDrag(e, id) {
  e.preventDefault();
  isDragging = true;
  draggedItemId = id;
  document.getElementById("photostrip-visualizer").style.cursor = "grabbing";
  // Attach global handlers
  document.addEventListener("mousemove", handleDrag);
  document.addEventListener("mouseup", stopDrag);
  document.addEventListener("touchmove", handleDrag);
  document.addEventListener("touchend", stopDrag);
}
window.startDrag = startDrag;

function handleDrag(e) {
  if (!isDragging || draggedItemId === null) return;

  const clientX = e.clientX || (e.touches && e.touches[0].clientX);
  const clientY = e.clientY || (e.touches && e.touches[0].clientY);

  if (!clientX || !clientY) return;

  const container = document.getElementById("photostrip-visualizer");
  if (!container) return;

  const rect = container.getBoundingClientRect();

  // Hitung posisi baru dalam persentase, relatif terhadap container (photostrip-area)
  const newX = ((clientX - rect.left) / rect.width) * 100;
  const newY = ((clientY - rect.top) / rect.height) * 100;

  // Perbarui posisi stiker di state
  psState.stickers = psState.stickers.map((s) =>
    s.id === draggedItemId
      ? {
          ...s,
          x: Math.max(5, Math.min(95, newX)),
          y: Math.max(5, Math.min(95, newY)),
        }
      : s
  );

  // Perbarui posisi stiker di DOM (tanpa re-render penuh)
  const stickerElement = document.getElementById(`sticker-${draggedItemId}`);
  if (stickerElement) {
    stickerElement.style.left = `${
      psState.stickers.find((s) => s.id === draggedItemId).x
    }%`;
    stickerElement.style.top = `${
      psState.stickers.find((s) => s.id === draggedItemId).y
    }%`;
  }
}

function stopDrag() {
  isDragging = false;
  draggedItemId = null;
  document.getElementById("photostrip-visualizer").style.cursor = "default";
  // Remove global handlers
  document.removeEventListener("mousemove", handleDrag);
  document.removeEventListener("mouseup", stopDrag);
  document.removeEventListener("touchmove", handleDrag);
  document.removeEventListener("touchend", stopDrag);
}

let selectedPhotos = [];

function updateStripQuantity(value) {
    // 1. Update state jumlah strip
    psState.numStrips = parseInt(value);
    
    // 2. Hitung Kuota Foto (Asumsi: 1 strip berisi 4 foto)
    const quotaPerStrip = 4; 
    const totalQuota = psState.numStrips * quotaPerStrip;
    
    // 3. Update UI Kuota di HTML
    const quotaEl = document.getElementById('photo-quota');
    if (quotaEl) quotaEl.innerText = totalQuota;

    // 4. Reset foto jika jumlah strip berubah (opsional, agar konsisten)
    // selectedPhotos = []; 
    // renderPreviews();
    
    checkPhotoStatus();
}

function renderPreviews() {
    const list = document.getElementById('photo-preview-list');
    if (!list) return;

    list.innerHTML = selectedPhotos.map((src, index) => `
        <div class="relative w-20 h-24 border-2 border-white shadow-sm rounded overflow-hidden group cursor-move" data-index="${index}">
            <img src="${src}" class="w-full h-full object-cover">
            <button onclick="removePhoto(${index})" class="absolute top-0 right-0 bg-red-600 text-white p-1 opacity-100 md:opacity-0 group-hover:opacity-100 transition-opacity">
                <i class="fas fa-trash text-[10px]"></i>
            </button>
            <div class="absolute bottom-0 left-0 right-0 bg-black bg-opacity-50 text-white text-[10px] text-center">${index + 1}</div>
        </div>
    `).join('');
    
    const countEl = document.getElementById('photo-count');
    if (countEl) countEl.innerText = selectedPhotos.length;

    // Inisialisasi Fitur Geser (Sortable)
    new Sortable(list, {
        animation: 150,
        onEnd: function (evt) {
            // Ambil urutan baru dari elemen HTML
            const newOrder = [];
            list.querySelectorAll('[data-index]').forEach(el => {
                newOrder.push(selectedPhotos[parseInt(el.getAttribute('data-index'))]);
            });
            
            // Simpan urutan baru ke array utama
            selectedPhotos = newOrder;
            
            // Render ulang supaya index angka di bawah foto terupdate
            renderPreviews();
            // Update visualisasi utama (Photostrip)
            updatePhotostripVisualization();
        }
    });
}

function removePhoto(index) {
    selectedPhotos.splice(index, 1);
    renderPreviews();
    checkPhotoStatus();
}

function checkPhotoStatus() {
    // Menggunakan optional chaining (?.) untuk mencegah error null
    const quotaEl = document.getElementById('photo-quota');
    const photoCountEl = document.getElementById('photo-count');
    const msg = document.getElementById('upload-msg');
    const btn = document.getElementById('ps-order-button');
    const uploadContainer = msg ? msg.parentElement : null; // Box merah/hijau

    if (!quotaEl) return; // Keluar jika elemen kuota tidak ditemukan

    const quota = parseInt(quotaEl.innerText) || 0;
    const currentCount = selectedPhotos.length;

    // Logika jika kuota terpenuhi
    if (currentCount === quota && quota > 0) {
        if (msg) {
            msg.innerText = "✅ Kuota foto terpenuhi! Silakan lanjut memesan.";
            msg.style.color = "#16a34a"; // Hijau teks
        }
        
        if (uploadContainer) {
            uploadContainer.style.backgroundColor = "#f0fdf4"; // Hijau muda (bg)
            uploadContainer.style.borderColor = "#bbf7d0";     // Hijau border
        }

        if (btn) {
            btn.disabled = false;
            btn.classList.remove('opacity-50', 'cursor-not-allowed');
        }
    } 
    // Logika jika kuota belum terpenuhi
    else {
        if (msg) {
            msg.innerText = `Pilih ${quota - currentCount} foto lagi untuk mengaktifkan tombol pesan.`;
            msg.style.color = "#dc2626"; // Merah teks
        }

        if (uploadContainer) {
            uploadContainer.style.backgroundColor = "#fef2f2"; // Merah muda (bg)
            uploadContainer.style.borderColor = "#fecaca";     // Merah border
        }

        if (btn) {
            btn.disabled = true;
            btn.classList.add('opacity-50', 'cursor-not-allowed');
        }
    }
}

// ==============================================
// KEYCHAIN LOGIC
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

function KeychainShapeHTML(type, photoUrl) {
  const shape = KC_SHAPE_STYLES[type] || KC_SHAPE_STYLES["rectangle"];
  const { fit, scale, xPos, yPos } = kcState.photoLayout;
  
  const content = photoUrl 
    ? `<img src="${photoUrl}" 
            class="absolute transition-transform duration-200 max-w-none"
            style="width: ${scale}%; top: ${yPos}%; left: ${xPos}%; 
                   transform: translate(-${xPos}%, -${yPos}%);
                   transform-origin: center; object-fit: ${fit}; z-index: 10;" />`
    : `<div class="absolute inset-0 flex items-center justify-center bg-[#E5E7EB] text-[#6B7280] font-medium text-lg italic z-10">
            Pilih Foto Anda
       </div>`;

  // Bayangan dipertegas pada area atas untuk efek kedalaman
  const strongTopShadow = `
    box-shadow: 
        0 -15px 30px rgba(0,0,0,0.18), 
        0 15px 40px rgba(0,0,0,0.12), 
        inset 0 2px 8px rgba(255,255,255,0.6);
  `;

  return `
    <div class="relative w-full max-w-[340px] aspect-square flex items-center justify-center p-4 rounded-[32px] shadow-[0_20px_50px_rgba(0,0,0,0.08)] border border-gray-100 mx-auto"
         style="background-color: rgba(163, 163, 163, 1);">
        
        <div class="relative p-6">
            <div class="absolute top-0 right-0 w-6 h-6 bg-[#0B5351] rounded-full z-30 shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)]"></div>

            <div class="relative overflow-hidden flex items-center justify-center border border-white/40" 
                 style="${shape.style} ${strongTopShadow}">
                
                ${content}
                
                <div class="absolute inset-0 z-20 pointer-events-none opacity-25 bg-gradient-to-b from-white/70 via-transparent to-transparent"></div>
            </div>
        </div>
    </div>
  `;
}

function initKeychainButtons() {
    const container = document.getElementById("kc-type-buttons");
    if (!container) return;

    container.innerHTML = KEYCHAIN_TYPES.map((t) => {
        const ratio = t.ratio.split("/");
        // Ambil data stok dari array objek
        const stokObj = window.kcStocks.find(s => s.type_shape.toLowerCase() === t.shape.toLowerCase());
        const count = stokObj ? stokObj.stock_count : 0;
        const isAvailable = count > 0;
        const isActive = kcState.type === t.shape;

        return `
            <button
                type="button"
                onclick="${isAvailable ? `setKeychainType('${t.shape}')` : ''}"
                class="flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all duration-300 min-h-[100px] w-full
                ${!isAvailable ? 'opacity-50 cursor-not-allowed bg-gray-50 border-gray-200' : 
                  (isActive ? 'bg-[#0B5351] text-white border-[#0B5351] shadow-md' : 'bg-white text-[#0B5351] border-[#0B5351]')}"
            >
                <span class="font-bold text-sm leading-tight">${t.name}</span>
                <span class="text-[9px] mb-2 opacity-70">${ratio[0]}x${ratio[1]}mm</span>
                
                <div class="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-tighter
                    ${isAvailable ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}">
                    ${isAvailable ? '● Tersedia' : '✕ Habis'}
                </div>
            </button>
        `;
    }).join("");
}

function setKeychainType(type) {
    kcState.type = type;
    initKeychainButtons(); // Render ulang tombol untuk update warna aktif
    
    // Update judul box visualisasi di sebelah kiri
    const titleEl = document.getElementById("kc-visual-title");
    const selectedType = KEYCHAIN_TYPES.find(t => t.shape === type);
    if (titleEl && selectedType) {
        titleEl.textContent = `Visualisasi Keychain (${selectedType.name})`;
    }

    // PENTING: Panggil fungsi ini agar visualisasi di container kiri muncul!
    if (typeof updateKeychainVisualization === "function") {
        updateKeychainVisualization();
    }
}
window.setKeychainType = setKeychainType;

function handleKCFileChange(input) {
  const kcUploadNote = document.getElementById("kc-upload-note");

  if (input.files.length > 0) {
    const file = input.files[0];
    kcState.photoName = file.name;

    const reader = new FileReader();
    reader.onloadend = () => {
      kcState.photoUrl = reader.result;
      if (kcUploadNote) kcUploadNote.textContent = "Foto sudah terunggah.";
      kcUploadNote.classList.remove("text-red-600");
      kcUploadNote.classList.add("text-green-600"); // Indikasi sukses
      updateKeychainVisualization();
    };
    reader.readAsDataURL(file);
  } else {
    kcState.photoName = "Pilih Foto Anda";
    kcState.photoUrl = null;
    if (kcUploadNote)
      kcUploadNote.textContent = "Wajib mengunggah satu foto untuk pemesanan.";
    kcUploadNote.classList.add("text-red-600");
    kcUploadNote.classList.remove("text-green-600"); // Hapus indikasi sukses
    updateKeychainVisualization();
  }
}
window.handleKCFileChange = handleKCFileChange;

function handleKCFileChange(input) {
    const uploadCard = document.getElementById("kc-upload-card");
    const uploadNote = document.getElementById("kc-upload-note");
    const photoNameDisplay = document.getElementById("kc-photo-name");

    if (input.files && input.files[0]) {
        const file = input.files[0];
        kcState.photoName = file.name;

        const reader = new FileReader();
        reader.onloadend = () => {
            kcState.photoUrl = reader.result;
            updateKeychainVisualization();
            if (uploadCard) {
                uploadCard.style.setProperty("background-color", "#f0fdf4", "important");
                uploadCard.style.setProperty("border-color", "#22c55e", "important");
                uploadCard.style.setProperty("border-width", "2px", "important");
            }

            if (uploadNote) {
                uploadNote.innerHTML = "Foto berhasil diunggah!";
                uploadNote.style.setProperty("color", "#15803d", "important");
            }

            if (photoNameDisplay) {
                photoNameDisplay.textContent = file.name;
            }

            // 4. Aktifkan Tombol Beli
            const btn = document.getElementById("kc-order-button");
            if (btn) {
                btn.disabled = false;
                btn.style.opacity = "1";
                btn.classList.remove("opacity-50", "cursor-not-allowed");
            }
        };
        reader.readAsDataURL(file);
    }
}

function updateKeychainVisualization() {
  const container = document.getElementById("keychain-visualizer-container");
  const title = document.getElementById("kc-visual-title");
  
  if (!container) return;

  const selectedType = KEYCHAIN_TYPES.find((t) => t.shape === kcState.type);
  const typeName = selectedType ? selectedType.name : "Persegi Panjang";

  // Render HTML tanpa parameter rotation
  container.innerHTML = KeychainShapeHTML(kcState.type, kcState.photoUrl);

  if (title) title.textContent = `Visualisasi Keychain (${typeName})`;
  
  // Update display layout control
  const updateLayoutDisplay = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.textContent = `${value}%`;
  };
  updateLayoutDisplay("kc-photo-scale-display", kcState.photoLayout.scale);
  updateLayoutDisplay("kc-photo-xPos-display", kcState.photoLayout.xPos);
  updateLayoutDisplay("kc-photo-yPos-display", kcState.photoLayout.yPos);

  // Update summary (Tanpa baris rotasi)
  const summary = document.getElementById("kc-summary");
  if (summary) {
    summary.innerHTML = `
        <li>Tipe Akrilik: ${typeName}</li>
        <li>Foto Dipilih: ${kcState.photoName}</li>
    `;
  }

  updateKCOrderButtonState();
}
window.updateKeychainVisualization = updateKeychainVisualization;

// ==============================================
// CATALOG PAGES LOGIC
// ==============================================

function initCatalogPages() {
    console.log("initCatalogPages: Berjalan. Merender konten katalog statis (FAQ, Scrapbook, Memories Book).");
    
  // Populate Scrapbook Templates
  const sbContainer = document.getElementById("sb-templates");
  if (sbContainer && sbContainer.children.length > 0) {
        console.log("Konten sudah ada di HTML. Menghentikan render otomatis agar link login tidak rusak.");
        return; 
    }
    
  if (sbContainer) {
      console.log("Scrapbook Container Ditemukan. Merender Template Scrapbook...");
      sbContainer.innerHTML = MOCK_TEMPLATES.scrapbook
        .map(
          (t, index) => `
                    <div class="rounded-xl overflow-hidden shadow-md" style="border: 2px solid var(--accent-color)40;">
                        <img src="${t.img}" alt="${t.name}" class="w-full h-48 object-cover" />
                        <div class="p-4 text-center">
                            <h3 class="text-xl font-semibold primary-text">${t.name}</h3>
                            <p class="text-sm text-gray-600">Tema: ${t.theme}</p>
                            <button
                                data-product-name="Scrapbook Tema ${t.name}"
                                onclick="handleOrder('Scrapbook Tema ${t.name}')"
                                class="mt-3 w-full py-2 font-semibold rounded-lg text-white transition-colors hover:opacity-90 primary-bg"
                                disabled
                            >
                                Login untuk Memesan
                            </button>
                        </div>
                    </div>
                `
        )
        .join("");
  }
  updateAuthUI(currentUser !== null); // Update tombol setelah elemen dibuat
}

function toggleFaq(buttonElement) {
    const answerId = buttonElement.getAttribute('data-answer-id');
    const answer = document.getElementById(answerId);
    const icon = buttonElement.querySelector('span:last-child');

    if (answer && icon) {
        if (answer.classList.contains("hidden")) {
            // Tutup semua FAQ lain (opsional, tapi disarankan)
            document.querySelectorAll('#faq-container .faq-answer-content').forEach(el => {
                if(el.id !== answerId) el.classList.add('hidden');
            });
            document.querySelectorAll('#faq-container .faq-icon').forEach(el => {
                if(el !== icon) el.textContent = '+';
            });
            
            answer.classList.remove("hidden");
            icon.textContent = "-";
        } else {
            answer.classList.add("hidden");
            icon.textContent = "+";
        }
    }
}
window.toggleFaq = toggleFaq;

// ==============================================
// REVIEWS LOGIC (Diubah ke Flask API / Statis)
// ==============================================

async function submitReview(e) {
  e.preventDefault();
  
  const rating = document.getElementById("review-rating").value;
  const message = document.getElementById("review-message").value.trim();

  try {
      const response = await fetch('/api/review', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({ rating, message })
      });

      const result = await response.json();
      if (result.success) {
          alert("Terima kasih atas ulasan Anda!");
          window.location.reload(); // Refresh untuk melihat ulasan baru
      } else {
          alert(result.message);
      }
  } catch (error) {
      console.error("Error:", error);
      alert("Terjadi kesalahan saat mengirim ulasan.");
  }
}

window.submitReview = submitReview;

// setupReviewsListener dan renderReviews dihapus karena membutuhkan Firestore

function getStarRatingHTML(rating) {
  let html = "";

  for (let i = 5; i >= 1; i--) {
    html += `<span class="${
      i <= rating ? "star-filled" : "star-empty"
    }">★</span>`;
  }
  return html;
}
window.getStarRatingHTML = getStarRatingHTML;

// --- GLOBAL INIT ---
function initProductPages() {
    // Cek apakah kita berada di halaman Keychain
    if (document.getElementById("kc-type-buttons")) {
        // Panggil sinkronisasi stok terlebih dahulu
        syncKeychainStock().then(() => {
            initKeychainButtons();
            updateKeychainVisualization();
        });
    }
    
    // Cek apakah kita berada di halaman Photostrip
    // Tambahkan pengecekan elemen spesifik sebelum memanggil fungsinya
    if (document.getElementById("ps-template")) {
        // Sinkronkan kuota foto awal dengan jumlah strip default (misal: 4)
        const initialQuota = psState.numStrips * 1; // Sesuaikan jika 1 strip = 1 foto
        const quotaEl = document.getElementById('photo-quota');
        if (quotaEl) quotaEl.innerText = initialQuota;

        updatePhotostripCustomization();
        initPhotoUploadHandler(); // Aktifkan handler unggah
    }
    
    // Inisialisasi katalog jika elemennya ada
    if (document.getElementById("sb-templates")) {
        initCatalogPages(); 
    }
    
    updateAuthUI(currentUser !== null);
}

/** Fungsi Dropdown Footer Mobile */
function toggleFooterDropdown(contentId, iconId) {
    // Hanya jalankan jika di layar mobile (lebar < 1024px)
    if (window.innerWidth >= 1024) return;

    const content = document.getElementById(contentId);
    const icon = document.getElementById(iconId);

    if (content.classList.contains('hidden')) {
        // Buka dropdown
        content.classList.remove('hidden');
        icon.style.transform = 'rotate(180deg)';
    } else {
        // Tutup dropdown
        content.classList.add('hidden');
        icon.style.transform = 'rotate(0deg)';
    }
}
// Ekspos ke global agar bisa dipanggil di HTML onclick
window.toggleFooterDropdown = toggleFooterDropdown;

function handleOrderClick(productName) {
    // Mengecek apakah tombol logout ada di halaman sebagai tanda sudah login
    const logoutBtn = document.getElementById('logout-button');
    
    if (logoutBtn && !logoutBtn.classList.contains('hidden')) {
        // Jika sudah login, jalankan fungsi pemesanan
        handleOrder(productName);
    } else {
        // Jika belum login, arahkan ke halaman login
        window.location.href = '/login';
    }
}

// Fungsi baru untuk menangani klik tombol pesanan
function handleOrderClick(productName) {
    const logoutBtn = document.getElementById('logout-button');
    if (logoutBtn) {
        handleOrder(productName); // Rekap ke MySQL & buka WA
    } else {
        window.location.href = '/login';
    }
}

// Fungsi untuk mengirim ulasan ke rute /api/review di app.py
async function submitReview(event) {
    event.preventDefault();
    
    const rating = document.getElementById('review-rating').value;
    const message = document.getElementById('review-message').value;

    try {
        const response = await fetch('/api/review', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ rating: parseInt(rating), message: message })
        });

        const result = await response.json();
        if (result.success) {
            alert("Ulasan berhasil dikirim!");
            location.reload(); 
        } else {
            alert("Gagal: " + result.message);
        }
    } catch (error) {
        alert("Terjadi kesalahan koneksi ke server.");
    }
}

async function changeRole(userId, newRole) {
    if(confirm(`Ubah role user ini menjadi ${newRole}?`)) {
        const res = await fetch('/api/admin/update_role', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ user_id: userId, role: newRole })
        });
        const result = await res.json();
        if(result.success) location.reload();
        else alert(result.message);
    }
}

let productCategory = "Photostrip"; 

function openOrderModal(productName, imgPath) {
    const target = document.getElementById('checkout-preview');
    const modal = document.getElementById('orderModal');
    
    if (!target || !modal) return;
    target.innerHTML = ""; 
    window.currentProductName = productName; // Simpan nama produk global

    // --- LOGIKA PRATINJAU SCRAPBOOK (BARU) ---
    if (imgPath) {
        const img = document.createElement('img');
        img.src = imgPath;
        img.className = "max-w-full max-h-[450px] rounded-2xl shadow-xl object-contain border-4 border-white";
        target.appendChild(img);
        target.className = "flex justify-center items-center w-full h-full p-4 bg-gray-50";
        window.currentVisualData = imgPath;
    }

    // --- LOGIKA PHOTOSTRIP ---
    else if (document.getElementById('photostrip-visualizer')) {
        const psSource = document.getElementById('photostrip-visualizer');
        const clonedPS = psSource.cloneNode(true);
        clonedPS.removeAttribute('id');
        target.className = "flex justify-center items-start w-full h-full overflow-y-auto p-2 bg-[#FAF9F6]";
        clonedPS.style.transform = "scale(0.95)"; 
        clonedPS.style.transformOrigin = "top center";
        target.appendChild(clonedPS);
        window.currentVisualData = "photostrip_cloned";
    }
    // --- LOGIKA KEYCHAIN ---
    else if (document.getElementById('keychain-visualizer-container')) {
        const kcSource = document.getElementById('keychain-visualizer-container');
        const clonedKC = kcSource.cloneNode(true);
        clonedKC.removeAttribute('id');
        target.className = "flex justify-center items-center w-full h-full p-4 bg-white";
        const kcFrame = clonedKC.querySelector('.relative');
        if (kcFrame) kcFrame.style.transform = "scale(1)";
        target.appendChild(clonedKC);
        window.currentVisualData = "keychain_cloned";
    }

    modal.classList.remove('hidden');
    calculateShipping(); // Hitung harga berdasarkan pilihan default
}

function closeOrderModal() {
    document.getElementById('orderModal').classList.add('hidden');
}

// HAPUS SEMUA FUNGSI processOrder YANG ADA, GANTI DENGAN SATU FUNGSI INI
async function processOrder(method) {
    const name = document.getElementById('cust-name').value;
    const city = document.getElementById('cust-city').value;
    const address = document.getElementById('cust-address').value;
    const qty = parseInt(document.getElementById('order-qty').value) || 1;

    if (!name || !city || !address) {
        alert("Lengkapi data pengiriman!"); return;
    }

    // --- SNAPSHOT PAKSA GAMBAR DARI MODAL ---
    let finalSnapshot = "";
    const previewContainer = document.getElementById('checkout-preview');
    const imgInPreview = previewContainer ? previewContainer.querySelector('img') : null;
    
    if (imgInPreview && imgInPreview.src) {
        finalSnapshot = imgInPreview.src; // Mengambil data Base64 utuh
    } else if (window.currentVisualData) {
        finalSnapshot = window.currentVisualData; // Fallback jika gambar katalog
    }

    const orderData = {
        product: window.currentProductName || "Produk",
        img_path: finalSnapshot, // MENGIRIM SNAPSHOT KE FLASK
        paper_type: window.currentPaperType || "Standard",
        quantity: qty,
        method: method,
        shipping: "Standar",
        customer: { name, city, address },
        details: document.getElementById('keychain-visualizer-container') ? kcState : psState,
        total_price: window.currentTotalPrice || 0
    };

    try {
        const response = await fetch('/api/order', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(orderData)
        });
        const result = await response.json();
        if (result.success) {
            alert("Pesanan Berhasil! Gambar kustom Anda telah tersimpan.");
            window.location.href = '/riwayat';
        } else {
            alert("Gagal: " + result.message);
        }
    } catch (e) {
        alert("Gagal terhubung ke server.");
    }
}

let baseProductPrice = 25000; // Harga dasar photostrip
let currentShippingFee = 0;

function calculateShipping() {
    // Ambil data input
    const selectedPaper = document.querySelector('input[name="paper-type"]:checked');
    const cityInput = document.getElementById('cust-city');
    const qtyInput = document.getElementById('order-qty');

    if (!selectedPaper || !cityInput || !qtyInput) return;

    const paperPrice = parseInt(selectedPaper.getAttribute('data-price'));
    const qty = parseInt(qtyInput.value) || 1;
    const city = cityInput.value.toLowerCase();

    // LOGIKA ONGKIR BARU
    let shippingFee = 0;
    
    if (city === "") {
        shippingFee = 0;
    } else if (
        city.includes("jogja") || 
        city.includes("yogyakarta") || 
        city.includes("bantul") || 
        city.includes("sleman") || 
        city.includes("kulon progo") || 
        city.includes("gunung kidul") ||
        city.includes("diy", "DIY")
    ) {
        // Area DIY
        shippingFee = 3000;
    } else if (
        city.includes("jawa tengah") || 
        city.includes("jateng") || 
        city.includes("solo") || 
        city.includes("semarang") || 
        city.includes("magelang") || 
        city.includes("klaten") ||
        city.includes("purworejo")
    ) {
        // Luar Jogja (Jawa Tengah)
        shippingFee = 7000;
    } else {
        // Di luar DIY & Jawa Tengah
        shippingFee = 10000;
    }

    // Kalkulasi Total
    const subtotal = paperPrice * qty;
    const total = subtotal + shippingFee;

    // Update Tampilan UI
    const updateText = (id, text) => {
        const el = document.getElementById(id);
        if (el) el.innerText = text;
    };

    updateText('display-paper-name', selectedPaper.value.charAt(0).toUpperCase() + selectedPaper.value.slice(1));
    updateText('qty-text', qty);
    updateText('display-subtotal', "Rp" + subtotal.toLocaleString('id-ID'));
    updateText('display-shipping-fee', "Rp" + shippingFee.toLocaleString('id-ID'));
    updateText('display-city', city || "-");
    updateText('display-total', "Rp" + total.toLocaleString('id-ID'));
    
    // Simpan ke variabel global untuk dikirim ke database
    window.currentTotalPrice = total;
    window.currentPaperType = selectedPaper.value;
}

async function processOrder(method) {
    const name = document.getElementById('cust-name')?.value;
    const city = document.getElementById('cust-city')?.value;
    const address = document.getElementById('cust-address')?.value;
    
    if (!name || !city || !address) {
        alert("Mohon lengkapi data pengiriman!"); return;
    }

    // --- KUNCI 1: SNAPSHOT SESUAI BENTUK FRAME ---
let finalVisual = "";
const previewContainer = document.getElementById('checkout-preview');

if (previewContainer) {
    try {
        const canvas = await html2canvas(previewContainer, {
            useCORS: true,
            scale: 1.5, // Sedikit diturunkan dari 2 ke 1.5 agar ukuran file lebih aman
            backgroundColor: null,
            logging: false
        });
        
        // UBAH BAGIAN INI: Gunakan 'image/jpeg' alih-alih 'image/png'
        // Angka 0.5 (kualitas 50%) hanya bekerja efektif pada format JPEG
        finalVisual = canvas.toDataURL('image/jpeg', 0.5); 
        
    } catch (err) {
        // Jika gagal snapshot, coba ambil src gambar langsung (untuk Scrapbook)
        const imgEl = previewContainer.querySelector('img');
        if (imgEl && imgEl.src.startsWith('data:image')) {
            // Jika gambar terlalu besar, fungsi ini tetap berisiko error packet
            finalVisual = imgEl.src;
        } else {
            finalVisual = "";
        }
    }
}

    // --- KUNCI 2: MENYUSUN SPESIFIKASI DETAIL UNTUK ADMIN ---
    const isKeychain = (window.currentProductName || "").toLowerCase().includes('keychain');
    
    // FORMAT BARU: Menggabungkan kata "Acrylic" dengan tipe bentuk di dalam kurung
    const detailedPaperType = isKeychain 
        ? `Acrylic (${kcState.type})`  // Akan menghasilkan "Acrylic (pointed)", dll.
        : (window.currentPaperType || "Standard");
    const detailSpecs = isKeychain ? {
        type: kcState.type, // 'Circle', 'Love', atau 'Square'
        color: kcState.color,
        font: kcState.font,
        text: kcState.text
    } : psState;

    const orderData = {
        product: window.currentProductName || "Produk",
        img_path: finalVisual,
        paper_type: detailedPaperType,
        quantity: parseInt(document.getElementById('order-qty')?.value) || 1,
        method: method,
        customer: { name, city, address },
        details: detailSpecs, // Mengirim spesifikasi tipe ke database
        total_price: window.currentTotalPrice || 0
    };

    try {
        const response = await fetch('/api/order', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(orderData)
        });
        const result = await response.json();
        if (result.success) {
            alert("Pesanan Berhasil! Spesifikasi & Desain telah tersimpan.");
            window.location.href = '/riwayat';
        } else {
            alert("Gagal: " + result.message);
        }
    } catch (e) { alert("Gagal terhubung ke server."); }
}
window.processOrder = processOrder;

function updateQty(val) {
    const qtyInput = document.getElementById('order-qty');
    if (!qtyInput) return;
    
    let currentQty = parseInt(qtyInput.value) || 1;
    currentQty = Math.max(1, currentQty + val);
    qtyInput.value = currentQty;

    // Update teks kuantitas di ringkasan jika ada
    const qtyText = document.getElementById('qty-text');
    if (qtyText) qtyText.innerText = currentQty;

    calculateShipping();
}
// Ekspos ke window agar bisa dipanggil oleh onclick di HTML
window.updateQty = updateQty;

function initPhotoUploadHandler() {
    const input = document.getElementById('photo-input');
    const area = document.getElementById('upload-area');
    
    if (area && input) {
        area.onclick = () => input.click();
        
        input.onchange = function() {
            const quota = parseInt(document.getElementById('photo-quota')?.innerText) || 4;
            
            if (selectedPhotos.length >= quota) {
                alert("Kuota foto penuh!"); return;
            }

            if (this.files && this.files[0]) {
                const reader = new FileReader();
                reader.onload = e => {
                    // Masukkan ke array global
                    selectedPhotos.push(e.target.result); 
                    renderPreviews(); 
                    checkPhotoStatus(); 
                    // PAKSA RENDER VISUALISASI DI SINI
                    updatePhotostripVisualization(); 
                };
                reader.readAsDataURL(this.files[0]);
            }
        };
    }
}

// Cari fungsi initProductPages di script.js Anda dan sesuaikan:
function initProductPages() {
    // Inisialisasi Keychain
    if (document.getElementById("kc-type-buttons")) {
        syncKeychainStock().then(() => {
            initKeychainButtons();
            updateKeychainVisualization();
        });
    }
    
    // PERBAIKAN PHOTOSTRIP: Pastikan elemen ini terdeteksi
    if (document.getElementById("photostrip-visualizer")) {
        // Inisialisasi handler upload foto
        initPhotoUploadHandler(); 
        
        // Atur kuota awal (default 4 foto sesuai MOCK_TEMPLATES)
        const quotaEl = document.getElementById('photo-quota');
        if (quotaEl) quotaEl.innerText = "4";

        // Render awal (untuk menampilkan slot kosong)
        updatePhotostripCustomization(); 
        renderPreviews(); 
        checkPhotoStatus();
    }
    
    // Inisialisasi Scrapbook
    if (document.getElementById("sb-templates")) {
        initCatalogPages(); 
    }
    
    updateAuthUI(currentUser !== null);
}

// Global variable untuk menyimpan stok
window.kcStocks = {};

// Fungsi untuk memuat stok dari database
async function syncKeychainStock() {
    try {
        const res = await fetch('/api/keychain-stock');
        const data = await res.json();
        if (data.success) {
            // Simpan stok secara global
            window.kcStocks = data.stocks; 
            initKeychainButtons();
            updateKCOrderButtonState();
        }
    } catch (e) { console.error("Gagal sinkron stok:", e); }
}

// Menampilkan sisa stok di bawah setiap tombol pilihan akrilik
function renderStockLabels() {
    KEYCHAIN_TYPES.forEach(type => {
        const btn = document.querySelector(`button[onclick="setKeychainType('${type.shape}')"]`);
        if (btn) {
            // Hapus label stok lama jika ada
            const oldLabel = btn.querySelector('.stock-info');
            if (oldLabel) oldLabel.remove();

            const count = window.kcStocks[type.shape] || 0;
            const label = document.createElement('div');
            label.className = `stock-info text-[10px] mt-1 ${count > 0 ? 'text-gray-500' : 'text-red-500 font-bold'}`;
            label.innerText = count > 0 ? `Tersedia: ${count}` : "Stok Habis";
            btn.appendChild(label);
        }
    });
}

// Fungsi tombol utama Keychain (Ganti fungsi yang lama)
function updateKCOrderButtonState() {
    const btn = document.getElementById("kc-order-button");
    if (!btn) return;

    const currentType = kcState.type;
    const stockAvailable = window.kcStocks[currentType] || 0;

    // Reset Class (Framework style)
    btn.className = "w-full py-3 px-6 text-white font-bold text-lg rounded-2xl shadow-sm transition-all duration-300 flex items-center justify-center border-none";

    if (!currentUser) {
        btn.innerText = "Login untuk Memesan";
        btn.classList.add("bg-[#c47285]", "hover:brightness-90");
        btn.onclick = () => window.location.href = '/login';
        btn.disabled = false;
    } else if (stockAvailable <= 0) {
        btn.innerText = "Maaf, Stok Habis";
        btn.classList.add("bg-gray-400", "cursor-not-allowed");
        btn.onclick = null;
        btn.disabled = true;
    } else if (kcState.photoUrl === null) {
        btn.innerText = "Pesan Sekarang (Unggah Foto)";
        btn.classList.add("bg-[#c47285]", "opacity-50", "cursor-not-allowed");
        btn.onclick = null;
        btn.disabled = true;
    } else {
        btn.innerText = "Beli Sekarang";
        btn.classList.add("bg-green-600", "hover:brightness-90");
        btn.onclick = () => openOrderModal("Keychain") // Membuka modal khusus
        btn.disabled = false;
    }
}

// Modal khusus Keychain (Menyesuaikan rincian harga akrilik)
function openKeychainOrderModal() {
    // 1. Ambil elemen sumber (visualisasi utama) dan target (modal preview)
    const source = document.getElementById('keychain-visualizer-container');
    const target = document.getElementById('checkout-preview');
    
    if (source && target) {
        // 2. Salin seluruh isi HTML visualisasi ke dalam modal pratinjau
        target.innerHTML = source.innerHTML;
        
        // 3. Tambahkan styling agar pratinjau pas di tengah dan proporsional
        target.className = "flex justify-center items-center w-full h-full p-4 overflow-hidden";
        
        // 4. Cari elemen visualisasi di dalam target dan sesuaikan skalanya agar pas di modal
        const keychainFrame = target.querySelector('.relative');
        if (keychainFrame) {
            keychainFrame.style.transform = "scale(0.85)"; // Perkecil sedikit agar tidak terpotong
            keychainFrame.style.transformOrigin = "center";
            keychainFrame.style.margin = "0 auto";
        }
    }

    // 5. Update informasi harga dasar
    window.currentTotalPrice = 5000; 
    const totalDisplay = document.getElementById('display-total');
    if (totalDisplay) totalDisplay.innerText = "Rp5.000";
    
    // 6. Tampilkan Modal Order
    const modal = document.getElementById('orderModal');
    if (modal) {
        modal.classList.remove('hidden');
        // Panggil perhitungan ongkir otomatis saat modal dibuka
        if (typeof calculateShipping === "function") calculateShipping();
    }
}

async function confirmKeychainOrder() {
    const name = document.getElementById('cust-name').value;
    const city = document.getElementById('cust-city').value;
    const address = document.getElementById('cust-address').value;
    const qty = parseInt(document.getElementById('order-qty').value);

    if (!name || !city || !address) {
        alert("Mohon lengkapi Nama, Kota, dan Alamat Pengiriman!");
        return;
    }

    const orderData = {
        product: "Keychain",
        paper_type: `Acrylic (${kcState.type})`,
        quantity: qty,
        customer: { name, city, address },
        details: kcState,
        total_price: window.currentTotalPrice
    };

    try {
        // 1. Simpan Pesanan ke Database
        const response = await fetch('/api/order', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(orderData)
        });

        const result = await response.json();
        
        if (result.success) {
            // 2. KUNCI PERBAIKAN: Kurangi stok di MySQL melalui API
            await updateStockInDatabase(kcState.type, qty);
            
            alert(`Pesanan Berhasil! Stok ${kcState.type} telah berkurang.`);
            window.location.href = '/riwayat';
        }
    } catch (e) {
        console.error("Gagal memproses pesanan & stok:", e);
    }
}

// Fungsi pembantu untuk update stok ke server
async function updateStockInDatabase(shape, quantity) {
    try {
        const res = await fetch('/api/update-stock', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ shape: shape, qty: quantity })
        });
        return await res.json();
    } catch (e) {
        console.error("Gagal sinkronisasi stok ke MySQL:", e);
    }
}

// Tambahkan di dalam script.js untuk merefresh tampilan stok tanpa reload halaman
function refreshStockDisplay() {
    syncKeychainStock().then(() => {
        initKeychainButtons(); // Render ulang tombol dengan angka stok terbaru
        updateKCOrderButtonState(); // Matikan tombol beli jika stok jadi 0
    });
}

// FUNGSI DETAIL MODERN
function viewOrderDetails(id, product, img, name, city, addr, qty, paperType, price) {
    const modal = document.getElementById('orderModal');
    const target = document.getElementById('checkout-preview');
    if (!modal || !target) return;

    // 1. Render Visualisasi (Sisi Kiri)
    target.innerHTML = "";
    if (img && img !== 'None' && img !== "") {
        const imgEl = document.createElement('img');
        imgEl.src = img;
        imgEl.className = "max-w-full max-h-[450px] rounded-xl shadow-lg border-4 border-white object-contain";
        target.appendChild(imgEl);
    } else {
        target.innerHTML = `<p class="text-gray-400 italic text-sm">Visual tidak tersedia</p>`;
    }

    // 2. Isi Rincian Teks (Sisi Kanan)
    const modalTitle = document.getElementById('modal-order-id');
    if (modalTitle) modalTitle.innerText = `Detail Pesanan #${id}`;

    // Memetakan data ke ID elemen teks di modal
    const dataMap = {
        'display-product-name': product,
        'display-product-type': paperType || 'Standard',
        'display-product-qty': qty,
        'display-product-price': `Rp${parseInt(price || 0).toLocaleString('id-ID')}`,
        'display-cust-name': name,
        'display-cust-city': city,
        'display-cust-address': addr
    };

    for (let elementId in dataMap) {
        const el = document.getElementById(elementId);
        if (el) el.innerText = dataMap[elementId];
    }

    modal.classList.remove('hidden');
}

async function processOrder(method) {
    const name = document.getElementById('cust-name')?.value;
    const city = document.getElementById('cust-city')?.value;
    const address = document.getElementById('cust-address')?.value;
    
    if (!name || !city || !address) {
        alert("Mohon lengkapi data pengiriman!"); return;
    }

    // --- KUNCI 1: SNAPSHOT SESUAI BENTUK FRAME ---
    let finalVisual = "";
const previewContainer = document.getElementById('checkout-preview');

if (previewContainer) {
    try {
        const canvas = await html2canvas(previewContainer, {
            useCORS: true,
            scale: 1.5, // Sedikit diturunkan dari 2 ke 1.5 agar ukuran file lebih aman
            backgroundColor: null,
            logging: false
        });
        
        // UBAH BAGIAN INI: Gunakan 'image/jpeg' alih-alih 'image/png'
        // Angka 0.5 (kualitas 50%) hanya bekerja efektif pada format JPEG
        finalVisual = canvas.toDataURL('image/jpeg', 0.5); 
        
    } catch (err) {
        // Jika gagal snapshot, coba ambil src gambar langsung (untuk Scrapbook)
        const imgEl = previewContainer.querySelector('img');
        if (imgEl && imgEl.src.startsWith('data:image')) {
            // Jika gambar terlalu besar, fungsi ini tetap berisiko error packet
            finalVisual = imgEl.src;
        } else {
            finalVisual = "";
        }
    }
}

    // --- KUNCI 2: MENYUSUN SPESIFIKASI DETAIL UNTUK ADMIN ---
    const isKeychain = (window.currentProductName || "").toLowerCase().includes('keychain');
    
    // FORMAT BARU: Menggabungkan kata "Acrylic" dengan tipe bentuk di dalam kurung
    const detailedPaperType = isKeychain 
        ? `Acrylic (${kcState.type})`  // Akan menghasilkan "Acrylic (pointed)", dll.
        : (window.currentPaperType || "Standard");
    const detailSpecs = isKeychain ? {
        type: kcState.type, // 'Circle', 'Love', atau 'Square'
        color: kcState.color,
        font: kcState.font,
        text: kcState.text
    } : psState;

    const orderData = {
        product: window.currentProductName || "Produk",
        img_path: finalVisual,
        paper_type: detailedPaperType,
        quantity: parseInt(document.getElementById('order-qty')?.value) || 1,
        method: method,
        customer: { name, city, address },
        details: detailSpecs, // Mengirim spesifikasi tipe ke database
        total_price: window.currentTotalPrice || 0
    };

    try {
        const response = await fetch('/api/order', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(orderData)
        });
        const result = await response.json();
        if (result.success) {
            alert("Pesanan Berhasil! Spesifikasi & Desain telah tersimpan.");
            window.location.href = '/riwayat';
        } else {
            alert("Gagal: " + result.message);
        }
    } catch (e) { alert("Gagal terhubung ke server."); }
}