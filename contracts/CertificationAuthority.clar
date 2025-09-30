(define-constant ERR-NOT-AUTHORIZED u100)
(define-constant ERR-INVALID-PRODUCT-ID u101)
(define-constant ERR-INVALID-MATERIAL-HASH u102)
(define-constant ERR-INVALID-MANUFACTURING-HASH u103)
(define-constant ERR-INVALID-CERTIFIER u104)
(define-constant ERR-CERTIFICATE-ALREADY-ISSUED u105)
(define-constant ERR-CERTIFICATE-NOT-FOUND u106)
(define-constant ERR-INVALID-TIMESTAMP u107)
(define-constant ERR-CERTIFIER-NOT-VERIFIED u108)
(define-constant ERR-INVALID-STATUS u109)
(define-constant ERR-INVALID-EXPIRY u110)
(define-constant ERR-INVALID-SUSTAINABILITY-SCORE u111)
(define-constant ERR-INVALID-CATEGORY u112)
(define-constant ERR-INVALID-LOCATION u113)
(define-constant ERR-INVALID-CURRENCY u114)
(define-constant ERR-MAX-CERTIFIERS-EXCEEDED u115)
(define-constant ERR-INVALID-UPDATE-PARAM u116)
(define-constant ERR-UPDATE-NOT-ALLOWED u117)
(define-constant ERR-INVALID-GRACE-PERIOD u118)
(define-constant ERR-INVALID-INTEREST-RATE u119)
(define-constant ERR-INVALID-PENALTY u120)
(define-constant ERR-INVALID-VOTING-THRESHOLD u121)
(define-constant ERR-AUTHORITY-NOT-SET u122)
(define-constant ERR-INVALID-MAX_CERTIFICATES u123)
(define-constant ERR-INVALID-MIN_SCORE u124)
(define-constant ERR-INVALID-MAX_SCORE u125)
(define-constant ERR-INVALID-RENEWAL_PERIOD u126)
(define-constant ERR-INVALID-REVOKE_REASON u127)
(define-constant ERR-ALREADY-REVOKED u128)
(define-constant ERR-NOT-REVOKED u129)
(define-constant ERR-INVALID-AUDIT_LOG u130)

(define-data-var next-certificate-id uint u0)
(define-data-var max-certifiers uint u500)
(define-data-var certification-fee uint u500)
(define-data-var authority-contract (optional principal) none)
(define-data-var max-certificates uint u10000)
(define-data-var min-sustainability-score uint u50)
(define-data-var max-sustainability-score uint u100)
(define-data-var renewal-period uint u365)

(define-map certifiers principal { verified: bool, timestamp: uint, score: uint })
(define-map certificates
  uint
  {
    product-id: uint,
    material-hash: (buff 32),
    manufacturing-hash: (buff 32),
    certifier: principal,
    timestamp: uint,
    expiry: uint,
    status: bool,
    sustainability-score: uint,
    category: (string-utf8 50),
    location: (string-utf8 100),
    currency: (string-utf8 20),
    grace-period: uint,
    interest-rate: uint,
    penalty: uint
  }
)
(define-map certificate-revocations uint { reason: (string-utf8 200), timestamp: uint, revoker: principal })
(define-map certificate-updates
  uint
  {
    update-score: uint,
    update-expiry: uint,
    update-timestamp: uint,
    updater: principal
  }
)
(define-map audit-logs uint (list 100 { action: (string-utf8 50), timestamp: uint, actor: principal }))

(define-read-only (get-certificate (id uint))
  (map-get? certificates id)
)

(define-read-only (get-certificate-revocation (id uint))
  (map-get? certificate-revocations id)
)

(define-read-only (get-certificate-updates (id uint))
  (map-get? certificate-updates id)
)

(define-read-only (get-audit-log (id uint))
  (map-get? audit-logs id)
)

(define-read-only (is-certifier-verified (certifier principal))
  (match (map-get? certifiers certifier)
    c (get verified c)
    false
  )
)

(define-private (validate-product-id (id uint))
  (if (> id u0)
      (ok true)
      (err ERR-INVALID-PRODUCT-ID))
)

(define-private (validate-hash (h (buff 32)))
  (if (is-eq (len h) u32)
      (ok true)
      (err ERR-INVALID-MATERIAL-HASH))
)

(define-private (validate-certifier (c principal))
  (if (is-certifier-verified c)
      (ok true)
      (err ERR-CERTIFIER-NOT-VERIFIED))
)

(define-private (validate-timestamp (ts uint))
  (if (>= ts block-height)
      (ok true)
      (err ERR-INVALID-TIMESTAMP))
)

(define-private (validate-expiry (exp uint))
  (if (> exp block-height)
      (ok true)
      (err ERR-INVALID-EXPIRY))
)

(define-private (validate-sustainability-score (score uint))
  (let ((min (var-get min-sustainability-score)) (max (var-get max-sustainability-score)))
    (if (and (>= score min) (<= score max))
        (ok true)
        (err ERR-INVALID-SUSTAINABILITY-SCORE))
  )
)

(define-private (validate-category (cat (string-utf8 50)))
  (if (or (is-eq cat "clothing") (is-eq cat "furniture") (is-eq cat "electronics"))
      (ok true)
      (err ERR-INVALID-CATEGORY))
)

(define-private (validate-location (loc (string-utf8 100)))
  (if (and (> (len loc) u0) (<= (len loc) u100))
      (ok true)
      (err ERR-INVALID-LOCATION))
)

(define-private (validate-currency (cur (string-utf8 20)))
  (if (or (is-eq cur "STX") (is-eq cur "USD") (is-eq cur "BTC"))
      (ok true)
      (err ERR-INVALID-CURRENCY))
)

(define-private (validate-grace-period (period uint))
  (if (<= period u30)
      (ok true)
      (err ERR-INVALID-GRACE-PERIOD))
)

(define-private (validate-interest-rate (rate uint))
  (if (<= rate u20)
      (ok true)
      (err ERR-INVALID-INTEREST-RATE))
)

(define-private (validate-penalty (pen uint))
  (if (<= pen u100)
      (ok true)
      (err ERR-INVALID-PENALTY))
)

(define-private (validate-revoke-reason (reason (string-utf8 200)))
  (if (and (> (len reason) u0) (<= (len reason) u200))
      (ok true)
      (err ERR-INVALID-REVOKE_REASON))
)

(define-private (log-audit (cert-id uint) (action (string-utf8 50)) (actor principal))
  (let ((current-log (default-to (list) (map-get? audit-logs cert-id))))
    (map-set audit-logs cert-id (append current-log { action: action, timestamp: block-height, actor: actor }))
  )
)

(define-public (set-authority-contract (contract-principal principal))
  (begin
    (asserts! (is-none (var-get authority-contract)) (err ERR-AUTHORITY-NOT-SET))
    (var-set authority-contract (some contract-principal))
    (ok true)
  )
)

(define-public (verify-certifier (certifier principal))
  (begin
    (asserts! (is-some (var-get authority-contract)) (err ERR-AUTHORITY-NOT-SET))
    (asserts! (is-none (map-get? certifiers certifier)) (err ERR_CERTIFIER-NOT-VERIFIED))
    (map-set certifiers certifier { verified: true, timestamp: block-height, score: u100 })
    (ok true)
  )
)

(define-public (issue-certificate
  (product-id uint)
  (material-hash (buff 32))
  (manufacturing-hash (buff 32))
  (expiry uint)
  (sustainability-score uint)
  (category (string-utf8 50))
  (location (string-utf8 100))
  (currency (string-utf8 20))
  (grace-period uint)
  (interest-rate uint)
  (penalty uint)
)
  (let (
        (next-id (var-get next-certificate-id))
        (current-max (var-get max-certificates))
        (authority (var-get authority-contract))
      )
    (asserts! (< next-id current-max) (err ERR-INVALID-MAX_CERTIFICATES))
    (try! (validate-product-id product-id))
    (try! (validate-hash material-hash))
    (try! (validate-hash manufacturing-hash))
    (try! (validate-certifier tx-sender))
    (try! (validate-expiry expiry))
    (try! (validate-sustainability-score sustainability-score))
    (try! (validate-category category))
    (try! (validate-location location))
    (try! (validate-currency currency))
    (try! (validate-grace-period grace-period))
    (try! (validate-interest-rate interest-rate))
    (try! (validate-penalty penalty))
    (let ((authority-recipient (unwrap! authority (err ERR-AUTHORITY-NOT-SET))))
      (try! (stx-transfer? (var-get certification-fee) tx-sender authority-recipient))
    )
    (map-set certificates next-id
      {
        product-id: product-id,
        material-hash: material-hash,
        manufacturing-hash: manufacturing-hash,
        certifier: tx-sender,
        timestamp: block-height,
        expiry: expiry,
        status: true,
        sustainability-score: sustainability-score,
        category: category,
        location: location,
        currency: currency,
        grace-period: grace-period,
        interest-rate: interest-rate,
        penalty: penalty
      }
    )
    (log-audit next-id "issued" tx-sender)
    (var-set next-certificate-id (+ next-id u1))
    (print { event: "certificate-issued", id: next-id })
    (ok next-id)
  )
)

(define-public (update-certificate
  (cert-id uint)
  (update-score uint)
  (update-expiry uint)
)
  (let ((cert (map-get? certificates cert-id)))
    (match cert
      c
        (begin
          (asserts! (is-eq (get certifier c) tx-sender) (err ERR-NOT-AUTHORIZED))
          (try! (validate-sustainability-score update-score))
          (try! (validate-expiry update-expiry))
          (map-set certificates cert-id
            (merge c {
              sustainability-score: update-score,
              expiry: update-expiry,
              timestamp: block-height
            })
          )
          (map-set certificate-updates cert-id
            {
              update-score: update-score,
              update-expiry: update-expiry,
              update-timestamp: block-height,
              updater: tx-sender
            }
          )
          (log-audit cert-id "updated" tx-sender)
          (print { event: "certificate-updated", id: cert-id })
          (ok true)
        )
      (err ERR-CERTIFICATE-NOT-FOUND)
    )
  )
)

(define-public (revoke-certificate (cert-id uint) (reason (string-utf8 200)))
  (let ((cert (map-get? certificates cert-id)))
    (match cert
      c
        (begin
          (asserts! (is-eq (get certifier c) tx-sender) (err ERR-NOT-AUTHORIZED))
          (asserts! (get status c) (err ERR-ALREADY-REVOKED))
          (try! (validate-revoke-reason reason))
          (map-set certificates cert-id (merge c { status: false }))
          (map-set certificate-revocations cert-id { reason: reason, timestamp: block-height, revoker: tx-sender })
          (log-audit cert-id "revoked" tx-sender)
          (print { event: "certificate-revoked", id: cert-id })
          (ok true)
        )
      (err ERR-CERTIFICATE-NOT-FOUND)
    )
  )
)

(define-public (renew-certificate (cert-id uint))
  (let ((cert (map-get? certificates cert-id)))
    (match cert
      c
        (begin
          (asserts! (is-eq (get certifier c) tx-sender) (err ERR-NOT-AUTHORIZED))
          (asserts! (get status c) (err ERR-INVALID-STATUS))
          (let ((new-expiry (+ (get expiry c) (var-get renewal-period))))
            (try! (validate-expiry new-expiry))
            (map-set certificates cert-id (merge c { expiry: new-expiry, timestamp: block-height }))
            (log-audit cert-id "renewed" tx-sender)
            (print { event: "certificate-renewed", id: cert-id })
            (ok true)
          )
        )
      (err ERR-CERTIFICATE-NOT-FOUND)
    )
  )
)

(define-public (set-min-sustainability-score (new-min uint))
  (begin
    (asserts! (is-some (var-get authority-contract)) (err ERR-AUTHORITY-NOT-SET))
    (asserts! (<= new-min (var-get max-sustainability-score)) (err ERR-INVALID_MIN_SCORE))
    (var-set min-sustainability-score new-min)
    (ok true)
  )
)

(define-public (set-max-sustainability-score (new-max uint))
  (begin
    (asserts! (is-some (var-get authority-contract)) (err ERR-AUTHORITY-NOT-SET))
    (asserts! (>= new-max (var-get min-sustainability-score)) (err ERR-INVALID_MAX_SCORE))
    (var-set max-sustainability-score new-max)
    (ok true)
  )
)

(define-public (set-renewal-period (new-period uint))
  (begin
    (asserts! (is-some (var-get authority-contract)) (err ERR-AUTHORITY-NOT-SET))
    (asserts! (> new-period u0) (err ERR-INVALID_RENEWAL_PERIOD))
    (var-set renewal-period new-period)
    (ok true)
  )
)

(define-public (set-certification-fee (new-fee uint))
  (begin
    (asserts! (is-some (var-get authority-contract)) (err ERR-AUTHORITY-NOT-SET))
    (var-set certification-fee new-fee)
    (ok true)
  )
)

(define-public (get-certificate-count)
  (ok (var-get next-certificate-id))
)

(define-public (check-certificate-validity (cert-id uint))
  (match (map-get? certificates cert-id)
    c (ok (and (get status c) (<= block-height (get expiry c))))
    (err ERR-CERTIFICATE-NOT-FOUND)
  )
)