import "./api.js";
import "./auth-ui.js";
import "./state.js";
import "./navigation.js";
import "./photostrip-handler.js";
import "./render-photostrip.js";
import "./event-keychain.js";
import "./render-keychain.js";
import "./render-catalog.js";

let currentUser = null; // Tetap simpan ini untuk simulasi login
let isAuthReady = false; 
let isMobileMenuOpen = false; // Status menu mobile

// --- INIT JAVASCRIPT UTAMA (Load setelah DOM siap) ---
window.onload = function () {
    const authStatusEl = document.getElementById('auth-status');
    const userGreetingEl = document.getElementById('user-greeting');
    
    const isLoggedIn = authStatusEl ? authStatusEl.getAttribute('data-logged-in') === "true" : false;
    const userNameFromServer = userGreetingEl ? userGreetingEl.textContent.trim() : "";

    // Kirim data secara eksplisit ke fungsi updateAuthUI
    if (typeof updateAuthUI === 'function') {
        updateAuthUI(isLoggedIn, userNameFromServer);
    }

    initProductPages(); 
};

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