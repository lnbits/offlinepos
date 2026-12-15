# Offline PoS

> A Rust WASM migration of the [LNPoS Python extension](https://github.com/lnbits/lnpos_extension), based on [revision 0ec7f07](https://github.com/lnbits/lnpos_extension/tree/0ec7f0701929ee85f9ea011cf48ef364c88d29ef).

Configure offline LNPoS terminals, accept Lightning payments in a receiving wallet, and show a buyer the terminal PIN after LNbits verifies settlement. The existing device format supports satoshis or fiat cents and an optional percentage margin.

![Device management on desktop](screenshots/devices-1440.png)
<img src="screenshots/devices-390.png" width="300" alt="Device management on mobile in dark mode">

## Compatibility and installation

Use LNbits core [2b9cbbbd4a6a179c1669b3efc7d209251c32fa5d](https://github.com/lnbits/lnbits/commit/2b9cbbbd4a6a179c1669b3efc7d209251c32fa5d), the development commit used for verification. The manifest uses its project version 1.7.1. **Released v1.7.1 lacks required storage transactions and host APIs** including source-bound invoice status, synchronized exports, and metadata hash verification. No stable minimum is established yet.

Install the verified offlinepos-0.1.1.zip via a WASM extension source on this host. Administrators can add a development source in Manage Server, open Extensions, find Offline PoS, review permissions, install and activate. Enable the extension for your account. Registry listing awaits a compatible stable core release. For a local test install, follow the isolated installation steps below. This package creates a fresh database and imports no Python extension data.

| Permission | Purpose |
| --- | --- |
| ext.storage.read, ext.storage.write | Manage the current owner's devices and bind a sale to its invoice. |
| ext.storage.transaction | Reserve a sale, claim issuance and bind the returned invoice to the same payment. |
| wallet.list | Offer only the owner's receiving Lightning wallets. |
| wallet.create_invoice_public | Issue invoices against the wallet stored in a sale. |
| wallet.invoice_status | Check a sale's incoming invoice against the owner, source, hash, status and amount. |
| utils.basic | List currencies and convert prices using the host rate. |

## Using a terminal

1. Open Offline PoS on the public HTTPS address your customers will use. Choose **New LNPoS** and enter a title, receiving wallet, currency and profit margin. A margin of 10 adds 10%. The result rounds down to whole sats.
2. Select the device settings icon to copy the configuration string. Enter it into your LNPoS firmware. Treat the device key, configuration string and CSV as secrets.
3. For older HMAC firmware use the same string with the path segment /v2/lnurl/ changed to /v1/lnurl/. Copy the string again after any currency or server address change.
4. Customers scan the terminal's QR code with a compatible LNURL-pay wallet. After paying, they open the wallet's success link. Verify the displayed PIN against the terminal's current sale.
5. Search, edit or remove devices in the table. The CSV export asks for confirmation in LNbits.

The device supplies a fresh encrypted payload per sale. V1 checks a truncated SHA-256 HMAC before decoding its CompactSize values. V2 implements the firmware's salted AES-256-CBC format with a single ciphertext block. This legacy format has no authentication tag. Preserve key secrecy, use fresh device challenges and verify settlement for high-value sales. Each quote uses a stable ID derived from device, protocol and wire bytes. A repeated callback returns the same pending invoice. Completed and failed invoices cannot be reissued. An owner-scoped transaction validates the device and claims issuance before the wallet call. A second transaction binds the invoice to the unchanged claim. If the wallet call or binding is interrupted, the claim blocks a second invoice. Check the receiving wallet before generating a new device challenge in this case. Model assumes one LNbits process per database.

## Development and verification

The host test forces an error between the first invoice binding write and commit. It verifies that the attempted callback fails, the claim survives rollback and a replay cannot issue a second invoice.

Install Node 24, Python 3.12, uv, Git, Rust 1.96.1, rustfmt, Clippy, and the wasm32-wasip2 target. The runtime has no Node or Python dependency. RustCrypto implements the existing device protocols, Serde encodes host calls, url validates merchant origins, and wit-bindgen generates component bindings. The Vue compiler runs at build time for CSP compliance.

```sh
rustup toolchain install 1.96.1 --profile minimal --component rustfmt,clippy --target wasm32-wasip2
export RUSTUP_TOOLCHAIN=1.96.1
make check
make build
git clone https://github.com/lnbits/lnbits .ci/core
git -C .ci/core checkout 2b9cbbbd4a6a179c1669b3efc7d209251c32fa5d
git clone https://github.com/lnbits/lnbits-extensions-wasm .ci/registry
git -C .ci/registry checkout f8fc89e69dd1ee6c6a90f42f33405ddf7cf25687
export LNBITS_CORE_PATH="$PWD/.ci/core"
export LNBITS_REGISTRY_PATH="$PWD/.ci/registry"
export PYTHON="$LNBITS_CORE_PATH/.venv/bin/python"
(cd .ci/core && uv sync --locked && npm ci && npx playwright install chromium)
make package
make test-integration
```

Use a clean core checkout without a local environment file. The harness launches LNbits on loopback with an isolated SQLite database and FakeWallet. Local archive bytes replace only remote release downloads. The extension manager installs the package, checks permissions and cycles activation. API checks cover device ownership, both wire protocols, failed and successful payments, retries and fiat pricing using a fixed cached BTC/USD price. Playwright checks desktop, mobile, light and dark layouts, CSV export, edit, search, delete, the public PIN and CSP.

To compare the original, clone lnbits/lnpos_extension and set LNPOS_SOURCE to its absolute path. Set SCREENSHOTS=1 to refresh the screenshots in a disposable test instance. The optional comparison installs the pinned Python source in that instance. To verify a published development source later, unset LNPOS_SOURCE and set TEST_PUBLISHED=1.

## Release

Update the manifest, Cargo and npm versions, lockfiles, release notes, screenshots and compiled assets. After local checks and CI on main pass, push a fresh v0.1.1 tag. The tag workflow verifies the package, uploads that ZIP and SHA256SUMS, and publishes them from a separate write-enabled job. Re-download and verify the checksum before proposing a registry entry. Never use a GitHub source archive as an installation bundle.

## Credits

The original LNPoS work by Ben Arc, BlackCoffee, Vlad Stan and dni is licensed under the [MIT license](LICENSE). The Quasar template and icon are adapted from that project. The WIT declarations use the [LNbits PoS](https://github.com/lnbits/pos) interface, copyright 2026 LNbits contributors, under the same MIT license.
