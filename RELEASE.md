## Offline PoS 0.1.1

A Rust component migration of [LNPoS](https://github.com/lnbits/lnpos_extension). Configure offline devices, accept existing v1 and v2 LNURL-pay payloads, and verify PINs through source-bound payments. Pending retries reuse the same invoice.

Approve the new ext.storage.transaction permission. The device and sale are checked again when reserving each payment. Issuance is claimed before the wallet call. The final binding commits only if the claim is unchanged. Check the wallet before retrying an interrupted payment with a fresh device challenge.

Requires [LNbits development commit 2b9cbbbd4a6a179c1669b3efc7d209251c32fa5d](https://github.com/lnbits/lnbits/commit/2b9cbbbd4a6a179c1669b3efc7d209251c32fa5d). The stable v1.7.1 release lacks the required APIs. Install offlinepos-0.1.1.zip for a fresh database and verify it with SHA256SUMS. Existing Python records are not imported.
