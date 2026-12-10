pub mod migrations;
pub mod profile;

use std::path::Path;
use std::sync::Mutex;

use rusqlite::Connection;

use crate::error::AppResult;

/// Managed state holding the single SQLite connection. Only the backend touches the database.
pub type DbState = Mutex<Connection>;

pub const DB_FILE_NAME: &str = "learn-os.db";

/// Opens (or creates) the database file and applies pending migrations.
pub fn open(path: &Path) -> AppResult<Connection> {
    let mut conn = Connection::open(path)?;
    configure(&conn)?;
    migrations::migrations().to_latest(&mut conn)?;
    Ok(conn)
}

#[cfg(test)]
pub fn open_in_memory() -> AppResult<Connection> {
    let mut conn = Connection::open_in_memory()?;
    configure(&conn)?;
    migrations::migrations().to_latest(&mut conn)?;
    Ok(conn)
}

fn configure(conn: &Connection) -> AppResult<()> {
    conn.pragma_update(None, "foreign_keys", "ON")?;
    conn.pragma_update(None, "busy_timeout", 5000)?;
    // WAL improves durability/concurrency for the on-disk database (ignored in memory).
    let _mode: String = conn.query_row("PRAGMA journal_mode = WAL", [], |r| r.get(0))?;
    Ok(())
}

pub fn schema_version(conn: &Connection) -> AppResult<i64> {
    Ok(conn.query_row("PRAGMA user_version", [], |r| r.get(0))?)
}

#[cfg(test)]
mod tests {
    use super::*;
    use rusqlite_migration::{Migrations, M};

    #[test]
    fn new_database_gets_all_migrations() {
        let dir = tempfile::tempdir().unwrap();
        let conn = open(&dir.path().join(DB_FILE_NAME)).unwrap();
        assert_eq!(
            schema_version(&conn).unwrap() as usize,
            migrations::latest_version()
        );
        let fk: i64 = conn
            .query_row("PRAGMA foreign_keys", [], |r| r.get(0))
            .unwrap();
        assert_eq!(fk, 1);
    }

    #[test]
    fn existing_database_keeps_rows_across_reopen() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join(DB_FILE_NAME);
        {
            let conn = open(&path).unwrap();
            conn.execute(
                "INSERT INTO app_meta (key, value) VALUES ('probe', 'kept')",
                [],
            )
            .unwrap();
        }
        let conn = open(&path).unwrap();
        let v: String = conn
            .query_row("SELECT value FROM app_meta WHERE key = 'probe'", [], |r| {
                r.get(0)
            })
            .unwrap();
        assert_eq!(v, "kept");
    }

    #[test]
    fn failed_migration_is_rolled_back() {
        let mut conn = Connection::open_in_memory().unwrap();
        let first = Migrations::new(vec![M::up(
            "CREATE TABLE a (x INTEGER); INSERT INTO a VALUES (1);",
        )]);
        first.to_latest(&mut conn).unwrap();
        let broken = Migrations::new(vec![
            M::up("CREATE TABLE a (x INTEGER); INSERT INTO a VALUES (1);"),
            M::up("CREATE TABLE b (y INTEGER); THIS IS NOT SQL;"),
        ]);
        assert!(broken.to_latest(&mut conn).is_err());
        assert_eq!(schema_version(&conn).unwrap(), 1);
        let b_exists: i64 = conn
            .query_row(
                "SELECT count(*) FROM sqlite_master WHERE name = 'b'",
                [],
                |r| r.get(0),
            )
            .unwrap();
        assert_eq!(b_exists, 0);
        let a: i64 = conn.query_row("SELECT x FROM a", [], |r| r.get(0)).unwrap();
        assert_eq!(a, 1);
    }
}
