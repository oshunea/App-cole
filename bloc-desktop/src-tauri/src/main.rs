#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
mod db;

use rusqlite::Connection;
use std::sync::Mutex;
use tauri::{Manager, State};

struct Db(Mutex<Connection>);

#[tauri::command]
fn list_members(s: State<Db>) -> Result<Vec<db::Member>, String> { db::list_members(&s.0.lock().unwrap()) }
#[tauri::command]
fn list_visits(s: State<Db>) -> Result<Vec<db::Visit>, String> { db::list_visits(&s.0.lock().unwrap()) }
#[tauri::command]
fn add_member(s: State<Db>, name: String, site: String) -> Result<db::Member, String> { db::add_member(&s.0.lock().unwrap(), &name, &site) }
#[tauri::command]
fn add_visit(s: State<Db>, member_id: String) -> Result<db::Visit, String> { db::add_visit(&s.0.lock().unwrap(), &member_id) }

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            let dir = app.path().app_data_dir()?;
            std::fs::create_dir_all(&dir)?;
            let conn = db::open(&dir.join("bloc.db"))?;
            app.manage(Db(Mutex::new(conn)));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![list_members, list_visits, add_member, add_visit])
        .run(tauri::generate_context!())
        .expect("erreur au lancement de l'application");
}
