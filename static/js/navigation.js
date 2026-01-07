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