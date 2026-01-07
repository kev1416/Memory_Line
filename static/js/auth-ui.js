// ===============================
// AUTH UI (LOGIN & REGISTER)
// ===============================

// Pastikan handleAuthSubmit hanya dideklarasikan SATU KALI
async function handleAuthSubmit(event, mode) {
    event.preventDefault();
    const email = document.getElementById(`${mode}-email`).value;
    const password = document.getElementById(`${mode}-password`).value;
    const name = mode === 'register' ? document.getElementById('register-name').value : null;

    const result = await authSubmit(mode, email, password, name);
    if (result.success) {
        window.location.href = '/';
    } else {
        alert(result.message);
    }
}
window.handleAuthSubmit = handleAuthSubmit;

function updateAuthUI() {
    const bridge = document.getElementById("auth-status-bridge");
    if (!bridge) return;

    const loggedIn = bridge.getAttribute("data-is-logged-in") === "true";
    const name = bridge.getAttribute("data-user-name") || "";

    // Update Navigasi
    const els = {
        greeting: document.getElementById("user-greeting"),
        loginBtn: document.getElementById("login-button"),
        logoutBtn: document.getElementById("logout-button"),
        psBtn: document.getElementById("ps-order-button"),
        kcBtn: document.getElementById("kc-order-button")
    };

    if (loggedIn) {
        if (els.greeting) {
            els.greeting.textContent = `Halo, ${name.split(" ")[0]}!`;
            els.greeting.classList.remove("hidden");
        }
        if (els.loginBtn) els.loginBtn.classList.add("hidden");
        if (els.logoutBtn) els.logoutBtn.classList.remove("hidden");

        // Paksa Update Tombol Katalog yang sudah ada di DOM
        const catalogBtns = document.querySelectorAll('#sb-templates button, #mb-templates button');
        catalogBtns.forEach(btn => {
            btn.textContent = "Beli Sekarang";
            btn.disabled = false;
            btn.classList.remove("opacity-50", "cursor-not-allowed");
            const productName = btn.getAttribute('data-product-name');
            btn.onclick = () => typeof handleOrder === 'function' ? handleOrder(productName) : null;
        });

        // Pastikan Visualisasi Desain tetap dipanggil
        if (typeof renderPhotostrip === "function") renderPhotostrip();
        if (typeof updateKeychainVisual === "function") updateKeychainVisual();
    }
}

// OBSERVER: Mendeteksi jika ada tombol baru yang muncul (saat render-catalog selesai)
const observer = new MutationObserver(() => {
    const bridge = document.getElementById("auth-status-bridge");
    if (bridge && bridge.getAttribute("data-is-logged-in") === "true") {
        updateAuthUI(); 
    }
});

document.addEventListener("DOMContentLoaded", () => {
    updateAuthUI();
    // Mulai mengawasi kontainer katalog
    const containers = document.querySelectorAll('#sb-templates, #mb-templates');
    containers.forEach(c => observer.observe(c, { childList: true, subtree: true }));
});

window.updateAuthUI = updateAuthUI;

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

function handleOrderClick(productName) {
    const logoutBtn = document.getElementById('logout-button');
    
    // Cek apakah tombol logout ada DAN tidak sedang disembunyikan
    if (logoutBtn && !logoutBtn.classList.contains('hidden')) {
        // Jika sudah login, panggil handleOrder (yang ada di api.js)
        if (typeof handleOrder === 'function') {
            handleOrder(productName);
        } else {
            console.error("Fungsi handleOrder tidak ditemukan di api.js");
        }
    } else {
        // Jika belum login, arahkan ke halaman login
        window.location.href = '/login';
    }
}

// Ekspos ke global agar bisa dipanggil tombol di HTML
window.handleOrderClick = handleOrderClick;