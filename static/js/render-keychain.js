function KeychainShapeHTML(type, photoUrl) {
  const shape = KC_SHAPE_STYLES[type] || KC_SHAPE_STYLES["rectangle"];
  const { fit, scale, xPos, yPos } = kcState.photoLayout;
  
  const content = photoUrl 
    ? `<img src="${photoUrl}" 
            class="absolute transition-transform duration-200 max-w-none"
            style="width: ${scale}%; top: ${yPos}%; left: ${xPos}%; 
                   transform: translate(-${xPos}%, -${yPos}%);
                   transform-origin: center; object-fit: ${fit}; z-index: 10;" />`
    : `<div class="absolute inset-0 flex items-center justify-center bg-[#E5E7EB] text-[#6B7280] font-medium text-lg italic z-10">
            Pilih Foto Anda
       </div>`;

  // Bayangan dipertegas pada area atas untuk efek kedalaman
  const strongTopShadow = `
    box-shadow: 
        0 -15px 30px rgba(0,0,0,0.18), 
        0 15px 40px rgba(0,0,0,0.12), 
        inset 0 2px 8px rgba(255,255,255,0.6);
  `;

  return `
    <div class="relative w-full max-w-[340px] aspect-square flex items-center justify-center p-4 rounded-[32px] shadow-[0_20px_50px_rgba(0,0,0,0.08)] border border-gray-100 mx-auto"
         style="background-color: rgba(163, 163, 163, 1);">
        
        <div class="relative p-6">
            <div class="absolute top-0 right-0 w-6 h-6 bg-[#0B5351] rounded-full z-30 shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)]"></div>

            <div class="relative overflow-hidden flex items-center justify-center border border-white/40" 
                 style="${shape.style} ${strongTopShadow}">
                
                ${content}
                
                <div class="absolute inset-0 z-20 pointer-events-none opacity-25 bg-gradient-to-b from-white/70 via-transparent to-transparent"></div>
            </div>
        </div>
    </div>
  `;
}



function updateKeychainVisualization() {
  const container = document.getElementById("keychain-visualizer-container");
  const title = document.getElementById("kc-visual-title");
  
  if (!container) return;

  const selectedType = KEYCHAIN_TYPES.find((t) => t.shape === kcState.type);
  const typeName = selectedType ? selectedType.name : "Persegi Panjang";

  // Render HTML tanpa parameter rotation
  container.innerHTML = KeychainShapeHTML(kcState.type, kcState.photoUrl);

  if (title) title.textContent = `Visualisasi Keychain (${typeName})`;
  
  // Update display layout control
  const updateLayoutDisplay = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.textContent = `${value}%`;
  };
  updateLayoutDisplay("kc-photo-scale-display", kcState.photoLayout.scale);
  updateLayoutDisplay("kc-photo-xPos-display", kcState.photoLayout.xPos);
  updateLayoutDisplay("kc-photo-yPos-display", kcState.photoLayout.yPos);

  // Update summary (Tanpa baris rotasi)
  const summary = document.getElementById("kc-summary");
  if (summary) {
    summary.innerHTML = `
        <li>Tipe Akrilik: ${typeName}</li>
        <li>Foto Dipilih: ${kcState.photoName}</li>
    `;
  }

  updateKCOrderButtonState();
}
window.updateKeychainVisualization = updateKeychainVisualization;
