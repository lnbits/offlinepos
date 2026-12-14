## Offline PoS 0.1.0

A Rust component migration of [LNPoS](https://github.com/lnbits/lnpos_extension). Configure offline devices, accept existing v1 and v2 LNURL-pay payloads, and verify PINs through source-bound payments. Pending retries reuse the same invoice.

Requires [LNbits development commit d6c8ec177a5409874459ceaccc9b675a5bf65cfd](https://github.com/lnbits/lnbits/commit/d6c8ec177a5409874459ceaccc9b675a5bf65cfd). The stable v1.7.1 release lacks the required APIs. Install offlinepos-0.1.0.zip for a fresh database and verify it with SHA256SUMS. Existing Python records are not imported.
