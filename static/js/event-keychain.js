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
                uploadCard.style.backgroundColor = "#f0fdf4";
                uploadCard.style.borderColor = "#22c55e";
                uploadCard.style.borderWidth = "2px";
            }

            if (uploadNote) {
                uploadNote.textContent = "Foto berhasil diunggah!";
                uploadNote.style.color = "#15803d";
            }

            if (photoNameDisplay) {
                photoNameDisplay.textContent = file.name;
            }

            const btn = document.getElementById("kc-order-button");
            if (btn) {
                btn.disabled = false;
                btn.classList.remove("opacity-50", "cursor-not-allowed");
            }
        };
        reader.readAsDataURL(file);
    }
}
window.handleKCFileChange = handleKCFileChange;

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