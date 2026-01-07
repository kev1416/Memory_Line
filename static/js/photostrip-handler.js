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
  updateFunction();
}
window.updatePhotoLayout = updatePhotoLayout; // Ekspos ke window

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

function removePhoto(index) {
    selectedPhotos.splice(index, 1);
    renderPreviews();
    checkPhotoStatus();
}
window.removePhoto = removePhoto;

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

function updateQty(val) {
    const qtyInput = document.getElementById('order-qty');
    if (!qtyInput) return;
    
    let currentQty = parseInt(qtyInput.value) || 1;
    currentQty = Math.max(1, currentQty + val);
    qtyInput.value = currentQty;

    // Update teks kuantitas di ringkasan jika ada
    const qtyText = document.getElementById('qty-text');
    if (qtyText) qtyText.innerText = currentQty;

    // Panggil kalkulasi ongkir jika fungsinya tersedia
    if (typeof calculateShipping === 'function') {
        calculateShipping();
    }
}
// Ekspos ke global window agar bisa dipanggil onclick di HTML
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