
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