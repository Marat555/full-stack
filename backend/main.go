package main

import (
	"database/sql"
	"log"
	"net/http"

	"polling-system/backend/router"

	_ "modernc.org/sqlite"
)

func main() {
	db, err := sql.Open("sqlite", "file:polling.db?_pragma=busy_timeout(5000)")
	if err != nil {
		log.Fatal(err)
	}
	if err := initSchema(db); err != nil {
		log.Fatal(err)
	}

	r := router.NewRouter(db)
	log.Println("Starting server on :3002")
	err = http.ListenAndServe(":3002", r)
	if err != nil {
		log.Fatal(err)
	}
}

func initSchema(db *sql.DB) error {
	_, err := db.Exec(`
		CREATE TABLE IF NOT EXISTS users (
			id TEXT PRIMARY KEY,
			email TEXT UNIQUE NOT NULL,
			password_hash TEXT NOT NULL
		);
		CREATE TABLE IF NOT EXISTS polls (
			id TEXT PRIMARY KEY,
			question TEXT NOT NULL,
			anonymous INTEGER NOT NULL DEFAULT 1
		);
		CREATE TABLE IF NOT EXISTS options (
			id TEXT PRIMARY KEY,
			poll_id TEXT NOT NULL,
			text TEXT NOT NULL,
			FOREIGN KEY(poll_id) REFERENCES polls(id) ON DELETE CASCADE
		);
		CREATE TABLE IF NOT EXISTS votes (
			id TEXT PRIMARY KEY,
			poll_id TEXT NOT NULL,
			option_id TEXT NOT NULL,
			user_email TEXT,
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
			FOREIGN KEY(poll_id) REFERENCES polls(id) ON DELETE CASCADE,
			FOREIGN KEY(option_id) REFERENCES options(id) ON DELETE CASCADE
		);
		CREATE INDEX IF NOT EXISTS idx_votes_poll ON votes(poll_id);
		CREATE INDEX IF NOT EXISTS idx_options_poll ON options(poll_id);
	`)
	return err
}
