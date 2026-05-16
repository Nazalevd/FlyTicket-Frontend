window.API_BASE = window.API_BASE || 'http://localhost:5000/api';
const API_BASE = window.API_BASE;

const CITIES_81 = [
    "Adana", "Adıyaman", "Afyonkarahisar", "Ağrı", "Amasya", "Ankara", "Antalya", "Artvin", "Aydın", "Balıkesir", "Bilecik", "Bingöl", "Bitlis", "Bolu", "Burdur", "Bursa", "Çanakkale", "Çankırı", "Çorum", "Denizli", "Diyarbakır", "Edirne", "Elazığ", "Erzincan", "Erzurum", "Eskişehir", "Gaziantep", "Giresun", "Gümüşhane", "Hakkari", "Hatay", "Isparta", "Mersin", "İstanbul", "İzmir", "Kars", "Kastamonu", "Kayseri", "Kırklareli", "Kırşehir", "Kocaeli", "Konya", "Kütahya", "Malatya", "Manisa", "Kahramanmaraş", "Mardin", "Muğla", "Muş", "Nevşehir", "Niğde", "Ordu", "Rize", "Sakarya", "Samsun", "Siirt", "Sinop", "Sivas", "Tekirdağ", "Tokat", "Trabzon", "Tunceli", "Şanlıurfa", "Uşak", "Van", "Yozgat", "Zonguldak", "Aksaray", "Bayburt", "Karaman", "Kırıkkale", "Batman", "Şırnak", "Bartın", "Ardahan", "Iğdır", "Yalova", "Karabük", "Kilis", "Osmaniye", "Düzce"
];

let allFlightsData = { active: [], past: [], deleted: [] };
let editingFlightId = null;
let currentFlightTab = 'active';

document.addEventListener('DOMContentLoaded', () => {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    if (!user || user.role !== 'admin') {
        window.location.href = 'admin-login.html';
        return;
    }
    const activeSection = localStorage.getItem('adminActiveSection') || 'dashboard';
    showSection(activeSection);
    populateCities();
});

function showSection(section) {
    document.querySelectorAll('.admin-content').forEach(s => s.style.display = 'none');
    const targetSection = document.getElementById(`${section}Section`);
    if(targetSection) targetSection.style.display = 'block';
    
    const titleEl = document.getElementById('sectionTitle');
    if (titleEl) {
        titleEl.innerText = 
            section === 'dashboard' ? 'System Overview' : 
            section === 'flights' ? 'Flight Management' : 'Bookings';
    }

    document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
    localStorage.setItem('adminActiveSection', section);

    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        if(item.getAttribute('onclick') && item.getAttribute('onclick').includes(`'${section}'`)) {
            item.classList.add('active');
        }
    });

    if(section === 'dashboard') loadDashboardData();
    if(section === 'flights') loadFlights();
    if(section === 'bookings') loadBookings();
}

async function loadDashboardData() {
    try {
        const [fRes, tRes, uRes] = await Promise.all([
            fetch(`${API_BASE}/flights`), 
            fetch(`${API_BASE}/tickets`),
            fetch(`${API_BASE}/admin/stats`)
        ]);
        
        let flights = await fRes.json();
        let tickets = await tRes.json();
        const stats = await uRes.json();

        if (!Array.isArray(flights)) {
            flights = [];
        }
        if (!Array.isArray(tickets)) {
            tickets = [];
        }

        const totalRevenue = tickets.reduce((s, t) => s + (t.pricePaid || 0), 0);
        
        const revEl = document.getElementById('statRevenue');
        const tckEl = document.getElementById('statTickets');
        const flgEl = document.getElementById('statFlights');
        const usrEl = document.getElementById('statUsers');

        if(revEl) revEl.innerText = `₺${totalRevenue.toLocaleString('tr-TR')}`;
        if(tckEl) tckEl.innerText = tickets.length;
        
        if(flgEl) flgEl.innerText = flights.filter(f => !f.isDeleted).length;
        if(usrEl) usrEl.innerText = stats.users || 0;

        const progressRev = document.getElementById('progressRevenue');
        if (progressRev) {
            const revenuePercent = Math.min((totalRevenue / 50000) * 100, 100);
            progressRev.style.width = `${revenuePercent}%`;
        }

        const progressTck = document.getElementById('progressTickets');
        if (progressTck) {
            const ticketTarget = 20; 
            const ticketPercent = Math.min((tickets.length / ticketTarget) * 100, 100);
            progressTck.style.width = `${ticketPercent}%`;
        }

    } catch (e) { 
        console.error("Dashboard error:", e); 
    }
}

async function loadFlights() {
    try {
        const response = await fetch(`${API_BASE}/admin/all-flights`); 
        allFlightsData = await response.json();
        renderFlightTable(currentFlightTab);
    } catch (error) {
        console.error("Flights load error:", error);
        showToast("Failed to sync flights with database.", "error");
    }
}

function renderFlightTable(type) {
    currentFlightTab = type;
    const flights = allFlightsData[type] || [];
    renderFilteredTable(flights, type);
}

function renderFilteredTable(data, type) {
    const list = document.getElementById('activeFlightsList');
    if (!list) return;

    const now = new Date();

    list.innerHTML = data.map(f => {
        const depDate = new Date(f.departure_time);
        const dep = depDate.toLocaleString('tr-TR');
        const arr = new Date(f.arrival_time).toLocaleString('tr-TR');
        
        const isPast = depDate < now;
        const statusBadge = f.isDeleted 
            ? `<span style="background: #fee2e2; color: #ef4444; padding: 4px 8px; border-radius: 6px; font-size: 0.75rem; font-weight: 700; display: inline-block; margin-top: 5px;">TRASHED</span>`
            : isPast 
                ? `<span style="background: #e2e8f0; color: #64748b; padding: 4px 8px; border-radius: 6px; font-size: 0.75rem; font-weight: 700; display: inline-block; margin-top: 5px;">PAST</span>`
                : `<span style="background: #e6f1fb; color: #1a6fb5; padding: 4px 8px; border-radius: 6px; font-size: 0.75rem; font-weight: 700; display: inline-block; margin-top: 5px;">ACTIVE</span>`;

        return `
        <tr style="border-bottom: 1px solid #e2e8f0; transition: background 0.2s;" onmouseover="this.style.backgroundColor='#f8fafc'" onmouseout="this.style.backgroundColor='transparent'">
            <td style="padding: 16px 12px;">
                <strong>${f.from_city} ➔ ${f.to_city}</strong><br>
                <small style="color:#94a3b8">${f.plane_model}</small><br>
                ${statusBadge}
            </td>
            <td style="padding: 16px 12px; font-size: 0.9rem; color: #334155;">
                <strong>D:</strong> ${dep}<br><strong>A:</strong> ${arr}
            </td>
            <td style="padding: 16px 12px; color: #475569;">
                <span style="background: #f1f5f9; padding: 2px 6px; border-radius: 4px; font-size: 0.8rem;">Eco: ${f.economy_seats}</span> 
                <span style="background: #f1f5f9; padding: 2px 6px; border-radius: 4px; font-size: 0.8rem;">Bus: ${f.business_seats}</span>
            </td>
            <td style="padding: 16px 12px; font-weight: 600; color: #1e293b;">
                ₺${f.base_price_economy} / <span style="color: #1a6fb5;">₺${f.base_price_business}</span>
            </td>
            <td style="padding: 16px 12px; text-align: right;">
                <div style="display:inline-flex; gap:8px;">
                    ${type !== 'deleted' ? `
                        <button onclick="openEditModal('${f._id}')" title="Edit" style="background:none; border:none; color:#64748b; cursor:pointer; font-size:1.1rem; padding:4px; transition: 0.2s;" onmouseover="this.style.color='#1a6fb5'" onmouseout="this.style.color='#64748b'">
                            <i class="fa-solid fa-pen-to-square"></i>
                        </button>` : ''
                    }
                    ${type === 'deleted' ? 
                        `<button onclick="restoreFlight('${f._id}')" title="Restore" style="background:none; border:none; color:#10b981; cursor:pointer; font-size:1.1rem; padding:4px;"><i class="fa-solid fa-undo"></i> Restore</button>` : 
                        `<button onclick="deleteFlight('${f._id}')" title="Delete" style="background:none; border:none; color:#94a3b8; cursor:pointer; font-size:1.1rem; padding:4px;" onmouseover="this.style.color='#ef4444'" onmouseout="this.style.color='#94a3b8'">
                            <i class="fa-solid fa-trash-can"></i>
                        </button>`
                    }
                </div>
            </td>
        </tr>`;
    }).join('') || `<tr><td colspan="5" style="text-align:center; padding:40px; color:#94a3b8;">No flights found in this section.</td></tr>`;
}

function filterFlights() {
    const searchText = document.getElementById('adminSearchRoute').value.toLowerCase();
    const planeFilter = document.getElementById('adminFilterPlane').value;
    
    const originalData = allFlightsData[currentFlightTab] || [];
    const filtered = originalData.filter(f => {
        const routeMatch = f.from_city.toLowerCase().includes(searchText) || f.to_city.toLowerCase().includes(searchText);
        const planeMatch = planeFilter === 'all' || f.plane_model === planeFilter;
        return routeMatch && planeMatch;
    });
    renderFilteredTable(filtered, currentFlightTab);
}

function switchFlightTab(type) {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    if (event && event.target) event.target.classList.add('active');
    renderFlightTable(type);
}

async function loadBookings() {
    try {
        const response = await fetch(`${API_BASE}/tickets`);
        const tickets = await response.json();
        const tbody = document.getElementById('allBookingsTableBody');
        
        if(tbody) {
            tbody.innerHTML = tickets.reverse().map(t => {
                const hasFlight = t.flight_id && !t.flight_id.isDeleted;
                
                let routeHTML = "";
                let statusBadgeHTML = "";

                if (hasFlight) {
                    routeHTML = `${t.flight_id.from_city} ➔ ${t.flight_id.to_city}`;
                    statusBadgeHTML = `<span style="background: #e6f1fb; color: #1a6fb5; padding: 4px 8px; border-radius: 6px; font-size: 0.75rem; font-weight: 700;">Confirmed</span>`;
                } else {
                    routeHTML = `<span style="color: #ef4444; font-weight: 700;"><i class="fa-solid fa-triangle-exclamation"></i> Flight Canceled</span>`;
                    statusBadgeHTML = `<span style="background: #fee2e2; color: #ef4444; padding: 4px 8px; border-radius: 6px; font-size: 0.75rem; font-weight: 700; letter-spacing: 0.5px;">REFUND REQ.</span>`;
                }

                return `
                    <tr style="border-bottom: 1px solid #e2e8f0; transition: background 0.2s;" onmouseover="this.style.backgroundColor='#f8fafc'" onmouseout="this.style.backgroundColor='transparent'">
                        <td style="padding: 14px 12px;">
                            <strong>${t.passenger_name} ${t.passenger_surname}</strong><br>
                            <small style="color:#64748b;">${t.passenger_email || ''}</small>
                        </td>
                        <td style="padding: 14px 12px;">
                            ${routeHTML}
                        </td>
                        <td style="padding: 14px 12px; text-transform: capitalize; color: #475569;">
                            ${t.classType || 'economy'}
                        </td>
                        <td style="padding: 14px 12px; font-weight: 600; color: #1e293b;">
                            ₺${(t.pricePaid || 0).toLocaleString('tr-TR')}
                        </td>
                        <td style="padding: 14px 12px; color: #64748b;">
                            ${new Date(t.bookingDate).toLocaleDateString('tr-TR')}
                        </td>
                        <td style="padding: 14px 12px; text-align: right;">
                            ${statusBadgeHTML}
                        </td>
                    </tr>
                `;
            }).join('') || '<tr><td colspan="6" style="text-align:center; padding:30px; color:#94a3b8;">No bookings found.</td></tr>';
        }
    } catch (e) { 
        console.error("Bookings load error:", e); 
    }
}

function populateCities() {
    const sortedCities = [...CITIES_81].sort((a,b) => a.localeCompare(b, 'tr'));
    const options = sortedCities.map(c => `<option value="${c}">${c}</option>`).join('');
    const fFrom = document.getElementById('fFromCity');
    const fTo = document.getElementById('fToCity');
    if(fFrom && fTo) {
        fFrom.innerHTML = options;
        fTo.innerHTML = options;
    }
}

function openFlightModal() { 
    editingFlightId = null;
    const form = document.getElementById('flightForm');
    if (form) form.reset();
    document.querySelector('.modal-title').innerText = "Create New Flight";
    document.getElementById('flightModal').style.display = 'flex'; 
}

function closeFlightModal() { document.getElementById('flightModal').style.display = 'none'; }

async function openEditModal(id) {
    try {
        editingFlightId = id;
        const response = await fetch(`${API_BASE}/flights/${id}`);
        if (!response.ok) throw new Error("Flight details could not be fetched.");
        const flight = await response.json();

        if (flight) {
            document.getElementById('fFromCity').value = flight.from_city;
            document.getElementById('fToCity').value = flight.to_city;
            document.getElementById('fDeparture').value = flight.departure_time.slice(0,16);
            document.getElementById('fArrival').value = flight.arrival_time.slice(0,16);
            document.getElementById('fPriceEco').value = flight.base_price_economy;
            document.getElementById('fPriceBus').value = flight.base_price_business;
            document.getElementById('fPlaneModel').value = flight.plane_model;
            
            document.querySelector('.modal-title').innerText = "Edit Flight";
            document.getElementById('flightModal').style.display = 'flex';
        }
    } catch (error) {
        console.error("Error opening edit modal:", error);
        showToast("Could not load flight data from server.", "error");
    }
}

async function handleFlightSubmit(event) {
    event.preventDefault();
    
    const fromCity = document.getElementById('fFromCity').value;
    const toCity = document.getElementById('fToCity').value;

    if (fromCity === toCity) {
        showToast("Origin and destination cannot be the same!", "error"); 
        return;
    }

    const priceEco = Number(document.getElementById('fPriceEco').value);
    const priceBus = Number(document.getElementById('fPriceBus').value);

    if (priceEco <= 0 || priceBus <= 0) {
        showToast("Ticket prices must be strictly greater than 0 ₺!", "error");
        return;
    }

    if (priceBus <= priceEco) {
        showToast("Business price must be strictly higher than Economy price!", "error");
        return;
    }

    const flightData = {
        from_city: fromCity,
        to_city: toCity,
        departure_time: document.getElementById('fDeparture').value,
        arrival_time: document.getElementById('fArrival').value,
        base_price_economy: priceEco,
        base_price_business: priceBus,
        plane_model: document.getElementById('fPlaneModel').value
    };

    const url = editingFlightId ? `${API_BASE}/flights/${editingFlightId}` : `${API_BASE}/flights`;
    const method = editingFlightId ? 'PUT' : 'POST';

    try {
        const response = await fetch(url, {
            method: method, 
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(flightData)
        });
        
        if (response.ok) { 
            showToast(editingFlightId ? "Flight updated successfully!" : "Flight created successfully!", "success"); 
            closeFlightModal(); 
            loadFlights();
        } else { 
            const result = await response.json();
            showToast(result.message || "Operation failed due to scheduling rules.", "error"); 
        }
    } catch (error) {
        console.error("Flight submit error:", error);
        showToast("Server connection failed!", "error");
    }
}

async function deleteFlight(id) {
    if(!confirm("Are you sure you want to move this flight to trash?")) return;
    try {
        const response = await fetch(`${API_BASE}/flights/${id}`, { method: 'DELETE' });
        if(response.ok) {
            showToast("Flight moved to trash successfully.", "success");
            loadFlights();
        } else {
            showToast("Failed to delete flight.", "error");
        }
    } catch (e) {
        showToast("Connection failed.", "error");
    }
}

async function restoreFlight(id) {
    try {
        const response = await fetch(`${API_BASE}/flights/${id}/restore`, { method: 'PATCH' });
        if(response.ok) {
            showToast("Flight restored back to service.", "success");
            loadFlights();
        } else {
            showToast("Failed to restore flight.", "error");
        }
    } catch (e) {
        showToast("Connection failed.", "error");
    }
}

function handleLogout() {
    localStorage.removeItem('currentUser');
    window.location.href = 'admin-login.html';
}

function showToast(message, type = "success") {
    const oldToast = document.getElementById('adminToastNotification');
    if (oldToast) oldToast.remove();

    const bgColor = type === "success" ? "#1a6fb5" : "#ef4444";
    const icon = type === "success" ? "fa-circle-check" : "fa-circle-exclamation";

    const toastHTML = `
        <div id="adminToastNotification" style="
            position: fixed; top: 20px; right: 20px; background: ${bgColor}; color: white; 
            padding: 16px 24px; border-radius: 12px; box-shadow: 0 10px 25px rgba(0,0,0,0.15); 
            display: flex; align-items: center; gap: 12px; z-index: 99999; font-family: 'Inter', sans-serif;
            font-size: 0.9rem; font-weight: 600; animation: slideInToast 0.3s ease-out;
        ">
            <i class="fa-solid ${icon}" style="font-size: 1.1rem;"></i>
            <span>${message}</span>
        </div>
    `;

    if (!document.getElementById('toastAnimationStyle')) {
        const style = document.createElement('style');
        style.id = 'toastAnimationStyle';
        style.innerHTML = `@keyframes slideInToast { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }`;
        document.head.appendChild(style);
    }

    document.body.insertAdjacentHTML('beforeend', toastHTML);
    setTimeout(() => {
        const toast = document.getElementById('adminToastNotification');
        if (toast) {
            toast.style.transition = "opacity 0.3s ease";
            toast.style.opacity = "0";
            setTimeout(() => toast.remove(), 300);
        }
    }, 3000);
}