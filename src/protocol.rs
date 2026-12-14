//! LNPoS payloads. Version 1 uses HMAC-authenticated CompactSize values.
//! Version 2 uses the single-block OpenSSL-compatible firmware format.
use aes::cipher::{BlockDecryptMut, KeyIvInit, block_padding::Pkcs7};
use base64::{
    Engine,
    engine::general_purpose::{URL_SAFE, URL_SAFE_NO_PAD},
};
use hmac::{Hmac, Mac};
use md5::Md5;
use sha2::{Digest, Sha256};

type Hmac256 = Hmac<Sha256>;

#[derive(Debug, PartialEq)]
pub struct Charge {
    pub pin: u64,
    pub amount: u64,
    pub id: String,
}

pub fn decode(id: &str, key: &str, payload: &str, legacy: bool) -> Option<Charge> {
    if payload.len() > 440 {
        return None;
    }
    let raw = URL_SAFE
        .decode(payload)
        .or_else(|_| URL_SAFE_NO_PAD.decode(payload))
        .ok()?;
    let (pin, amount, identity) = if legacy {
        decode_legacy(key.as_bytes(), &raw)?
    } else {
        let (pin, amount) = decode_v2(key.as_bytes(), &raw)?;
        (pin, amount, raw.as_slice())
    };
    if amount == 0 || amount > 2_100_000_000_000_000 {
        return None;
    }
    // Hash canonical wire bytes so padding variants and shortened HMACs
    // cannot generate a second checkout for the same device charge.
    let digest = Sha256::new()
        .chain_update(id)
        .chain_update([u8::from(legacy)])
        .chain_update(identity)
        .finalize();
    Some(Charge {
        pin,
        amount,
        id: format!("{digest:x}"),
    })
}

fn decode_v2(key: &[u8], raw: &[u8]) -> Option<(u64, u64)> {
    if raw.len() != 32 || !raw.starts_with(b"Salted__") {
        return None;
    }
    // EVP_BytesToKey with MD5 is required by the existing firmware.
    let mut derived = [0; 48];
    for start in [0, 16, 32] {
        let mut h = Md5::new();
        if start > 0 {
            h.update(&derived[start - 16..start]);
        }
        h.update(key);
        h.update(&raw[8..16]);
        derived[start..start + 16].copy_from_slice(&h.finalize());
    }
    let mut encrypted = raw[16..].to_vec();
    let plain = cbc::Decryptor::<aes::Aes256>::new_from_slices(&derived[..32], &derived[32..])
        .ok()?
        .decrypt_padded_mut::<Pkcs7>(&mut encrypted)
        .ok()?;
    let (pin, amount) = std::str::from_utf8(plain).ok()?.split_once(':')?;
    if !pin
        .bytes()
        .chain(amount.bytes())
        .all(|b| b.is_ascii_digit())
    {
        return None;
    }
    Some((pin.parse().ok()?, amount.parse().ok()?))
}

fn decode_legacy<'a>(key: &[u8], raw: &'a [u8]) -> Option<(u64, u64, &'a [u8])> {
    let [1, n, rest @ ..] = raw else { return None };
    if *n < 8 {
        return None;
    }
    let (nonce, rest) = rest.split_at_checked(*n as usize)?;
    let (&len, rest) = rest.split_first()?;
    if len > 32 {
        return None;
    }
    let (ciphertext, tag) = rest.split_at_checked(len as usize)?;
    if !(8..=32).contains(&tag.len()) {
        return None;
    }
    let signed = &raw[..raw.len() - tag.len()];
    let mut mac = Hmac256::new_from_slice(key).ok()?;
    mac.update(b"Data:");
    mac.update(signed);
    mac.verify_truncated_left(tag).ok()?;
    let mut secret = Hmac256::new_from_slice(key).ok()?;
    secret.update(b"Round secret:");
    secret.update(nonce);
    let bytes: Vec<_> = ciphertext
        .iter()
        .zip(secret.finalize().into_bytes())
        .map(|(a, b)| a ^ b)
        .collect();
    let mut input = bytes.as_slice();
    let pin = compact(&mut input)?;
    let amount = compact(&mut input)?;
    Some((pin, amount, signed))
}

fn compact(data: &mut &[u8]) -> Option<u64> {
    let (&first, rest) = data.split_first()?;
    *data = rest;
    let size = match first {
        253 => 2,
        254 => 4,
        255 => 8,
        _ => return Some(first.into()),
    };
    let (bytes, rest) = data.split_at_checked(size)?;
    *data = rest;
    let mut result = [0; 8];
    result[..size].copy_from_slice(bytes);
    Some(u64::from_le_bytes(result))
}

#[cfg(test)]
mod tests {
    use super::*;
    const KEY: &str = "abcdefghijklmnop";
    // Generated with the original Python codecs, fixed dummy secrets.
    const V1: &str = "AQgxMjM0NTY3OAbA5qlpt5ghZnaYlsA-aQ==";
    const V2: &str = "U2FsdGVkX19goSBVYi_wPTDuSUmETdoId-HAwUYXzmA=";

    #[test]
    fn firmware_compatibility_and_replay_identity() {
        for (payload, legacy) in [(V1, true), (V2, false)] {
            let charge = decode("a", KEY, payload, legacy).unwrap();
            assert_eq!((charge.pin, charge.amount), (4022, 25000));
            assert_eq!(
                decode("a", KEY, payload.trim_end_matches('='), legacy).unwrap(),
                charge
            );
            assert_ne!(decode("b", KEY, payload, legacy).unwrap().id, charge.id);
            assert!(decode("a", KEY, payload, !legacy).is_none());
        }
    }

    #[test]
    fn malformed_payloads_and_wrong_keys_are_rejected() {
        for (payload, legacy) in [(V1, true), (V2, false)] {
            let raw = URL_SAFE.decode(payload).unwrap();
            for len in 0..raw.len() {
                assert!(decode("a", KEY, &URL_SAFE.encode(&raw[..len]), legacy).is_none());
            }
            assert!(decode("a", "wrong", payload, legacy).is_none());
            let mut corrupted = raw;
            corrupted[10] ^= 1;
            assert!(decode("a", KEY, &URL_SAFE.encode(corrupted), legacy).is_none());
        }
        assert!(decode("a", KEY, "%invalid", false).is_none());
        assert!(decode("a", KEY, &"A".repeat(441), true).is_none());
    }
    #[test]
    fn compact_boundaries() {
        assert_eq!(compact(&mut &[252][..]), Some(252));
        assert_eq!(compact(&mut &[253, 0, 1][..]), Some(256));
        assert_eq!(compact(&mut &[254, 0, 0, 1, 1][..]), Some(16842752));
        assert_eq!(compact(&mut &[255; 9][..]), Some(u64::MAX));
        assert_eq!(compact(&mut &[255; 8][..]), None);
    }
}
