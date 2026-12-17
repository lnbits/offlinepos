## Offline PoS 0.1.2

A Rust component migration of [LNPoS](https://github.com/lnbits/lnpos_extension). Configure offline devices, accept existing v1 and v2 LNURL-pay payloads, and verify PINs through source-bound payments. Pending retries reuse the same invoice.

Approve the ext.storage.transaction permission. The device and sale are checked again when reserving each payment. Issuance is claimed before the wallet call. The final binding commits only if the claim is unchanged. Check the wallet before retrying an interrupted payment with a fresh device challenge.

This patch raises the minimum LNbits version to **1.8.0-rc1** for transactional sale records and invoice status checks. Tested against core [b8e160f74](https://github.com/lnbits/lnbits/commit/b8e160f74de0118bc2e0e25f7b905000c059d0a8). Install offlinepos-0.1.2.zip for a fresh database and verify it with SHA256SUMS. Existing Python records are not imported.
