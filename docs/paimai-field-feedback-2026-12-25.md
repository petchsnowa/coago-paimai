# Paimai field feedback – 25 Dec 2026

The owner wants Paimai to remain a genuine seat-sharing service, with
clearer, more colorful screens and safer actions. Coago's homepage and other
services are unchanged. No production or staging deployment is performed here.

## Candidate behavior
- Search stays at /paimai; choose a trip directly, review details and send an
  explicit request. Login never creates a request. Driver posting and passenger
  wanted announcements have their own /paimai/post and /paimai/announcements pages.
  Legacy rich-menu announcement anchors are supported. Search-from-announcement
  keeps the public route/date as validated query parameters.
- GPS: show an entry prerequisite, require fresh browser position before posting,
  requesting, accepting and driver progression to departure. After acceptance,
  both sides can monitor GPS readiness while the page is foregrounded; the watch
  ends on hiding/leaving. No coordinates are stored/transmitted. Cancellation,
  rejection, incident reporting and completion aren't prevented by GPS failure.
  Browser permissions cannot be forced, and the server cannot independently prove
  a phone's GPS is authentic. A real mutual check-in/permission-revocation test and
  a native/background-tracking/privacy decision are still necessary before claims
  of continuous location or both parties being online simultaneously.
- The existing production membership gate requires approved profile (portrait
  and government identity document), and driver's approved valid license plus
  approved registered vehicle/photos and version. Camera capture is explicitly
  required in the user copy for both roles. Staff review is not automated identity
  or liveness verification. Paid AWS liveness is NOT enabled. The existing
  passport-expiry, alternate sign-in and private NAS storage gates remain.
- Pickup/drop-off selector: initial suggestions for Bangkok, Chiang Mai, Mae Hong Son
  (including Pai), with editable text and custom locations elsewhere. Sources:
  https://transport.co.th/home/ (BKS Nov 2026 notices) and
  https://premprachatransports.com/stations/ (named stops only).
  Names are suggestions, no verified coordinates/terminal-access guarantees.
- Color semantics: navy/blue action, amber pending/action needed, green accepted,
  red rejected/error; text remains visible for accessibility.

## Fare policy
Owner enters share per passenger in satang. Cap to the lowest valid, verified
public standard fare for the same station pair and direction, and retain the
existing estimated cost-sharing ceiling. No automatic guessed provincial rate.
Unverified, missing, malformed or expired reference prevents *positive* amounts
on create/update, not free trips; API checks independently of UI.
Production candidate fails closed by default. On nonproduction the feature is
opt-in: VITE_FARE_GUIDE_REQUIRED=true for UI and PAIMAI_FARE_GUIDE_REQUIRED=true
for server. Configure both in a separate synthetic test target. Existing staging
remains unchanged until the approved candidate is deployed.

PAIMAI_FARE_REFERENCES is a JSON array (owner-approved, server-side), entries:
id, originProvince, destinationProvince, pickupPoint, dropoffPoint,
fareSatang, sourceName, sourceUrl (HTTPS), verifiedDate, validThrough (Thai dates).
Use verified named station plus optional meeting-point text; no inferred location
or fare from GPS. For production deploy the candidate reads the GitHub variable
PAIMAI_FARE_REFERENCES if supplied. No real catalog has been seeded. The BKS
Nov 2026 announcement (Bangkok–Chiang Mai 661/771 THB) is an illustration only,
not a confirmed December fare for every dated trip. Pai–Chiang Mai operator
requires a dated search; no current fare was verified. Need confirm fare/class,
record validity and exact direction for each pilot route. Add durable reference
snapshot/admin revision history, exact place IDs and route/map checks before
real money; the present prototype validates against configured names and dates.
No claim that a fare cap itself authorizes commercial passenger transportation.

## Acceptance tests before real signup
- Verify new candidate's full CI, check the phone on two invited accounts in
  external browser and LINE. Confirm denied/revoked GPS, accept/reject/cancel,
  seat return, no repeat request after login and foreground-only watch. Prevent
  GPS from blocking incident assistance. Do not collect real faces/documents
  until secure private NAS and review workflow are verified.
- With synthetic references test below/equal/above, stale/missing, route direction,
  free ride and edit rejection. Owner cannot bypass API cap. Confirm actual fare
  dataset and snapshot before any paid real journey.
- Check mobile layouts, accessible colors/labels and links from Rich Menu.
  Candidate is not a live booking service.

## Local verification – 25 Dec 2026

- Full unit/component suite: 309/309 in 33 files. Lint and typecheck pass.
- Hono upgraded 4.13.17 → 4.13.26; audit reports no known vulnerabilities.
- Web build and Worker dry-run build passed; existing AWS face chunk-size warning.
- Playwright real-browser and DB integration suites remain for GitHub CI. No live deployment or actual identity/position data.
