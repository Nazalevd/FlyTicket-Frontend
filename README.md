# FlyTicket Frontend

Web interface for FlyTicket, a flight search and booking app, written in plain HTML, CSS and JavaScript. It needs [FlyTicket-Backend](https://github.com/Nazalevd/FlyTicket-Backend) to be running.

## Features

- One-way and round-trip flight search
- Economy and business classes with different ticket packages
- Booking form with validation (the payment is simulated)
- Profile page with printable boarding passes and ticket cancellation
- Booking lookup by PNR for guests
- Admin panel for flights, bookings and basic statistics

## Run it locally

1. Start the backend on `http://localhost:5000`.
2. Serve this folder and open it in a browser:

```bash
git clone https://github.com/Nazalevd/FlyTicket-Frontend.git
cd FlyTicket-Frontend
python -m http.server 8080
```

Then go to `http://localhost:8080`.

## Known limitations

This is a learning project. Payments are not real, so do not enter real card details.
