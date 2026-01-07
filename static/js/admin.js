
async function saveUpdate(orderId) {
    const status = document.getElementById(`status-${orderId}`).value;
    const resi = document.getElementById(`resi-${orderId}`).value;

    try {
        const response = await fetch('/api/admin/update_order', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                order_id: orderId, 
                status: status, 
                resi_number: resi 
            })
        });

        const result = await response.json();
        if (result.success) {
            alert("Pesanan diperbarui!");
            location.reload();
        } else {
            alert("Gagal memperbarui: " + result.message);
        }
    } catch (error) {
        console.error("Error:", error);
        alert("Terjadi kesalahan koneksi.");
    }
}

function filterTable() {
    let input = document.getElementById("adminSearch").value.toUpperCase();
    let rows = document.getElementById("orderTable").getElementsByTagName("tr");
    
    for (let i = 1; i < rows.length; i++) {
        let textContent = rows[i].textContent || rows[i].innerText;
        rows[i].style.display = textContent.toUpperCase().indexOf(input) > -1 ? "" : "none";
    }
}

// Fungsi untuk memindahkan konten tab di Dashboard Admin
function switchAdminTab(tabId) {
    // 1. Sembunyikan semua konten tab admin
    document.querySelectorAll('.admin-tab-content').forEach(content => {
        content.classList.add('hidden');
    });

    // 2. Tampilkan tab yang dipilih
    const targetTab = document.getElementById(tabId);
    if (targetTab) targetTab.classList.remove('hidden');

    // 3. LOGIKA PERPINDAHAN CLASS AKTIF
    document.querySelectorAll('.admin-nav-btn').forEach(btn => {
        btn.classList.remove('active-nav-btn');
    });

    // 4. Tambahkan class aktif ke tombol yang diklik
    if (event && event.currentTarget) {
        event.currentTarget.classList.add('active-nav-btn');
    }
}
window.switchAdminTab = switchAdminTab;

async function updateStockAdmin(type) {
    const countInput = document.getElementById(`input-stok-${type}`);
    const newCount = countInput.value;

    const response = await fetch('/api/admin/update-stock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: type, count: newCount })
    });

    const result = await response.json();
    if (result.success) {
        alert(`Stok ${type} diperbarui!`);
        // Jika admin di halaman kustomisasi, update UI tanpa reload
        if(typeof syncKeychainStock === 'function') syncKeychainStock();
    }
}

window.saveUpdate = saveUpdate;