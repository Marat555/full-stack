package handlers

import (
	"database/sql"
	"encoding/json"
	"net/http"
	"strings"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
)

type createPollRequest struct {
	ID        string   `json:"id"`
	Question  string   `json:"question"`
	Options   []string `json:"options"`
	Anonymous bool     `json:"anonymous"`
}

func MakeCreatePoll(db *sql.DB) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var req createPollRequest
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, err.Error(), http.StatusBadRequest)
			return
		}
		if strings.TrimSpace(req.Question) == "" || len(req.Options) == 0 {
			http.Error(w, "Invalid poll", http.StatusBadRequest)
			return
		}
		pollID := req.ID
		if pollID == "" {
			pollID = uuid.New().String()
		}
		_, err := db.Exec("INSERT INTO polls(id, question, anonymous) VALUES(?,?,?)", pollID, req.Question, boolToInt(req.Anonymous))
		if err != nil {
			http.Error(w, "DB error", http.StatusInternalServerError)
			return
		}
		for _, text := range req.Options {
			text = strings.TrimSpace(text)
			if text == "" {
				continue
			}
			_, err := db.Exec("INSERT INTO options(id, poll_id, text) VALUES(?,?,?)", uuid.New().String(), pollID, text)
			if err != nil {
				http.Error(w, "DB error", http.StatusInternalServerError)
				return
			}
		}
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(map[string]interface{}{"id": pollID, "question": req.Question, "options": req.Options, "anonymous": req.Anonymous})
	}
}

func MakeGetPoll(db *sql.DB) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		pollID := chi.URLParam(r, "pollID")
		var question string
		var anonymous int
		err := db.QueryRow("SELECT question, anonymous FROM polls WHERE id = ?", pollID).Scan(&question, &anonymous)
		if err != nil {
			http.Error(w, "Poll not found", http.StatusNotFound)
			return
		}
		rows, err := db.Query("SELECT text FROM options WHERE poll_id = ?", pollID)
		if err != nil {
			http.Error(w, "DB error", http.StatusInternalServerError)
			return
		}
		defer rows.Close()
		opts := []string{}
		for rows.Next() {
			var t string
			rows.Scan(&t)
			opts = append(opts, t)
		}
		json.NewEncoder(w).Encode(map[string]interface{}{"id": pollID, "question": question, "options": opts, "anonymous": anonymous == 1})
	}
}

func MakeGetPolls(db *sql.DB) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		rows, err := db.Query("SELECT id, question, anonymous FROM polls ORDER BY rowid DESC")
		if err != nil {
			http.Error(w, "DB error", http.StatusInternalServerError)
			return
		}
		defer rows.Close()
		list := []map[string]interface{}{}
		for rows.Next() {
			var id, question string
			var anon int
			rows.Scan(&id, &question, &anon)
			list = append(list, map[string]interface{}{"id": id, "question": question, "anonymous": anon == 1})
		}
		json.NewEncoder(w).Encode(list)
	}
}

func MakeUpdatePoll(db *sql.DB) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		pollID := chi.URLParam(r, "pollID")
		var req createPollRequest
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			http.Error(w, err.Error(), http.StatusBadRequest)
			return
		}
		_, err := db.Exec("UPDATE polls SET question = ?, anonymous = ? WHERE id = ?", req.Question, boolToInt(req.Anonymous), pollID)
		if err != nil {
			http.Error(w, "DB error", http.StatusInternalServerError)
			return
		}
		// Replace options simply: delete and insert
		_, _ = db.Exec("DELETE FROM options WHERE poll_id = ?", pollID)
		for _, text := range req.Options {
			text = strings.TrimSpace(text)
			if text == "" {
				continue
			}
			_, _ = db.Exec("INSERT INTO options(id, poll_id, text) VALUES(?,?,?)", uuid.New().String(), pollID, text)
		}
		json.NewEncoder(w).Encode(map[string]string{"status": "updated"})
	}
}

func MakeDeletePoll(db *sql.DB) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		pollID := chi.URLParam(r, "pollID")
		_, err := db.Exec("DELETE FROM polls WHERE id = ?", pollID)
		if err != nil {
			http.Error(w, "DB error", http.StatusInternalServerError)
			return
		}
		w.WriteHeader(http.StatusNoContent)
	}
}

func MakeVotePoll(db *sql.DB) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		pollID := chi.URLParam(r, "pollID")
		var body struct {
			Option string `json:"option"`
		}
		if err := json.NewDecoder(r.Body).Decode(&body); err != nil || strings.TrimSpace(body.Option) == "" {
			http.Error(w, "Invalid vote data", http.StatusBadRequest)
			return
		}
		// find option id by text
		var optionID string
		err := db.QueryRow("SELECT id FROM options WHERE poll_id = ? AND text = ?", pollID, body.Option).Scan(&optionID)
		if err != nil {
			http.Error(w, "Option not found", http.StatusBadRequest)
			return
		}
		var anonymous int
		_ = db.QueryRow("SELECT anonymous FROM polls WHERE id = ?", pollID).Scan(&anonymous)
		var voter interface{}
		if anonymous == 0 { // non-anonymous -> require auth
			email, err := GetEmailFromRequest(r)
			if err != nil {
				http.Error(w, "Unauthorized", http.StatusUnauthorized)
				return
			}
			voter = email
		} else {
			voter = nil
		}
		_, err = db.Exec("INSERT INTO votes(id, poll_id, option_id, user_email) VALUES(?,?,?,?)", uuid.New().String(), pollID, optionID, voter)
		if err != nil {
			http.Error(w, "DB error", http.StatusInternalServerError)
			return
		}
		w.WriteHeader(http.StatusOK)
		w.Write([]byte("Vote registered"))
	}
}

func MakePollResults(db *sql.DB) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		pollID := chi.URLParam(r, "pollID")
		// counts by option text
		rows, err := db.Query(`
            SELECT o.text, COUNT(v.id) as c
            FROM options o
            LEFT JOIN votes v ON v.option_id = o.id
            WHERE o.poll_id = ?
            GROUP BY o.id, o.text
            ORDER BY o.rowid
        `, pollID)
		if err != nil {
			http.Error(w, "DB error", http.StatusInternalServerError)
			return
		}
		defer rows.Close()
		results := map[string]int{}
		for rows.Next() {
			var t string
			var c int
			rows.Scan(&t, &c)
			results[t] = c
		}

		var anonymous int
		_ = db.QueryRow("SELECT anonymous FROM polls WHERE id = ?", pollID).Scan(&anonymous)
		resp := map[string]interface{}{"pollID": pollID, "results": results}
		if anonymous == 0 {
			vrows, err := db.Query(`
                SELECT v.user_email, o.text
                FROM votes v JOIN options o ON o.id = v.option_id
                WHERE v.poll_id = ? AND v.user_email IS NOT NULL
                ORDER BY v.created_at DESC
            `, pollID)
			if err == nil {
				voters := []map[string]string{}
				for vrows.Next() {
					var email, text string
					vrows.Scan(&email, &text)
					voters = append(voters, map[string]string{"email": email, "option": text})
				}
				_ = vrows.Close()
				resp["voters"] = voters
			}
		}
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(resp)
	}
}

func boolToInt(b bool) int {
	if b {
		return 1
	}
	return 0
}
