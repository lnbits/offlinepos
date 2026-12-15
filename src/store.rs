use crate::{Result, lnbits::extension::host};
use serde::{Deserialize, Serialize, de::DeserializeOwned};

#[derive(Deserialize, Serialize)]
struct Record {
    id: String,
    wallet: String,
    data_json: String,
}

pub fn transaction<T>(op: impl FnOnce(&str) -> Result<T>) -> Result<T> {
    let tx = host::storage_start_transaction();
    match op(&tx.tx_id) {
        Ok(value) if host::storage_commit_transaction(&tx).ok => Ok(value),
        Ok(_) => Err("Storage commit unconfirmed."),
        Err(err) => {
            host::storage_rollback_transaction(&tx);
            Err(err)
        }
    }
}

pub fn get<T: DeserializeOwned>(table: &str, id: &str, tx: Option<&str>) -> Result<Option<T>> {
    if id.is_empty() || id.len() > 128 {
        return Err("Invalid record ID.");
    }
    let response = host::storage_get(&host::StorageGetRequest {
        tx_id: tx.map(str::to_owned),
        table: table.into(),
        id: id.into(),
    });
    response
        .data_json
        .map(|data| {
            let row: Record = serde_json::from_str(&data).map_err(|_| "Invalid record.")?;
            serde_json::from_str(&row.data_json).map_err(|_| "Invalid stored state.")
        })
        .transpose()
}

pub fn set(
    table: &str,
    id: &str,
    wallet: &str,
    value: &impl Serialize,
    tx: Option<&str>,
) -> Result<()> {
    let row = Record {
        id: id.into(),
        wallet: wallet.into(),
        data_json: serde_json::to_string(value).map_err(|_| "Cannot encode record.")?,
    };
    let data_json = serde_json::to_string(&row).map_err(|_| "Cannot encode storage row.")?;
    let response = host::storage_set(&host::StorageSetRequest {
        tx_id: tx.map(str::to_owned),
        table: table.into(),
        data_json,
    });
    if !response.ok {
        return Err("Storage write failed.");
    }
    Ok(())
}

pub fn list(offset: u32) -> Result<(Vec<crate::Device>, u64)> {
    let response = host::storage_get_paginated(&host::StoragePaginatedRequest {
        table: "devices".into(),
        filters_json: "{}".into(),
        search: String::new(),
        search_fields: vec![],
        sort_by: "id".into(),
        descending: false,
        limit: 100,
        offset,
    });
    let rows: Vec<Record> =
        serde_json::from_str(&response.rows_json).map_err(|_| "Cannot read devices.")?;
    let devices = rows
        .iter()
        .map(|r| serde_json::from_str(&r.data_json))
        .collect::<std::result::Result<_, _>>()
        .map_err(|_| "Invalid device.")?;
    Ok((devices, response.total))
}
