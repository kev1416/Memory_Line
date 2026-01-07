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