const API_BASE = 'http://localhost:5000/api';

function openAuth(role) {
    const pSide = document.getElementById('pSide');
    const aSide = document.getElementById('aSide');
    const backBtn = document.getElementById('backBtn');

    if (role === 'user') {
        if(aSide) aSide.style.display = 'none';
        if(pSide) { pSide.style.flex = '1'; pSide.style.cursor = 'default'; }
        if(document.getElementById('pContent')) document.getElementById('pContent').style.display = 'none';
        if(document.getElementById('userCard')) document.getElementById('userCard').style.display = 'block';
    } else {
        if(pSide) pSide.style.display = 'none';
        if(aSide) { aSide.style.flex = '1'; aSide.style.cursor = 'default'; }
        if(document.getElementById('aContent')) document.getElementById('aContent').style.display = 'none';
        if(document.getElementById('adminCard')) document.getElementById('adminCard').style.display = 'block';
    }
    if(backBtn) backBtn.style.display = 'block';
}

function resetPortals() {
    location.reload();
}

async function handleFinalAuth(event, portalRole) {
    if (event) event.preventDefault();
    
    const email = portalRole === 'user' ? document.getElementById('uEmail').value : document.getElementById('aEmail').value;
    const password = portalRole === 'user' ? document.getElementById('uPass').value : document.getElementById('aPass').value;

    try {
        const response = await fetch(`${API_BASE}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                email: email.trim(), 
                password: password.trim(),
                isAdminPage: portalRole === 'admin' 
            })
        });
        
        const data = await response.json();

        if (response.ok) {

            if (data.user.role !== portalRole) {
                showToast(`Access Denied: Not authorized for the ${portalRole} portal.`, "error");
                return;
            }

            localStorage.setItem('currentUser', JSON.stringify(data.user));
            showToast("Login successful! Redirecting...", "success");

            setTimeout(() => {
                if (data.user.role === 'admin') {
                    window.location.href = 'admin.html';
                } else {
                    window.location.href = 'index.html';
                }
            }, 1000);

        } else {

            if (response.status === 403 && data.isAdmin) {
                showToast(data.message, "error");

                setTimeout(() => { resetPortals(); openAuth('admin'); }, 2500);
            } else {
                showToast(data.message || "Invalid credentials!", "error");
            }
        }
    } catch (error) {
        console.error("Auth error:", error);
        showToast("Server connection error. Please check backend.", "error");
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