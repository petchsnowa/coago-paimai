# Paimai: LINE sign-in continuity (24 Dec 2026)

Candidate only. No deployment, schema or secrets changed. After a guest selects a trip and starts LINE sign-in, the browser keeps only its public trip UUID in same-tab session storage for 15 minutes. On return, fetch current trip details and authenticated request context. Never automatically send a request, accept seats, or collect location. Failed/cancelled sign-in reopens the detail for another deliberate attempt. Missing/full/closed trips show search recovery. A new tab or a browser that denies session storage may require searching again.

Thai/English membership guidance describes existing LINE-only entry and government document requirements; it does not add another login provider, verify international phone ownership or implement passport expiry validation. The non-production account screen warns against real identity documents or face images.

Release gate: run existing CI and new desktop/mobile synthetic browser checks; verify on two invited real mobile LINE accounts with fictional trips. Do not upload real identity documents or make real bookings. A separate change is required for international sign-in without LINE, enforceable passport expiry, and the approved identity/vehicle-document review/storage flow. No production rollout or public signup before those gates.
