// ===============================
// REST API - AUTHENTICATION
// ===============================

async function authSubmit(mode, email, password, name = null) {
    try {
        const response = await fetch('/auth_submit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mode, email, password, name })
        });

        if (!response.ok) {
            const errorData = await response.json();
            return { success: false, message: errorData.message };
        }

        return await response.json();
    } catch (error) {
        console.error("Fetch Error:", error);
        return { success: false, message: "Gagal terhubung ke server." };
    }
}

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

async function submitReview(event) {
    event.preventDefault();
    
    const ratingEl = document.getElementById('review-rating');
    const messageEl = document.getElementById('review-message');

    if (!ratingEl || !messageEl) return;

    const rating = parseInt(ratingEl.value);
    const message = messageEl.value.trim();

    try {
        const response = await fetch('/api/review', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ rating, message })
        });

        const result = await response.json();
        if (result.success) {
            alert("Ulasan berhasil dikirim!");
            location.reload(); 
        } else {
            alert("Gagal: " + result.message);
        }
    } catch (error) {
        console.error("Error:", error);
        alert("Terjadi kesalahan koneksi ke server.");
    }
}
window.submitReview = submitReview;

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

/** * SATU-SATUNYA FUNGSI ORDER 
 * Gabungan Kode 2/3 yang sudah dioptimasi
 */
async function processOrder(method) {
    const name = document.getElementById('cust-name')?.value;
    const city = document.getElementById('cust-city')?.value;
    const address = document.getElementById('cust-address')?.value;
    
    if (!name || !city || !address) {
        alert("Mohon lengkapi data pengiriman!"); return;
    }

    let finalVisual = "";
    const previewContainer = document.getElementById('checkout-preview');

    if (previewContainer) {
        try {
            // Mengambil gambar dari apa yang tampil di modal
            const canvas = await html2canvas(previewContainer, {
                useCORS: true,
                scale: 1.5, 
                backgroundColor: null,
                logging: false
            });
            
            // Kompresi JPEG agar database tidak jebol
            finalVisual = canvas.toDataURL('image/jpeg', 0.5); 
            
        } catch (err) {
            const imgEl = previewContainer.querySelector('img');
            if (imgEl && imgEl.src.startsWith('data:image')) {
                finalVisual = imgEl.src;
            } else {
                finalVisual = "";
            }
        }
    }

    const isKeychain = (window.currentProductName || "").toLowerCase().includes('keychain');
    const detailedPaperType = isKeychain 
        ? `Acrylic (${kcState.type})` 
        : (window.currentPaperType || "Standard");

    const orderData = {
        product: window.currentProductName || "Produk",
        img_path: finalVisual,
        paper_type: detailedPaperType,
        quantity: parseInt(document.getElementById('order-qty')?.value) || 1,
        method: method,
        customer: { name, city, address },
        details: isKeychain ? {
            type: kcState.type,
            color: kcState.color,
            font: kcState.font,
            text: kcState.text
        } : psState,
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
    } catch (e) { 
        console.error("Fetch Error:", e);
        alert("Gagal terhubung ke server."); 
    }
}

// Ekspos ke global window
window.processOrder = processOrder;