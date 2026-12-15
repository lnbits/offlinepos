mod protocol;
mod store;

use lnbits::extension::{host, utils_currencies as fx};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use url::Url;

wit_bindgen::generate!({path:"wasm/lnbits-extension.wit",world:"offlinepos"});
type Result<T> = std::result::Result<T, &'static str>;

#[derive(Serialize, Deserialize, PartialEq)]
struct Settings {
    title: String,
    wallet: String,
    #[serde(default = "sat")]
    currency: String,
    #[serde(default)]
    profit: f64,
    origin: String,
}

#[derive(Serialize, Deserialize, PartialEq)]
struct Device {
    id: String,
    key: String,
    #[serde(flatten)]
    settings: Settings,
}

#[derive(Serialize, Deserialize, PartialEq)]
struct Sale {
    id: String,
    device: String,
    wallet: String,
    title: String,
    origin: String,
    sats: u64,
    pin: u64,
    price: u64,
    currency: String,
    invoice: Invoice,
}

#[derive(Serialize, Deserialize, PartialEq, Debug)]
enum Invoice {
    Quoted,
    Issuing,
    Issued { hash: String, request: String },
}

impl Sale {
    fn bind(&mut self, claim: &Self, hash: String, request: String) -> Result<()> {
        if self != claim
            || self.invoice != Invoice::Issuing
            || hash.is_empty()
            || request.is_empty()
        {
            return Err("Invoice binding changed. Check the wallet.");
        }
        self.invoice = Invoice::Issued { hash, request };
        Ok(())
    }
}

struct OfflinePos;
impl Guest for OfflinePos {
    fn metadata(_: String) -> String {
        let options: Vec<_> = wallets()
            .into_iter()
            .map(|w| json!({"label":w.name,"value":w.id}))
            .collect();
        response(
            Ok(json!({"wallets":options,"currencies":currencies()})),
            false,
        )
    }
    fn list_devices(input: String) -> String {
        handle(input, false, |v| {
            let offset = v["offset"]
                .as_str()
                .unwrap_or("0")
                .parse()
                .map_err(|_| "Invalid offset.")?;
            let (devices, total) = store::list(offset)?;
            Ok(json!({"devices":devices,"total":total}))
        })
    }
    fn get_device(input: String) -> String {
        handle(input, false, |v| Ok(json!(device(field(&v, "id")?)?)))
    }
    fn create_device(input: String) -> String {
        handle(input, false, |v| save(v, false))
    }
    fn update_device(input: String) -> String {
        handle(input, false, |v| save(v, true))
    }
    fn delete_device(input: String) -> String {
        handle(input, false, |v| {
            let old = device(field(&v, "id")?)?;
            let result = host::storage_delete(&host::StorageDeleteRequest {
                table: "devices".into(),
                id: old.id,
            });
            if !result.ok {
                return Err("Could not delete the device.");
            }
            Ok(json!({"deleted":true}))
        })
    }
    fn legacy(input: String) -> String {
        handle(input, true, |v| quote(v, true))
    }
    fn quote(input: String) -> String {
        handle(input, true, |v| quote(v, false))
    }
    fn callback(input: String) -> String {
        handle(input, true, callback)
    }
    fn pin(input: String) -> String {
        handle(input, false, |v| {
            let sale = sale(field(&v, "id")?)?;
            let paid = match &sale.invoice {
                Invoice::Issued { hash, .. } => settled(sale.sats, &status(&sale.id, hash)),
                _ => false,
            };
            if paid {
                Ok(json!({"pin":sale.pin}))
            } else {
                Ok(json!({"pin":null}))
            }
        })
    }
}
export!(OfflinePos);

fn sat() -> String {
    "sat".into()
}

fn handle(input: String, lnurl: bool, f: impl FnOnce(Value) -> Result<Value>) -> String {
    response(
        serde_json::from_str(&input)
            .map_err(|_| "Invalid request.")
            .and_then(f),
        lnurl,
    )
}

fn response(result: Result<Value>, lnurl: bool) -> String {
    let (status, body) = match result {
        Ok(data) => (200, data),
        Err(reason) if lnurl => (200, json!({"status":"ERROR","reason":reason})),
        Err(reason) => (400, json!({"detail":reason})),
    };
    json!({"status":status,"headers":{"cache-control":"private, no-store"},"body":body}).to_string()
}

fn field<'a>(v: &'a Value, name: &str) -> Result<&'a str> {
    v[name]
        .as_str()
        .filter(|s| !s.is_empty())
        .ok_or("Missing required field.")
}

fn random(prefix: &str) -> String {
    host::random_id(&host::RandomIdRequest {
        prefix: prefix.into(),
    })
    .id
}

fn currencies() -> Vec<String> {
    let mut list = fx::list_currencies().currencies;
    list.retain(|v| v != "sat" && v != "sats");
    list.insert(0, sat());
    list
}

fn wallets() -> Vec<host::UserWallet> {
    host::list_user_wallets(&host::WalletsRequest {
        wallet_type: Some("lightning".into()),
    })
    .wallets
    .into_iter()
    .filter(|w| w.receiving_ready && w.wallet_type == "lightning")
    .collect()
}

fn device(id: &str) -> Result<Device> {
    store::get("devices", id, None)?.ok_or("Device not found.")
}

fn sale(id: &str) -> Result<Sale> {
    store::get("sales", id, None)?.ok_or("Sale not found.")
}

fn validate(
    settings: &mut Settings,
    wallets: &[host::UserWallet],
    currencies: &[String],
) -> Result<()> {
    settings.title = settings.title.trim().to_owned();
    if settings.title.is_empty()
        || settings.title.len() > 255
        || settings.title.chars().any(char::is_control)
    {
        return Err("Invalid title.");
    }
    if !wallets.iter().any(|w| w.id == settings.wallet) {
        return Err("Invalid receiving wallet.");
    }
    if !currencies.contains(&settings.currency) {
        return Err("Unsupported currency.");
    }
    if !settings.profit.is_finite() || settings.profit <= -100. || settings.profit > 90. {
        return Err("Invalid profit margin.");
    }
    let url = Url::parse(&settings.origin).map_err(|_| "Invalid origin.")?;
    let local = matches!(url.host_str(), Some("localhost" | "127.0.0.1" | "[::1]"))
        || url.host_str().is_some_and(|s| s.ends_with(".onion"));
    if !(url.scheme() == "https" || (local && url.scheme() == "http"))
        || url.origin().ascii_serialization() != settings.origin
    {
        return Err("Use the HTTPS origin of your LNbits server.");
    }
    Ok(())
}

fn save(input: Value, update: bool) -> Result<Value> {
    let mut settings: Settings =
        serde_json::from_value(input.clone()).map_err(|_| "Invalid device settings.")?;
    validate(&mut settings, &wallets(), &currencies())?;
    let (id, key) = if update {
        let old = device(field(&input, "id")?)?;
        (old.id, old.key)
    } else {
        let key = random("key")
            .strip_prefix("key_")
            .filter(|s| s.len() == 16)
            .ok_or("Invalid device secret.")?
            .to_owned();
        (random("pos"), key)
    };
    let saved = Device { id, key, settings };
    store::set("devices", &saved.id, &saved.settings.wallet, &saved, None)?;
    Ok(json!(saved))
}

fn with_margin(sats: u64, profit: f64) -> Result<u64> {
    // Firmware prices are integral sats or fiat cents. Truncate only once,
    // after applying the percentage, using millionths of a percentage point.
    let factor = 100_000_000_i64 + (profit * 1_000_000.).round() as i64;
    let marked = (sats as i128) * (factor as i128) / 100_000_000;
    if !(1..=2_100_000_000_000_000).contains(&marked) {
        return Err("Invalid payment amount.");
    }
    Ok(marked as u64)
}

fn metadata(title: &str) -> String {
    json!([["text/plain", title]]).to_string()
}

fn quote(input: Value, legacy: bool) -> Result<Value> {
    let d = device(field(&input, "id")?)?;
    let charge =
        protocol::decode(&d.id, &d.key, field(&input, "p")?, legacy).ok_or("Invalid payload.")?;
    let s = if let Some(existing) = store::get::<Sale>("sales", &charge.id, None)? {
        existing
    } else {
        let base = if d.settings.currency == "sat" {
            charge.amount
        } else {
            fx::fiat_to_sats(&fx::Conversion {
                currency: d.settings.currency.clone(),
                amount: charge.amount as f64 / 100.,
            })
            .amount_sat
        };
        // Rates are external. Recheck the device and the canonical wire ID
        // inside the reservation before committing the conversion.
        store::transaction(|tx| {
            let current: Device =
                store::get("devices", &d.id, Some(tx))?.ok_or("Device not found.")?;
            if current != d {
                return Err("Device changed. Generate a new payment.");
            }
            if let Some(existing) = store::get::<Sale>("sales", &charge.id, Some(tx))? {
                return Ok(existing);
            }
            let s = Sale {
                id: charge.id,
                device: d.id,
                wallet: d.settings.wallet,
                title: d.settings.title,
                origin: d.settings.origin,
                sats: with_margin(base, d.settings.profit)?,
                pin: charge.pin,
                price: charge.amount,
                currency: d.settings.currency,
                invoice: Invoice::Quoted,
            };
            store::set("sales", &s.id, &s.wallet, &s, Some(tx))?;
            Ok(s)
        })?
    };
    Ok(
        json!({"tag":"payRequest","minSendable":s.sats*1000,"maxSendable":s.sats*1000,
        "callback":format!("{}/api/v1/ext/offlinepos/callback/{}",s.origin,s.id),"metadata":metadata(&s.title)}),
    )
}

fn status(id: &str, hash: &str) -> host::InvoiceStatusResponse {
    host::invoice_status(&host::InvoiceStatusRequest {
        payment_hash: hash.into(),
        source_id: id.into(),
    })
}

fn settled(sats: u64, status: &host::InvoiceStatusResponse) -> bool {
    status.paid && !status.pending && !status.failed && status.amount_msat == (sats * 1000) as i64
}

fn check_callback(sale: &Sale, device: &Device, amount: &str) -> Result<()> {
    if amount.parse::<u64>() != Ok(sale.sats * 1000) {
        return Err("Incorrect payment amount.");
    }
    if device.id != sale.device
        || device.settings.wallet != sale.wallet
        || device.settings.currency != sale.currency
        || device.settings.origin != sale.origin
    {
        return Err("Device changed. Generate a new payment.");
    }
    if sale.invoice == Invoice::Issuing {
        return Err(
            "Invoice outcome unknown. Check the wallet before retrying with a new payment.",
        );
    }
    Ok(())
}

fn callback(input: Value) -> Result<Value> {
    let id = field(&input, "id")?;
    let amount = field(&input, "amount")?;
    let s = store::transaction(|tx| {
        let mut sale: Sale = store::get("sales", id, Some(tx))?.ok_or("Sale not found.")?;
        let device: Device =
            store::get("devices", &sale.device, Some(tx))?.ok_or("Device not found.")?;
        check_callback(&sale, &device, amount)?;
        if sale.invoice == Invoice::Quoted {
            sale.invoice = Invoice::Issuing;
            store::set("sales", id, &sale.wallet, &sale, Some(tx))?;
        }
        Ok(sale)
    })?;
    // A durable marker precedes invoice issuance. Unknown outcomes never
    // cause a second invoice, including after an interrupted export.
    let pr = if let Invoice::Issued { hash, request } = &s.invoice {
        let existing = status(&s.id, hash);
        if existing.paid
            || existing.failed
            || !existing.pending
            || existing.amount_msat != (s.sats * 1000) as i64
        {
            return Err("Invoice unavailable. Check the wallet before generating a new payment.");
        }
        request.clone()
    } else {
        let mut extra = vec![
            ("pos_id".into(), s.device.clone()),
            ("pos_payment_id".into(), s.id.clone()),
        ];
        if s.currency != "sat" {
            extra.push(("requested_currency".into(), s.currency.clone()));
            extra.push((
                "requested_amount".into(),
                format!("{}.{:02}", s.price / 100, s.price % 100),
            ));
        }
        let invoice = host::create_invoice_public(&host::InvoicePublicRequest {
            source_id: s.id.clone(),
            amount: s.sats as f64,
            currency: sat(),
            memo: s.title.clone(),
            extra,
            description_hash: None,
            unhashed_description: Some(
                metadata(&s.title)
                    .bytes()
                    .map(|b| format!("{b:02x}"))
                    .collect(),
            ),
        });
        store::transaction(|tx| {
            let mut current: Sale = store::get("sales", id, Some(tx))?.ok_or("Sale not found.")?;
            current.bind(&s, invoice.payment_hash, invoice.payment_request.clone())?;
            store::set("sales", id, &current.wallet, &current, Some(tx))
        })?;
        invoice.payment_request
    };
    Ok(
        json!({"pr":pr,"routes":[],"successAction":{"tag":"url","description":"Check the attached link for the pin.","url":format!("{}/ext/offlinepos/pin/{}",s.origin,s.id)}}),
    )
}

#[cfg(test)]
mod tests {
    use super::*;
    fn device() -> Device {
        serde_json::from_value(json!({"id":"d","key":"demo","title":" Café ","wallet":"w","origin":"https://demo.test"})).unwrap()
    }
    #[test]
    fn exact_markup_and_rounding() {
        assert_eq!(with_margin(100, 14.), Ok(114));
        assert_eq!(with_margin(101, 1.5), Ok(102));
        assert_eq!(with_margin(120, -5.), Ok(114));
        assert!(with_margin(0, 0.).is_err());
        assert!(with_margin(u64::MAX, 90.).is_err());
        assert!(with_margin(1, -99.).is_err());
    }
    #[test]
    fn reject_other_wallet_and_unsafe_origin() {
        let mut s = device().settings;
        let wallet = host::UserWallet {
            id: "w".into(),
            name: "Wallet".into(),
            currency: None,
            wallet_type: "lightning".into(),
            onchain_network: None,
            receiving_ready: true,
        };
        let wallets = &[wallet];
        assert!(validate(&mut s, &[], &[sat()]).is_err());
        assert!(validate(&mut s, wallets, &[]).is_err());
        assert!(validate(&mut s, wallets, &[sat()]).is_ok());
        assert_eq!(s.title, "Café");
        assert_eq!(metadata(&s.title), r#"[["text/plain","Café"]]"#);
        for invalid in [
            "https://a:b@example.com",
            "https://example.com/a",
            "http://example.org",
            "file:///tmp",
            "https://example.org?redirect=1",
        ] {
            s.origin = invalid.into();
            assert!(validate(&mut s, wallets, &[sat()]).is_err());
        }
    }
    #[test]
    fn no_pin_for_pending_failed_or_inexact_payments() {
        let mut r = host::InvoiceStatusResponse {
            paid: true,
            pending: false,
            failed: false,
            amount_msat: 5000,
        };
        assert!(settled(5, &r));
        assert!(!settled(6, &r));
        r.pending = true;
        assert!(!settled(5, &r));
        r.pending = false;
        r.failed = true;
        assert!(!settled(5, &r));
        r.failed = false;
        r.paid = false;
        assert!(!settled(5, &r));
    }
    #[test]
    fn issued_invoice_can_only_bind_to_its_original_claim() {
        let mut held = example();
        let mut claim = example();
        assert!(held.bind(&claim, "one".into(), "pr".into()).is_err());
        claim.invoice = Invoice::Issuing;
        held.invoice = Invoice::Issuing;
        held.wallet = "other".into();
        assert!(held.bind(&claim, "one".into(), "pr".into()).is_err());
        held.wallet = claim.wallet.clone();
        held.sats += 1;
        assert!(held.bind(&claim, "one".into(), "pr".into()).is_err());
        held.sats = claim.sats;
        assert!(held.bind(&claim, "".into(), "pr".into()).is_err());
        held.bind(&claim, "one".into(), "pr".into()).unwrap();
        assert!(
            held.bind(&claim, "two".into(), "replacement".into())
                .is_err()
        );
        assert_eq!(
            held.invoice,
            Invoice::Issued {
                hash: "one".into(),
                request: "pr".into()
            }
        );
    }

    fn example() -> Sale {
        Sale {
            id: "s".into(),
            wallet: "w".into(),
            title: "test".into(),
            device: "d".into(),
            origin: "https://demo.test".into(),
            price: 15,
            sats: 15,
            pin: 4321,
            currency: sat(),
            invoice: Invoice::Quoted,
        }
    }

    #[test]
    fn recovery_never_reissues_an_uncertain_invoice() {
        let mut s = example();
        let mut d = device();
        assert!(check_callback(&s, &d, "15000").is_ok());
        assert!(check_callback(&s, &d, "14999").is_err());
        d.settings.wallet = "other".into();
        assert!(check_callback(&s, &d, "15000").is_err());
        s.invoice = Invoice::Issuing;
        let recovered: Sale = serde_json::from_str(&serde_json::to_string(&s).unwrap()).unwrap();
        assert!(check_callback(&recovered, &device(), "15000").is_err());
    }
    #[test]
    fn public_errors_use_lnurl_shape() {
        let response: Value = serde_json::from_str(&OfflinePos::quote("{}".into())).unwrap();
        assert_eq!(response["body"]["status"], "ERROR");
        assert_eq!(response["headers"]["cache-control"], "private, no-store");
    }
}
