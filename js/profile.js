const API_BASE = 'http://localhost:5000/api';

document.addEventListener('DOMContentLoaded', () => {
    initProfile();
});

async function initProfile() {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    
    if (!user) {
        window.location.href = 'index.html';
        return;
    }

    const welcomeEl = document.getElementById('welcomeMessage');
    if (welcomeEl) {
        const firstName = user.name ? user.name.split(' ')[0] : 'Traveler';
        welcomeEl.innerText = `Welcome, ${firstName}`;
    }

    const userId = user._id || user.id;
    await loadUserTickets(userId);
}

async function loadUserTickets(userId) {
    const listContainer = document.getElementById('ticketsList');
    if (!listContainer) return;

    listContainer.innerHTML = `
        <div style="text-align:center; padding: 3rem;">
            <i class="fa-solid fa-circle-notch fa-spin" style="font-size:2rem; color:#1a6fb5;"></i>
            <p style="margin-top:10px; color:#64748b;">Syncing your flights...</p>
        </div>`;

    try {
        // Doğrudan biletleri çekip kullanıcının kimliğine göre (user_id) süzüyoruz
        const response = await fetch(`${API_BASE}/tickets`);
        
        if (!response.ok) throw new Error("Flights could not be fetched");
        
        const allTickets = await response.json();
        
        // Sadece giriş yapmış olan kullanıcının biletlerini filtrele
        const userTickets = allTickets.filter(t => {
            const dbUserId = t.user_id && typeof t.user_id === 'object' ? t.user_id._id : t.user_id;
            return dbUserId === userId;
        });
        
        renderBoardingPasses(userTickets);
    } catch (error) {
        console.error("Error loading tickets:", error);
        listContainer.innerHTML = `
            <div class="empty-tickets" style="text-align:center; padding: 4rem;">
                <i class="fa-solid fa-triangle-exclamation" style="font-size:3rem; color:#ef4444; margin-bottom:1rem;"></i>
                <h3>Connection Error</h3>
                <p>We couldn't reach the database. Please make sure the server is running.</p>
            </div>`;
    }
}

async function renderBoardingPasses(tickets) {
    const container = document.getElementById('ticketsList');
    if (!container) return;
    
    if (!tickets || tickets.length === 0) {
        container.innerHTML = `
            <div class="empty-tickets" style="text-align:center; padding: 4rem; background:white; border-radius:16px;">
                <i class="fa-solid fa-plane-circle-exclamation" style="font-size:3rem; color:#cbd5e1; margin-bottom:1rem;"></i>
                <h3>No Tickets Found</h3>
                <p style="color:#64748b;">You don't have any upcoming flights yet. Ready for a new adventure?</p>
                <a href="index.html" class="btn-add" style="display:inline-block; margin-top:1.5rem; text-decoration:none; padding:10px 25px; background:#1a6fb5; color:white; border-radius:8px; font-weight:700;">Book a Flight</a>
            </div>`;
        return;
    }

    container.innerHTML = '';
    const sortedTickets = [...tickets].reverse();

    for (const ticket of sortedTickets) {
        let flight = ticket.flight_id;
        
        // Eğer flight_id mongoose popülasyonu ile gelmediyse, detayını asenkron çekiyoruz
        if (flight && typeof flight === 'string') {
            try {
                const flightRes = await fetch(`${API_BASE}/flights/${flight}`);
                if (flightRes.ok) {
                    flight = await flightRes.json();
                }
            } catch (fErr) {
                console.error("Flight details async loading error:", fErr);
            }
        }

        const isFlightValid = flight && typeof flight === 'object' && !flight.isDeleted;

        let depTime = "---";
        let depDate = "Flight Canceled";
        let arrivalTime = "---";
        let routeHTML = "";
        let actionButtonsHTML = "";

        if (isFlightValid) {
            depTime = flight.departure_time ? new Date(flight.departure_time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : '20:28';
            depDate = flight.departure_time ? new Date(flight.departure_time).toLocaleDateString('tr-TR', {day: 'numeric', month: 'long', year: 'numeric'}) : '17 Mayıs 2026';
            arrivalTime = flight.arrival_time ? new Date(flight.arrival_time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : '21:28';

            routeHTML = `
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div style="text-align: left;">
                        <h3 style="margin:0; font-size: 1.8rem; font-weight: 800; color: #1e293b;">${flight.from_city}</h3>
                        <p style="margin:5px 0 0 0; color: #1a6fb5; font-weight: 700; font-size: 0.9rem;">${depTime}</p>
                    </div>
                    <div style="flex: 1; display: flex; flex-direction: column; align-items: center; position: relative; margin: 0 2rem;">
                        <div style="width: 100%; height: 2px; background: #e2e8f0; position: relative;">
                            <i class="fa-solid fa-plane" style="position: absolute; top: -10px; left: 45%; color: #cbd5e1; font-size: 1.2rem;"></i>
                        </div>
                        <span style="font-size: 0.65rem; color: #94a3b8; font-weight: 700; margin-top: 10px; letter-spacing: 1px;">NON-STOP</span>
                    </div>
                    <div style="text-align: right;">
                        <h3 style="margin:0; font-size: 1.8rem; font-weight: 800; color: #1e293b;">${flight.to_city}</h3>
                        <p style="color: #64748b; font-size: 0.8rem; margin: 5px 0 0 0;">
                            <i class="fa-solid fa-plane-up"></i> ${flight.plane_model || flight.airplane_model || 'Airbus A320'} · 
                            <i class="fa-solid fa-clock"></i> Arriving ${arrivalTime}
                        </p>
                    </div>
                </div>`;

            actionButtonsHTML = `
                <button onclick="window.print()" class="view-pass-btn" style="width: 100%; background: #1e293b; color: white; border: none; padding: 10px; border-radius: 8px; font-size: 0.75rem; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; transition: background 0.2s;">
                    <i class="fa-solid fa-file-pdf"></i> View Pass
                </button>
                <button onclick="cancelUserTicket('${ticket._id}')" style="width: 100%; background: #ef4444; color: white; border: none; padding: 10px; border-radius: 8px; font-size: 0.75rem; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; transition: background 0.2s;">
                    <i class="fa-solid fa-trash-can"></i> Cancel Flight
                </button>`;
        } else {
            routeHTML = `
                <div style="display: flex; align-items: center; gap: 20px; color: #ef4444; padding: 10px 0;">
                    <i class="fa-solid fa-triangle-exclamation" style="font-size: 2.5rem;"></i>
                    <div style="text-align: left;">
                        <h3 style="margin: 0; font-size: 1.4rem; font-weight: 800;">Flight Canceled by Airline</h3>
                        <p style="margin: 5px 0 0 0; color: #64748b; font-size: 0.85rem;">This schedule is no longer operational. Please claim your refund.</p>
                    </div>
                </div>`;

            actionButtonsHTML = `
                <div style="width: 100%; background: #fee2e2; color: #ef4444; padding: 10px; border-radius: 8px; font-size: 0.75rem; font-weight: 700; text-align: center; border: 1px solid #fca5a5;">
                    <i class="fa-solid fa-hand-holding-dollar"></i> REFUND IN PROGRESS
                </div>`;
        }

        container.innerHTML += `
        <div class="ticket-card" style="display: flex; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 15px rgba(0,0,0,0.05); margin-bottom: 25px; position: relative; border: 1px solid #e2e8f0;">
            
            <div style="padding: 25px; flex: 1; display: flex; flex-direction: column; justify-content: center;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                    <span style="background: ${isFlightValid ? '#e6f1fb' : '#fee2e2'}; color: ${isFlightValid ? '#1a6fb5' : '#ef4444'}; padding: 5px 15px; border-radius: 20px; font-size: 0.75rem; font-weight: 800; letter-spacing: 1px;">
                        PNR: ${ticket.pnr || 'PNR-ERR'}
                    </span>
                    <span style="color: #94a3b8; font-size: 0.75rem; font-weight: 600;">
                        <i class="fa-solid fa-calendar-check" style="margin-right:5px;"></i> ${depDate}
                    </span>
                </div>
                
                ${routeHTML}
            </div>
            
            <div style="background: #f8fafc; padding: 25px; border-left: 2px dashed #e2e8f0; width: 240px; display: flex; flex-direction: column; justify-content: space-between; align-items: center; position: relative;">
                <div style="position: absolute; top: -10px; left: -10px; width: 20px; height: 20px; background: #f1f5f9; border-radius: 50%;"></div>
                <div style="position: absolute; bottom: -10px; left: -10px; width: 20px; height: 20px; background: #f1f5f9; border-radius: 50%;"></div>

                <div style="text-align: center; width: 100%;">
                    <p style="margin: 0 0 5px 0; font-size: 0.65rem; color: #94a3b8; text-transform: uppercase; font-weight: 700; letter-spacing: 1px;">Passenger</p>
                    <h4 style="margin: 0; color: #1e293b; font-weight: 800; font-size: 0.95rem;">
                        ${ticket.passenger_name} ${ticket.passenger_surname || ''}
                    </h4>
                </div>

                <div style="width: 100%; text-align: center; margin-top: 5px;">
                    <div style="display: inline-block; padding: 4px 15px; background: ${ticket.classType === 'business' ? '#f59e0b' : '#1a6fb5'}; color: white; border-radius: 20px; font-size: 0.7rem; font-weight: 700; text-transform: capitalize;">
                        ${ticket.classType || 'economy'}
                    </div>
                </div>

                <div style="text-align: center; width: 100%; padding-top: 10px; border-top: 1px solid #e2e8f0; margin-top: 5px;">
                    <span style="font-weight: 900; color: #1e293b; font-size: 1.2rem;">₺${(ticket.pricePaid || ticket.price || 0).toLocaleString('tr-TR')}</span>
                </div>

                <div style="width: 100%; display: flex; flex-direction: column; gap: 8px; margin-top: 5px;">
                    ${actionButtonsHTML}
                </div>
                
            </div>
        </div>`;
    }
}

async function cancelUserTicket(ticketId) {
    const confirmCancel = confirm("Are you sure you want to cancel this flight ticket? This action cannot be undone and your seat will be released.");
    if (!confirmCancel) return;

    try {
        const response = await fetch(`${API_BASE}/tickets/${ticketId}`, { method: 'DELETE' });
        const result = await response.json();

        if (response.ok) {
            showToast("Ticket canceled successfully. Seat released.", "success");
            setTimeout(() => { window.location.reload(); }, 1200);
        } else {
            showToast("Error: " + result.message, "error");
        }
    } catch (error) {
        console.error("User ticket cancel error:", error);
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