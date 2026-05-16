let bookingData = {};

document.addEventListener('DOMContentLoaded', async () => {
    const urlParams = new URLSearchParams(window.location.search);
    
    const isRoundTrip = urlParams.get('trip') === 'roundtrip';
    const rawPrice = urlParams.get('finalPrice') || urlParams.get('pricePaid') || "0";
    
    bookingData = {
        isRoundTrip: isRoundTrip,
        outboundFlightId: urlParams.get('outboundFlightId') || urlParams.get('flightId'),
        returnFlightId: urlParams.get('returnFlightId'),
        
        outboundCls: urlParams.get('outboundClass') || urlParams.get('classType') || 'economy',
        returnCls: urlParams.get('returnClass') || 'economy',
        
        outboundPkgName: urlParams.get('outboundPackage') || urlParams.get('package') || 'EcoFly',
        returnPkgName: urlParams.get('returnPackage') || 'EcoFly',
        
        basePrice: Number(rawPrice.replace(/[^\d]/g, '')) || 0, 
        serviceFee: 120
    };

    if (!bookingData.outboundFlightId) {
        const backup = JSON.parse(localStorage.getItem('pendingBooking'));
        if (backup) {
            bookingData.outboundFlightId = backup.flightId || backup._id;
            bookingData.outboundCls = backup.classType || backup.cls || 'economy';
            bookingData.outboundPkgName = backup.package || backup.pkgName || 'EcoFly';
            bookingData.basePrice = Number(backup.pricePaid) || 0;
        } else {
            window.location.href = 'index.html';
            return;
        }
    }
    
    const user = JSON.parse(localStorage.getItem('currentUser'));
    
    if (user && document.getElementById('passEmail')) {
        document.getElementById('passEmail').value = user.email || '';
    }

    initBookingUI();
    await loadFlightRoute();
    setupCardFormatting();
    setupPaymentTrigger();
});

function initBookingUI() {
    const pkgNameEl = document.getElementById('selectedPkgName');
    const pkgClassEl = document.getElementById('selectedPkgClass');
    const pkgIconEl = document.getElementById('selectedPkgIcon');

    const mainPkg = bookingData.isRoundTrip ? `${bookingData.outboundPkgName} + ${bookingData.returnPkgName}` : bookingData.outboundPkgName;
    const mainCls = bookingData.outboundCls;

    if (pkgNameEl) pkgNameEl.innerText = mainPkg;
    if (pkgClassEl) pkgClassEl.innerText = `${mainCls.charAt(0).toUpperCase() + mainCls.slice(1)} Class Ticket`;
    
    if (pkgIconEl) {
        if (mainPkg.toLowerCase().includes('eco')) pkgIconEl.className = "fa-solid fa-leaf";
        else if (mainPkg.toLowerCase().includes('extra')) pkgIconEl.className = "fa-solid fa-suitcase";
        else if (mainPkg.toLowerCase().includes('prime')) pkgIconEl.className = "fa-solid fa-star";
        else pkgIconEl.className = "fa-solid fa-crown";
    }

    const summaryPkgType = document.getElementById('summaryPkgType');
    const summaryBasePrice = document.getElementById('summaryBasePrice');
    const summaryServiceFee = document.getElementById('summaryServiceFee');
    const summaryTotalPrice = document.getElementById('summaryTotalPrice');
    
    if (summaryPkgType) summaryPkgType.innerText = bookingData.isRoundTrip ? "Gidiş-Dönüş Paketleri" : bookingData.outboundPkgName;
    if (summaryBasePrice) summaryBasePrice.innerText = `₺${bookingData.basePrice.toLocaleString('tr-TR')}`;
    if (summaryServiceFee) summaryServiceFee.innerText = `₺${bookingData.serviceFee}`;
    
    const finalTotal = bookingData.basePrice + bookingData.serviceFee;
    if (summaryTotalPrice) summaryTotalPrice.innerText = `₺${finalTotal.toLocaleString('tr-TR')}`;
}

async function loadFlightRoute() {
    const summaryRoute = document.getElementById('summaryRoute');
    const displayRoute = document.getElementById('displayRoute'); 

    try {
        const outboundResponse = await fetch(`${API_BASE}/flights/${bookingData.outboundFlightId}`);
        if (!outboundResponse.ok) throw new Error("Outbound flight details error");
        const outboundFlight = await outboundResponse.json();
        
        let routeText = `${outboundFlight.from_city} ➔ ${outboundFlight.to_city}`;
        
        if (bookingData.isRoundTrip && bookingData.returnFlightId) {
            const returnResponse = await fetch(`${API_BASE}/flights/${bookingData.returnFlightId}`);
            if (returnResponse.ok) {
                const returnFlight = await returnResponse.json();
                routeText += ` | Dönüş: ${returnFlight.from_city} ➔ ${returnFlight.to_city}`;
            }
        }
        
        if (summaryRoute) summaryRoute.innerText = routeText;
        if (displayRoute) displayRoute.innerText = routeText;

    } catch (error) {
        console.error("Route binding error:", error);
        if (summaryRoute) summaryRoute.innerText = "Routes Loaded Successfully";
    }
}

function setupCardFormatting() {
    const cardInput = document.getElementById('cardNumber');
    if (!cardInput) return;

    cardInput.addEventListener('input', (e) => {
        let value = e.target.value.replace(/\D/g, '');
        let formatted = value.match(/.{1,4}/g)?.join(' ') || value;
        e.target.value = formatted;
    });
}

function setupPaymentTrigger() {
    const form = document.getElementById('paymentForm') || document.getElementById('bookingForm') || document.querySelector('form');
    if (form) {
        form.addEventListener('submit', (e) => handlePaymentSubmit(e));
    } else {
        const payBtn = document.querySelector('.complete-payment-btn') || document.querySelector('.search-submit-btn');
        if (payBtn) {
            payBtn.addEventListener('click', (e) => handlePaymentSubmit(e));
        }
    }
}

async function handlePaymentSubmit(event) {
    if (event) event.preventDefault();
    
    const payBtn = document.querySelector('.complete-payment-btn') || document.querySelector('.search-submit-btn');
    
    if (payBtn && payBtn.disabled) return; 
    if (payBtn) {
        payBtn.disabled = true;
        payBtn.innerText = "Processing Payment...";
    }
    
    let isValid = true;
    const user = JSON.parse(localStorage.getItem('currentUser'));

    const pName = document.getElementById('passName') || document.getElementById('firstName');
    const pSurname = document.getElementById('passSurname') || document.getElementById('lastName');
    const pEmail = document.getElementById('passEmail') || document.getElementById('passengerEmail');
    const cName = document.getElementById('cardName');
    const cNum = document.getElementById('cardNumber');
    const cExp = document.getElementById('cardExpiry');
    const cCvv = document.getElementById('cardCvv');

    document.querySelectorAll('.booking-input-wrapper').forEach(w => w.classList.remove('invalid-field'));
    document.querySelectorAll('.error-msg').forEach(m => m.style.display = 'none');

    if (!pName || !pName.value.trim()) { showError(pName ? pName.id : 'passName'); isValid = false; }
    if (!pSurname || !pSurname.value.trim()) { showError(pSurname ? pSurname.id : 'passSurname'); isValid = false; }
    if (!pEmail || !pEmail.value.trim() || !pEmail.value.includes('@')) { showError(pEmail ? pEmail.id : 'passEmail'); isValid = false; }
    if (!cName || !cName.value.trim()) { showError('cardName'); isValid = false; }
    
    const cleanNum = cNum ? cNum.value.replace(/\s/g, '') : '';
    if (cleanNum.length < 16) { showError('cardNumber', 'cardNumWrapper'); isValid = false; }
    
    if (!cExp || !cExp.value) { 
        showError('cardExpiry', 'cardExpWrapper'); 
        isValid = false; 
    } else {
        const selectedDate = new Date(cExp.value + "-01");
        const today = new Date();
        if (selectedDate < new Date(today.getFullYear(), today.getMonth(), 1)) {
            showError('cardExpiry', 'cardExpWrapper');
            isValid = false;
        }
    }
    
    if (!cCvv || cCvv.value.length < 3) { showError('cardCvv', 'cardCvvWrapper'); isValid = false; }

    if (!isValid) {
        showToast("Please fix the validation errors on the form.", "error");
        if (payBtn) {
            payBtn.disabled = false;
            payBtn.innerText = "Complete Payment";
        }
        return;
    }

    const requests = [];

    const outboundPayload = {
        flightId: bookingData.outboundFlightId,
        userId: user ? (user._id || user.id) : null,
        name: pName.value.trim(),
        surname: pSurname.value.trim(),
        email: pEmail.value.trim(),
        classType: bookingData.outboundCls,
        pkg: bookingData.outboundPkgName,
        price: bookingData.isRoundTrip ? Math.round((bookingData.basePrice + bookingData.serviceFee) / 2) : (bookingData.basePrice + bookingData.serviceFee)
    };
    requests.push(outboundPayload);

    if (bookingData.isRoundTrip && bookingData.returnFlightId) {
        const returnPayload = {
            flightId: bookingData.returnFlightId,
            userId: user ? (user._id || user.id) : null,
            name: pName.value.trim(),
            surname: pSurname.value.trim(),
            email: pEmail.value.trim(),
            classType: bookingData.returnCls,
            pkg: bookingData.returnPkgName,
            price: Math.round((bookingData.basePrice + bookingData.serviceFee) / 2)
        };
        requests.push(returnPayload);
    }

    try {
        let lastResult = null;
        let pnrs = [];

        for (const payload of requests) {
            const response = await fetch(`${API_BASE}/book`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.message || "Booking failed for one of the flights.");
            }

            const data = await response.json();
            if (data.pnr) pnrs.push(data.pnr);
            lastResult = data;
        }

        showToast(`Payment Successful! PNR Code(s): ${pnrs.join(' & ')}`, "success");
        
        setTimeout(() => {
            window.location.href = user ? 'profile.html' : 'index.html';
        }, 3000);

    } catch (error) {
        console.error("Fetch Error:", error);
        showToast(error.message || "Server connection failed.", "error");
        if (payBtn) { payBtn.disabled = false; payBtn.innerText = "Complete Payment"; }
    }
}

function showError(fieldId, wrapperId = null) {
    const errorEl = document.getElementById(`error-${fieldId}`);
    if (errorEl) errorEl.style.display = 'block';

    if (wrapperId) {
        const target = document.getElementById(wrapperId);
        if (target) target.classList.add('invalid-field');
    } else {
        const inputField = document.getElementById(fieldId);
        if (inputField && inputField.parentElement) {
            inputField.parentElement.classList.add('invalid-field');
        }
    }
}