const API_BASE = 'http://localhost:5000/api';

const CITIES_81 = [
    "Adana", "Adıyaman", "Afyonkarahisar", "Ağrı", "Amasya", "Ankara", "Antalya", "Artvin", "Aydın", "Balıkesir", "Bilecik", "Bingöl", "Bitlis", "Bolu", "Burdur", "Bursa", "Çanakkale", "Çankırı", "Çorum", "Denizli", "Diyarbakır", "Edirne", "Elazığ", "Erzincan", "Erzurum", "Eskişehir", "Gaziantep", "Giresun", "Gümüşhane", "Hakkari", "Hatay", "Isparta", "Mersin", "İstanbul", "İzmir", "Kars", "Kastamonu", "Kayseri", "Kırklareli", "Kırşehir", "Kocaeli", "Konya", "Kütahya", "Malatya", "Manisa", "Kahramanmaraş", "Mardin", "Muğla", "Muş", "Nevşehir", "Niğde", "Ordu", "Rize", "Sakarya", "Samsun", "Siirt", "Sinop", "Sivas", "Tekirdağ", "Tokat", "Trabzon", "Tunceli", "Şanlıurfa", "Uşak", "Van", "Yozgat", "Zonguldak", "Aksaray", "Bayburt", "Karaman", "Kırıkkale", "Batman", "Şırnak", "Bartın", "Ardahan", "Iğdır", "Yalova", "Karabük", "Kilis", "Osmaniye", "Düzce"
];

let counts = { adult: 1, child: 0, student: 0 };
let isLoginMode = true;

document.addEventListener('DOMContentLoaded', () => {
    initSmoothLoop();
    populateCities();
    initDate();
    initPopularRoutes();
    updateNavbar();
    setupTripTypeToggle();
    setupManageBooking();
});

function updateNavbar() {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    const navLinks = document.getElementById('mainNavLinks');
    if (!navLinks) return;

    const isProfilePage = window.location.pathname.includes('profile.html');
    
    if (user) {
        navLinks.innerHTML = `
            <div class="nav-links">
                ${isProfilePage 
                    ? `<a href="index.html"><i class="fa-solid fa-plane-up"></i> New Search</a>` 
                    : `<a href="profile.html">My Tickets</a>`
                }
                <button onclick="handleLogout()" class="sign-out-ghost">Sign Out</button>
            </div>`;
    } else {
        navLinks.innerHTML = `<button onclick="openAuthModal()" class="search-submit-btn" style="width:auto; padding:0 25px;">Sign In</button>`;
    }
}

function handleLogout() {
    localStorage.removeItem('currentUser');
    window.location.href = 'index.html';
}

function initSmoothLoop() {
    const v1 = document.getElementById('video1');
    const v2 = document.getElementById('video2');
    if(!v1 || !v2) return;
    let activeVideo = v1; 
    let nextVideo = v2;

    const handleLoop = (current, next) => {
        current.ontimeupdate = function() {
            if (current.duration - current.currentTime < 2) {
                next.currentTime = 0; 
                next.play();
                next.classList.add('active-video'); 
                current.classList.remove('active-video');
                [activeVideo, nextVideo] = [nextVideo, activeVideo];
                current.ontimeupdate = null; 
                handleLoop(activeVideo, nextVideo);
            }
        };
    };
    if (v1.play) v1.play().catch(() => {}); 
    handleLoop(v1, v2);
}

function setupManageBooking() {
    const tabs = document.querySelectorAll('.search-tabs .tab');
    const searchForm = document.querySelector('.search-content');
    const popularSection = document.querySelector('.popular-routes');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            
            if (tab.innerText.includes('Manage Booking')) {
                if (popularSection) popularSection.style.display = 'none';

                searchForm.innerHTML = `
                    <div style="padding: 20px 0; animation: fadeIn 0.4s ease;">
                        <h3 style="margin-bottom:15px; color:var(--primary-slate); font-weight:800;">Find Your Reservation</h3>
                        <div class="search-grid" style="grid-template-columns: 1.1fr 1.1fr 140px; gap: 20px; align-items: flex-end;">
                            <div class="input-box">
                                <label class="field-label">PNR / Ticket Number</label>
                                <div class="input-field"><i class="fa-solid fa-hashtag"></i><input type="text" id="managePnr" placeholder="e.g. 64B2A1"></div>
                            </div>
                            <div class="input-box">
                                <label class="field-label">Passenger Surname</label>
                                <div class="input-field"><i class="fa-solid fa-user"></i><input type="text" id="manageSurname" placeholder="Enter surname"></div>
                            </div>
                            <button type="button" onclick="handleManageBooking()" class="search-submit-btn">Find</button>
                        </div>
                    </div>`;
            } else {
                window.location.reload(); 
            }
        });
    });
}

function setupTripTypeToggle() {
    const tripRadios = document.querySelectorAll('input[name="trip"]');
    const searchGrid = document.querySelector('.search-grid');

    tripRadios.forEach(radio => {
        radio.addEventListener('change', (e) => {
            const isRoundTrip = e.target.value === 'roundtrip';
            const retField = document.getElementById('returnDateField') || document.getElementById('returnDateContainer');
            
            if(retField) retField.style.display = isRoundTrip ? 'flex' : 'none';
            
            if (searchGrid) {
                searchGrid.style.gridTemplateColumns = isRoundTrip 
                    ? "1fr 50px 1fr 2fr 1.2fr 140px" 
                    : "1fr 50px 1fr 1fr 1.2fr 140px";
            }
        });
    });
}

function searchFlights(event) {
    if(event) event.preventDefault();
    const from = document.getElementById('fromCity').value;
    const to = document.getElementById('toCity').value;
    const depDate = document.getElementById('departureDate').value;
    const retDate = document.getElementById('returnDate').value;
    const tripType = document.querySelector('input[name="trip"]:checked').value;
    const passengers = counts.adult + counts.child + counts.student;

    if (from === to) {
        showToast("Origin and destination cannot be the same!", "error");
        return;
    }
    if (!depDate) {
        showToast("Please select a departure date.", "error");
        return;
    }

    const queryParams = new URLSearchParams({ from, to, date: depDate, returnDate: retDate, trip: tripType, passengers });
    window.location.href = `search-results.html?${queryParams.toString()}`;
}

function populateCities() {
    const from = document.getElementById('fromCity');
    const to = document.getElementById('toCity');
    if(!from || !to) return;
    const sortedCities = [...CITIES_81].sort((a,b) => a.localeCompare(b, 'tr'));
    sortedCities.forEach(c => { 
        from.add(new Option(c, c)); 
        to.add(new Option(c, c)); 
    });
    from.value = "İstanbul"; 
    to.value = "Ankara"; 
}

function initPopularRoutes() {
    const routes = [
        { from: "İzmir", to: "İstanbul", price: "1.200", img: "images/istanbul.jpg" },
        { from: "Ankara", to: "Antalya", price: "950", img: "images/antalya.jpg" },
        { from: "İstanbul", to: "Muğla", price: "1.450", img: "images/mugla.jpg" }
    ];
    const container = document.getElementById('popularRoutes');
    if(!container) return;
    container.innerHTML = routes.map(r => `
        <div class="route-card" onclick="quickSearch('${r.from}', '${r.to}')">
            <img src="${r.img}" style="width:100%; height:200px; object-fit:cover;" onerror="this.src='https://via.placeholder.com/600x400?text=${r.to}'">
            <div style="padding: 1.8rem;">
                <p style="font-size:0.65rem; color:var(--text-muted); font-weight:800; text-transform:uppercase; letter-spacing:1px;">One-way from</p>
                <h3 style="margin:8px 0; font-family:var(--heading-font); color:var(--primary-slate); font-weight:800;">${r.from} ➔ ${r.to}</h3>
                <span style="color:#1a6fb5; font-weight:900; font-size:1.3rem;">₺${r.price}</span>
            </div>
        </div>`).join('');
}

function quickSearch(from, to) {
    const fromInput = document.getElementById('fromCity');
    const toInput = document.getElementById('toCity');
    const departureDateInput = document.getElementById('departureDate');
    const searchWidget = document.querySelector('.search-widget-anchored');

    if(fromInput) fromInput.value = from;
    if(toInput) toInput.value = to;
    
    showToast(`Route updated: ${from} to ${to}. Please select your travel date!`, "success");

    if (searchWidget) {
        searchWidget.scrollIntoView({ behavior: 'smooth' });
    }

    if (departureDateInput) {
        setTimeout(() => { departureDateInput.focus(); }, 600);
    }
}

function togglePassengerMenu() {
    const menu = document.getElementById('passengerMenu');
    if(!menu) return;
    menu.style.display = menu.style.display === 'block' ? 'none' : 'block';
}

function changeCount(type, delta) {
    const newVal = counts[type] + delta;
    if (type === 'adult' && newVal < 1) return;
    if (newVal < 0) return;
    counts[type] = newVal;
    const targetElement = document.getElementById(`count-${type}`);
    if (targetElement) targetElement.innerText = newVal;
    updatePassengerSummary();
}

function updatePassengerSummary() {
    const total = counts.adult + counts.child + counts.student;
    const summary = document.getElementById('passengerSummary');
    if(summary) summary.innerText = `${total} passenger${total > 1 ? 's' : ''}`;
}

function initDate() {
    const dep = document.getElementById('departureDate');
    const ret = document.getElementById('returnDate');
    if(dep && ret) {
        const today = new Date().toISOString().split('T')[0];
        dep.value = today; 
        dep.min = today; 
        ret.value = today; 
        ret.min = today;
    }
}

function openAuthModal(mode = 'login') {
    isLoginMode = (mode === 'login');
    const modal = document.getElementById('authModal');
    const title = document.getElementById('modalTitle');
    const form = document.getElementById('loginForm');
    if(!modal) return;
    
    modal.style.display = 'flex';
    title.innerText = isLoginMode ? 'Sign In' : 'Create Account';

    form.innerHTML = isLoginMode ? `
        <input type="email" id="lEmail" placeholder="Email Address" required class="auth-input">
        <input type="password" id="lPass" placeholder="Password" required class="auth-input">
        <button type="submit" class="btn-auth">Sign In</button>
        <p class="auth-switch">Don't have an account? <a href="#" onclick="openAuthModal('register')">Join Now</a></p>
    ` : `
        <input type="text" id="rName" placeholder="Full Name" required class="auth-input">
        <input type="email" id="rEmail" placeholder="Email Address" required class="auth-input">
        <input type="password" id="rPass" placeholder="Create Password" required class="auth-input">
        <button type="submit" class="btn-auth">Create Account</button>
        <p class="auth-switch">Already a member? <a href="#" onclick="openAuthModal('login')">Sign In</a></p>
    `;
    form.onsubmit = (e) => handleAuth(e, isLoginMode ? 'login' : 'register');
}

async function handleAuth(event, type) {
    event.preventDefault();
    const btn = event.target.querySelector('button');
    const originalText = btn.innerText;
    btn.innerText = "Processing...";
    btn.disabled = true;

    let body = (type === 'login') ? 
        { email: document.getElementById('lEmail').value, password: document.getElementById('lPass').value } : 
        { name: document.getElementById('rName').value, email: document.getElementById('rEmail').value, password: document.getElementById('rPass').value };
    
    try {
        const response = await fetch(`${API_BASE}/${type}`, { 
            method: 'POST', 
            headers: { 'Content-Type': 'application/json' }, 
            body: JSON.stringify(body) 
        });
        const res = await response.json();
        if(response.ok) { 
            if(type === 'login') { 
                localStorage.setItem('currentUser', JSON.stringify(res.user)); 
                window.location.reload(); 
            } else { 
                showToast("Account created! Please Sign In.", "success"); 
                openAuthModal('login'); 
            } 
        } else { 
            showToast(res.message, "error"); 
            btn.innerText = originalText;
            btn.disabled = false;
        }
    } catch(e) { 
        showToast("Server error. Please check your backend connection.", "error"); 
        btn.innerText = originalText;
        btn.disabled = false;
    }
}

function closeAuthModal() {
    const modal = document.getElementById('authModal');
    if (modal) modal.style.display = 'none';
}

function closeModalOnOutsideClick(e) { 
    if (e.target.id === 'authModal') closeAuthModal(); 
}

function swapCities() {
    const from = document.getElementById('fromCity');
    const to = document.getElementById('toCity');
    const temp = from.value;
    from.value = to.value;
    to.value = temp;
}

function handleManageBooking(event) {
    if (event) event.preventDefault();

    const oldToast = document.getElementById('globalToastNotification');
    if (oldToast) oldToast.remove();

    const currentForm = document.getElementById('manageBookingForm') || document.querySelector('form');
    const pnrInput = currentForm ? currentForm.querySelector('#managePnr') : document.getElementById('managePnr');
    const surnameInput = currentForm ? currentForm.querySelector('#manageSurname') : document.getElementById('manageSurname');

    if (!pnrInput || !surnameInput) {
        console.error("CRITICAL: Input elements could not be found!");
        showToast("Form elements error. Please refresh.", "error");
        return;
    }

    const rawPnr = pnrInput.value.trim().replace('#', '').replace(/\s/g, '');
    const passengerSurname = surnameInput.value.trim().toLowerCase();

    if (!rawPnr || rawPnr.length < 5) { 
        showToast("Please enter a valid PNR / Ticket Number!", "error");
        return;
    }

    const pnrCode = rawPnr.toUpperCase();
    
    fetch(`${API_BASE}/tickets`)
        .then(res => res.json())
        .then(tickets => {
            const foundTicket = tickets.find(t => {
                const dbPnr = (t.pnr || "").toUpperCase().trim();
                const dbSurname = (t.passenger_surname || t.surname || "").toLowerCase().trim();
                return dbPnr === pnrCode && dbSurname === passengerSurname;
            });

            if (!foundTicket) {
                showToast("No active booking found with this PNR and Surname.", "error");
                return;
            }

            const currentUser = JSON.parse(localStorage.getItem('currentUser'));

            if (currentUser) {
                localStorage.setItem('searchedTicket', JSON.stringify(foundTicket));
                showToast("Reservation Found! Redirecting to dashboard...", "success");
                setTimeout(() => { window.location.href = 'profile.html'; }, 1000);
            } else {
                showGuestTicketModal(foundTicket);
            }
        })
        .catch(err => {
            console.error("Manage booking query error:", err);
            showToast("Connection error. Please try again.", "error");
        });
}

async function showGuestTicketModal(ticket) {
    const oldModal = document.getElementById('guestTicketModal');
    if (oldModal) oldModal.remove();

    let flight = ticket.flight_id;
    
    if (flight && typeof flight === 'string') {
        try {
            const flightRes = await fetch(`${API_BASE}/flights/${flight}`);
            if (flightRes.ok) flight = await flightRes.json();
        } catch (err) {
            console.error("Async flight loading error for guest modal:", err);
        }
    }

    const isFlightValid = flight && typeof flight === 'object' && !flight.isDeleted;

    let modalBodyHTML = "";

    if (isFlightValid) {
        const flightDate = new Date(flight.departure_time).toLocaleDateString('en-US', {
            day: 'numeric', month: 'long', year: 'numeric'
        });

        modalBodyHTML = `
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin-bottom: 20px; text-align:left;">
                <div style="display: flex; justify-content: space-between; margin-bottom: 15px; border-bottom: 1px dashed #cbd5e1; padding-bottom: 10px;">
                    <span style="font-weight: 700; color: #1a6fb5;">PNR: ${ticket.pnr}</span>
                    <span style="color: #64748b;"><i class="fa-solid fa-calendar-days"></i> ${flightDate}</span>
                </div>
                <p style="margin: 5px 0; color: #334155;"><strong>Passenger:</strong> ${ticket.passenger_name} ${ticket.passenger_surname || ''}</p>
                <p style="margin: 5px 0; color: #334155;"><strong>Route:</strong> <span style="color: #0f172a; font-weight: 600;">${flight.from_city} ➔ ${flight.to_city}</span></p>
                <p style="margin: 5px 0; color: #334155;"><strong>Class / Package:</strong> ${ticket.classType.toUpperCase()} - ${ticket.package || ticket.pkg || 'EcoFly'}</p>
                <p style="margin: 5px 0; color: #334155;"><strong>Price Paid:</strong> ₺${(ticket.pricePaid || ticket.price || 0).toLocaleString('tr-TR')}</p>
            </div>
            <button onclick="window.print()" class="search-submit-btn" style="width: 100%; margin-top: 0; background: #1a6fb5; color:white; border:none; padding:12px; border-radius:8px; font-weight:700; cursor:pointer;">
                <i class="fa-solid fa-print"></i> Print Ticket / Boarding Pass
            </button>
            <button onclick="cancelGuestTicket('${ticket._id}')" class="search-submit-btn" style="width: 100%; margin-top: 10px; background: #dc2626; color:white; border:none; padding:12px; border-radius:8px; font-weight:700; cursor:pointer;">
                <i class="fa-solid fa-trash-can"></i> Cancel Reservation
            </button>
        `;
    } else {
        modalBodyHTML = `
            <div style="display: flex; align-items: center; gap: 15px; color: #ef4444; background: #fee2e2; padding: 15px; border-radius: 12px; border: 1px solid #fca5a5; margin-bottom: 20px; text-align: left;">
                <i class="fa-solid fa-triangle-exclamation" style="font-size: 2rem;"></i>
                <div style="text-align: left;">
                    <h4 style="margin: 0; font-weight: 800;">Flight Canceled by Airline</h4>
                    <p style="margin: 4px 0 0 0; font-size: 0.8rem; color: #64748b;">This schedule is no longer operational.</p>
                </div>
            </div>
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin-bottom: 20px; text-align:left;">
                <p style="margin: 5px 0; color: #334155;"><strong>Passenger:</strong> ${ticket.passenger_name} ${ticket.passenger_surname || ''}</p>
                <p style="margin: 5px 0; color: #334155;"><strong>Class / Package:</strong> ${ticket.classType.toUpperCase()}</p>
                <p style="margin: 5px 0; color: #334155;"><strong>Price Paid:</strong> ₺${(ticket.pricePaid || ticket.price || 0).toLocaleString('tr-TR')}</p>
            </div>
            <div style="width: 100%; background: #fee2e2; color: #ef4444; padding: 12px; border-radius: 8px; font-weight: 700; text-align: center; border: 1px solid #fca5a5; letter-spacing: 0.5px;">
                <i class="fa-solid fa-hand-holding-dollar"></i> REFUND IN PROGRESS
            </div>
        `;
    }

    const modalHTML = `
        <div id="guestTicketModal" class="modal" style="display: flex; align-items: center; justify-content: center; background: rgba(15, 23, 42, 0.6); position:fixed; top:0; left:0; width:100%; height:100%; z-index:9999;">
            <div class="modal-content" style="max-width: 600px; width:90%; padding: 30px; border-radius: 16px; position: relative; background: #fff; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.1);">
                <span onclick="document.getElementById('guestTicketModal').remove()" style="position: absolute; top: 15px; right: 20px; font-size: 24px; cursor: pointer; color: #94a3b8;">&times;</span>
                
                <h3 style="margin-bottom: 20px; color: #1e293b; font-family: 'Montserrat', sans-serif; font-weight: 700;">✈️ Ticket Details (Guest Access)</h3>
                
                ${modalBodyHTML}
                
            </div>
        </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHTML);
}

async function cancelGuestTicket(ticketId) {
    const confirmCancel = confirm("Are you sure you want to cancel this flight reservation? This action cannot be undone.");
    if (!confirmCancel) return;

    try {
        const response = await fetch(`${API_BASE}/tickets/${ticketId}`, { method: 'DELETE' });
        const result = await response.json();

        if (response.ok) {
            showToast("Ticket canceled successfully.", "success");
            const modal = document.getElementById('guestTicketModal');
            if (modal) modal.remove();
            setTimeout(() => { window.location.reload(); }, 1000);
        } else {
            showToast("Error: " + result.message, "error");
        }
    } catch (error) {
        console.error("Cancel fetch error:", error);
        showToast("Server connection failed.", "error");
    }
}

function showToast(message, type = "success") {
    const oldToast = document.getElementById('globalToastNotification');
    if (oldToast) oldToast.remove();

    const bgColor = type === "success" ? "#1a6fb5" : "#ef4444";
    const icon = type === "success" ? "fa-circle-check" : "fa-circle-exclamation";

    const toastHTML = `
        <div id="globalToastNotification" style="
            position: fixed; top: 20px; right: 20px; background: ${bgColor}; color: white; 
            padding: 16px 24px; border-radius: 12px; box-shadow: 0 10px 25px rgba(0,0,0,0.15); 
            display: flex; align-items: center; gap: 12px; z-index: 99999; font-family: 'Inter', sans-serif;
            font-size: 0.9rem; font-weight: 600; animation: slideInToast 0.3s ease-out;
        ">
            <i class="fa-solid ${icon}" style="font-size: 1.1rem;"></i>
            <span>${message}</span>
        </div>
    `;

    if (!document.getElementById('globalToastStyle')) {
        const style = document.createElement('style');
        style.id = 'globalToastStyle';
        style.innerHTML = `@keyframes slideInToast { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }`;
        document.head.appendChild(style);
    }

    document.body.insertAdjacentHTML('beforeend', toastHTML);
    setTimeout(() => {
        const toast = document.getElementById('globalToastNotification');
        if (toast) {
            toast.style.transition = "opacity 0.3s ease";
            toast.style.opacity = "0";
            setTimeout(() => toast.remove(), 300);
        }
    }, 3000);
}