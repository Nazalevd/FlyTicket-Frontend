const API_BASE = 'http://localhost:5000/api';
let searchParams = {};
let selectedOutboundFlight = null;

document.addEventListener('DOMContentLoaded', () => {
    const params = new URLSearchParams(window.location.search);
    searchParams = {
        from: params.get('from'),
        to: params.get('to'),
        date: params.get('date'),
        returnDate: params.get('returnDate'),
        trip: params.get('trip') || 'oneway'
    };

    updateRouteDisplay(searchParams.from, searchParams.to, 'outbound');
    
    loadSearchResults(searchParams.from, searchParams.to, searchParams.date);
});

function updateRouteDisplay(from, to, type) {
    const displayRoute = document.getElementById('displayRoute');
    if (!displayRoute) return;

    const label = type === 'outbound' ? 'Select Outbound Flight' : 'Select Return Flight';
    displayRoute.innerHTML = `
        <span style="font-size: 0.85rem; color: #1a6fb5; display: block; margin-bottom: 5px; font-weight: 700; letter-spacing: 0.5px; text-transform: uppercase;">
            ${label}
        </span>
        <span style="font-size: 1.5rem; font-weight: 800; color: #1e293b; text-transform: capitalize;">
            ${from} <i class="fa-solid fa-arrow-right" style="font-size: 1.1rem; margin: 0 8px; color: #94a3b8;"></i> ${to}
        </span>
    `;
}

async function loadSearchResults(from, to, dateStr) {
    const resultsContainer = document.getElementById('flightResultsList');
    if (!resultsContainer) return;

    try {
        const response = await fetch(`${API_BASE}/flights?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&date=${dateStr}&_=${new Date().getTime()}`, {
            method: 'GET',
            headers: {
                'Cache-Control': 'no-cache, no-store, must-revalidate',
                'Pragma': 'no-cache',
                'Expires': '0'
            }
        });

        const flights = await response.json();

        if (!response.ok || !flights || flights.length === 0) {
            resultsContainer.innerHTML = `
                <div style="text-align: center; padding: 60px 20px; animation: fadeIn 0.5s ease;">
                    <div style="font-size: 4rem; color: #cbd5e1; margin-bottom: 20px;">
                        <i class="fa-solid fa-plane-slash"></i>
                    </div>
                    <h3 style="font-size: 1.5rem; font-weight: 800; color: #1e293b; margin-bottom: 10px;">No Flights Found</h3>
                    <p style="color: #64748b; font-size: 0.95rem; max-width: 450px; margin: 0 auto 25px;">
                        We couldn't find any flights scheduled by administration for this route on your selected date.
                    </p>
                    <a href="index.html" class="search-submit-btn" style="text-decoration:none; display:inline-flex; align-items:center; justify-content:center; width:auto; padding: 0 30px;">
                        <i class="fa-solid fa-arrow-left" style="margin-right:8px;"></i> Return to Search
                    </a>
                </div>
            `;
            return;
        }

    resultsContainer.innerHTML = flights.map(f => {
            const depTime = new Date(f.departure_time).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
            const arrTime = new Date(f.arrival_time).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

            return `
            <div class="flight-result-wrapper" style="animation: slideUp 0.4s ease forwards; margin-bottom: 20px;">
                <div class="flight-card-main">
                    <div class="airline-part" style="display:flex; align-items:center; gap:15px;">
                        <div class="airline-logo" style="background:#e6f1fb; color:#1a6fb5; width:45px; height:45px; border-radius:12px; display:flex; align-items:center; justify-content:center; font-size:1.2rem;">
                            <i class="fa-solid fa-plane"></i>
                        </div>
                        <div class="airline-name" style="font-size:1rem; font-weight:700; color:#2e3a4e;">${f.plane_model}</div>
                    </div>
                    
                    <div class="flight-route-part" style="display:flex; align-items:center; gap:40px;">
                        <div class="time-box" style="text-align:center;">
                            <strong style="font-size:1.5rem; color:#0f172a; display:block;">${depTime}</strong>
                            <span style="font-size:0.85rem; color:#64748b; font-weight:600;">${f.from_city}</span>
                        </div>
                        
                        <div class="flight-path" style="display:flex; align-items:center; position:relative; width:100px; justify-content:center; color:#cbd5e1;">
                            <div class="path-line" style="width:100%; height:2px; background:#e2e8f0; position:absolute; z-index:1;"></div>
                            <i class="fa-solid fa-plane" style="font-size:0.9rem; color:#1a6fb5; background:white; padding:0 8px; position:relative; z-index:2;"></i>
                        </div>
                        
                        <div class="time-box" style="text-align:center;">
                            <strong style="font-size:1.5rem; color:#0f172a; display:block;">${arrTime}</strong>
                            <span style="font-size:0.85rem; color:#64748b; font-weight:600;">${f.to_city}</span>
                        </div>
                    </div>
                    
                    <div class="fare-selection-part" style="display:flex; gap:15px;">
                        <div class="fare-column" id="eco-btn-${f._id}" onclick="togglePackages('${f._id}', 'economy', ${f.base_price_economy}, ${f.base_price_business})" style="text-align:center; cursor:pointer; padding:12px 20px; border-radius:12px; border:1px solid #e2e8f0; background:#f8fafc; min-width:110px;">
                            <div style="font-size:0.75rem; font-weight:700; color:#64748b; text-transform:uppercase;">Economy</div>
                            <div style="font-size:1.2rem; font-weight:800; color:#1e293b; margin-top:4px;">₺${f.base_price_economy}</div>
                        </div>
                        <div class="fare-column" id="bus-btn-${f._id}" onclick="togglePackages('${f._id}', 'business', ${f.base_price_economy}, ${f.base_price_business})" style="text-align:center; cursor:pointer; padding:12px 20px; border-radius:12px; border:1px solid #e2e8f0; background:#f8fafc; min-width:110px;">
                            <div style="font-size:0.75rem; font-weight:700; color:#64748b; text-transform:uppercase;">Business</div>
                            <div style="font-size:1.2rem; font-weight:800; color:#1e293b; margin-top:4px;">₺${f.base_price_business}</div>
                        </div>
                    </div>
                </div>
                <div id="drawer-${f._id}" class="packages-drawer" style="display:none;"></div>
            </div>`;
        }).join('');

    } catch (error) {
        console.error("Fetch search error:", error);
        resultsContainer.innerHTML = `<p style="text-align:center; padding:40px; color:#ef4444; font-weight:600;">Server connection lost.</p>`;
    }
}

function togglePackages(flightId, classType, ecoBase = 1, busBase = 2) {
    const drawer = document.getElementById(`drawer-${flightId}`);
    const ecoBtn = document.getElementById(`eco-btn-${flightId}`);
    const busBtn = document.getElementById(`bus-btn-${flightId}`);
    if (!drawer) return;

    if (classType === 'economy') {
        if (ecoBtn) ecoBtn.style.border = "2px solid #1a6fb5";
        if (busBtn) busBtn.style.border = "1px solid #e2e8f0";
    } else {
        if (busBtn) busBtn.style.border = "2px solid #1a6fb5";
        if (ecoBtn) ecoBtn.style.border = "1px solid #e2e8f0";
    }

    if (drawer.style.display === 'block' && drawer.dataset.currentClass === classType) {
        drawer.style.display = 'none';
        if (ecoBtn) ecoBtn.style.border = "1px solid #e2e8f0";
        if (busBtn) busBtn.style.border = "1px solid #e2e8f0";
        return;
    }

    drawer.dataset.currentClass = classType;
    drawer.style.display = 'block';

    const targetPrice = classType === 'economy' ? ecoBase : busBase; 

    drawer.innerHTML = `
        <div class="packages-grid" style="display:grid; grid-template-columns: repeat(3, 1fr); gap:20px; padding:20px; background:#f8fafc; border-radius:0 0 16px 16px; border-top:1px solid #e2e8f0;">
            <div class="package-card" style="background:white; padding:20px; border-radius:12px; border:1px solid #e2e8f0; display:flex; flex-direction:column; justify-content:space-between;">
                <div>
                    <h4 style="margin:0 0 10px 0; font-weight:700; color:#1e293b;">EcoFly</h4>
                    <ul style="list-style:none; padding:0; margin:0 0 15px 0; font-size:0.8rem; color:#64748b;">
                        <li><i class="fa-solid fa-check" style="color:#10b981; margin-right:5px;"></i> 1x8kg Cabin Bag</li>
                        <li style="color:#ef4444;"><i class="fa-solid fa-xmark" style="margin-right:7px;"></i> No Checked Baggage</li>
                    </ul>
                </div>
                <button class="pkg-select-btn" onclick="selectPackage('${flightId}', '${classType}', 'EcoFly', ${targetPrice})" style="width:100%; padding:10px; background:#1a6fb5; color:white; border:none; border-radius:8px; font-weight:700; cursor:pointer;">Select for ₺${targetPrice}</button>
            </div>
            
            <div class="package-card" style="background:white; padding:20px; border-radius:12px; border:1px solid #1a6fb5; position:relative; display:flex; flex-direction:column; justify-content:space-between;">
                <span class="popular-badge" style="position:absolute; top:-10px; left:15px; background:#1a6fb5; color:white; padding:3px 10px; border-radius:20px; font-size:0.65rem; font-weight:700;">POPULAR</span>
                <div>
                    <h4 style="margin:0 0 10px 0; font-weight:700; color:#1e293b;">ExtraFly</h4>
                    <ul style="list-style:none; padding:0; margin:0 0 15px 0; font-size:0.8rem; color:#64748b;">
                        <li><i class="fa-solid fa-check" style="color:#10b981; margin-right:5px;"></i> 1x8kg Cabin Bag</li>
                        <li><i class="fa-solid fa-check" style="color:#10b981; margin-right:5px;"></i> 20kg Checked Baggage</li>
                    </ul>
                </div>
                <button class="pkg-select-btn" onclick="selectPackage('${flightId}', '${classType}', 'ExtraFly', ${targetPrice + 450})" style="width:100%; padding:10px; background:#1a6fb5; color:white; border:none; border-radius:8px; font-weight:700; cursor:pointer;">Select for ₺${targetPrice + 450}</button>
            </div>

            <div class="package-card" style="background:white; padding:20px; border-radius:12px; border:1px solid #e2e8f0; display:flex; flex-direction:column; justify-content:space-between;">
                <div>
                    <h4 style="margin:0 0 10px 0; font-weight:700; color:#1e293b;">PrimeFly</h4>
                    <ul style="list-style:none; padding:0; margin:0 0 15px 0; font-size:0.8rem; color:#64748b;">
                        <li><i class="fa-solid fa-check" style="color:#10b981; margin-right:5px;"></i> 1x8kg Cabin Bag</li>
                        <li><i class="fa-solid fa-check" style="color:#10b981; margin-right:5px;"></i> 30kg Checked Baggage</li>
                        <li><i class="fa-solid fa-check" style="color:#10b981; margin-right:5px;"></i> Free Cancellation</li>
                    </ul>
                </div>
                <button class="pkg-select-btn" onclick="selectPackage('${flightId}', '${classType}', 'PrimeFly', ${targetPrice + 950})" style="width:100%; padding:10px; background:#1a6fb5; color:white; border:none; border-radius:8px; font-weight:700; cursor:pointer;">Select for ₺${targetPrice + 950}</button>
            </div>
        </div>
    `;
}

function selectPackage(flightId, classType, packageName, price) {
    const urlParams = new URLSearchParams(window.location.search);
    const isRoundTrip = urlParams.get('trip') === 'roundtrip';
    const currentStep = urlParams.get('step'); // 'outbound' veya 'return'

    if (isRoundTrip && currentStep !== 'return') {
        // GİDİŞ SEÇİMİ: İlk uçuş seçildi, verileri URL'de saklayarak dönüş sayfasına pasla
        const outboundParams = new URLSearchParams(window.location.search);
        outboundParams.set('outboundFlightId', flightId);
        outboundParams.set('outboundClass', classType);
        outboundParams.set('outboundPackage', packageName);
        outboundParams.set('outboundPrice', price);
        outboundParams.set('step', 'return'); // İkinci adıma geçiş mührü

        // Sayfayı yenilemeden veya yönlendirerek dönüş uçuşlarını listele
        window.location.search = outboundParams.toString();
    } else {
        const finalParams = new URLSearchParams();
        
        if (isRoundTrip) {
            finalParams.set('trip', 'roundtrip');
            finalParams.set('outboundFlightId', urlParams.get('outboundFlightId'));
            finalParams.set('outboundClass', urlParams.get('outboundClass'));
            finalParams.set('outboundPackage', urlParams.get('outboundPackage'));
            finalParams.set('outboundPrice', urlParams.get('outboundPrice'));

            finalParams.set('returnFlightId', flightId);
            finalParams.set('returnClass', classType);
            finalParams.set('returnPackage', packageName);
            finalParams.set('returnPrice', price);
            
            const totalPrice = Number(urlParams.get('outboundPrice')) + Number(price);
            finalParams.set('finalPrice', totalPrice);
        } else {
            finalParams.set('trip', 'oneway');
            finalParams.set('flightId', flightId);
            finalParams.set('classType', classType);
            finalParams.set('package', packageName);
            finalParams.set('finalPrice', price);
        }

        window.location.href = `booking.html?${finalParams.toString()}`;
    }
}