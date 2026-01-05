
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

// function printThermalResi(order) {
//     const printWindow = window.open('', '_blank');
//     // Pastikan order.cust_json sudah berupa objek, jika masih string lakukan JSON.parse
//     const cust = (typeof order.cust_json === 'string') ? JSON.parse(order.cust_json) : order.cust_json;
    
//     printWindow.document.write(`
//         <html>
//         <head>
//             <style>
//                 @page { size: 100mm 150mm; margin: 0; }
//                 body { font-family: sans-serif; padding: 10px; border: 2px solid black; margin: 5px; }
//                 .header { border-bottom: 2px solid black; padding-bottom: 5px; display: flex; justify-content: space-between; }
//                 .barcode-area { text-align: center; padding: 15px 0; border-bottom: 2px solid black; }
//                 .address { font-size: 13px; border-bottom: 1px solid black; padding: 10px 0; }
//                 .items { width: 100%; border-collapse: collapse; font-size: 11px; margin-top: 10px; }
//                 .items th { border-bottom: 1px solid black; text-align: left; }
//             </style>
//         </head>
//         <body onload="window.print()">
//             <div class="header">
//                 <h2 style="margin:0">MEMORY LINE</h2>
//                 <div style="font-size:12px">${order.shipping_service}</div>
//             </div>
//             <div class="barcode-area">
//                 <div style="width: 80%; height: 50px; background: repeating-linear-gradient(90deg, #000, #000 2px, #fff 2px, #fff 4px); margin: 0 auto;"></div>
//                 <div style="font-weight:bold; margin-top:5px; letter-spacing: 2px;">${order.resi_number || 'N/A'}</div>
//             </div>
//             <div class="address">
//                 <p><strong>Penerima: ${order.customer_name}</strong></p>
//                 <p>${cust.address || ''}, ${cust.city || ''}</p>
//                 <p>Telp: ${cust.phone || '-'}</p>
//             </div>
//             <table class="items">
//                 <thead><tr><th>Produk</th><th>Variasi</th><th>Qty</th></tr></thead>
//                 <tbody>
//                     <tr>
//                         <td>${order.product_name}</td>
//                         <td>${order.paper_type}</td>
//                         <td>${order.quantity}</td>
//                     </tr>
//                 </tbody>
//             </table>
//             <div style="text-align:right; font-weight:bold; margin-top:10px;">Total: Rp${order.total_price.toLocaleString()}</div>
//         </body>
//         </html>
//     `);
//     printWindow.document.close();
// }

// Mengekspos fungsi ke global scope (window) agar bisa dipanggil dari HTML
window.saveUpdate = saveUpdate;
// window.printThermalResi = printThermalResi;