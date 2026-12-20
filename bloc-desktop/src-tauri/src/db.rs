//! Base locale SQLite chiffrée (SQLCipher). La clé est générée au premier
//! lancement puis stockée dans le coffre Windows : jamais dans le code ni en clair sur disque.
use rusqlite::{params, Connection};
use serde::Serialize;
use std::path::Path;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Member { pub id: String, pub name: String, pub site: String, pub joined_at: i64 }

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Visit { pub id: String, pub member_id: String, pub at: i64 }

fn db_key() -> Result<String, String> {
    let entry = keyring::Entry::new("fr.oshunea.bloc", "db-key").map_err(|e| e.to_string())?;
    if let Ok(k) = entry.get_password() { return Ok(k); }
    let bytes: [u8; 32] = rand::random();
    let key = hex::encode(bytes);
    entry.set_password(&key).map_err(|e| e.to_string())?;
    Ok(key)
}

pub fn open(path: &Path) -> Result<Connection, String> {
    let conn = Connection::open(path).map_err(|e| e.to_string())?;
    conn.pragma_update(None, "key", db_key()?).map_err(|e| e.to_string())?;
    // Les migrations s'ajoutent ici au fil des modules (PDF, notes vocales, journal Claude…).
    conn.execute_batch(
        "CREATE TABLE IF NOT EXISTS members (id TEXT PRIMARY KEY, name TEXT NOT NULL, site TEXT NOT NULL, joined_at INTEGER NOT NULL);
         CREATE TABLE IF NOT EXISTS visits (id TEXT PRIMARY KEY, member_id TEXT NOT NULL REFERENCES members(id), at INTEGER NOT NULL);",
    ).map_err(|e| e.to_string())?;
    Ok(conn)
}

pub fn list_members(c: &Connection) -> Result<Vec<Member>, String> {
    let mut s = c.prepare("SELECT id,name,site,joined_at FROM members ORDER BY joined_at").map_err(|e| e.to_string())?;
    let rows = s.query_map([], |r| Ok(Member { id: r.get(0)?, name: r.get(1)?, site: r.get(2)?, joined_at: r.get(3)? })).map_err(|e| e.to_string())?;
    rows.collect::<Result<_, _>>().map_err(|e| e.to_string())
}

pub fn list_visits(c: &Connection) -> Result<Vec<Visit>, String> {
    let mut s = c.prepare("SELECT id,member_id,at FROM visits ORDER BY at").map_err(|e| e.to_string())?;
    let rows = s.query_map([], |r| Ok(Visit { id: r.get(0)?, member_id: r.get(1)?, at: r.get(2)? })).map_err(|e| e.to_string())?;
    rows.collect::<Result<_, _>>().map_err(|e| e.to_string())
}

fn now_ms() -> i64 {
    std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_millis() as i64).unwrap_or(0)
}
fn new_id() -> String { hex::encode(rand::random::<[u8; 8]>()) }

pub fn add_visit(c: &Connection, member_id: &str) -> Result<Visit, String> {
    let v = Visit { id: new_id(), member_id: member_id.into(), at: now_ms() };
    c.execute("INSERT INTO visits (id,member_id,at) VALUES (?1,?2,?3)", params![v.id, v.member_id, v.at]).map_err(|e| e.to_string())?;
    Ok(v)
}

pub fn add_member(c: &Connection, name: &str, site: &str) -> Result<Member, String> {
    let m = Member { id: new_id(), name: name.into(), site: site.into(), joined_at: now_ms() };
    c.execute("INSERT INTO members (id,name,site,joined_at) VALUES (?1,?2,?3,?4)", params![m.id, m.name, m.site, m.joined_at]).map_err(|e| e.to_string())?;
    add_visit(c, &m.id)?;
    Ok(m)
}
