package router

import (
	"database/sql"
	"net/http"

	"polling-system/backend/handlers"

	"github.com/go-chi/chi/v5"
)

func NewRouter(db *sql.DB) *chi.Mux {
	r := chi.NewRouter()

	r.Get("/", func(w http.ResponseWriter, r *http.Request) {
		w.Write([]byte("Welcome to the Polling System API"))
	})

	// wire handlers with db
	r.Post("/register", handlers.MakeRegister(db))
	r.Post("/login", handlers.MakeLogin(db))

	r.Route("/polls", func(r chi.Router) {
		r.Get("/", handlers.MakeGetPolls(db))
		r.Post("/", handlers.MakeCreatePoll(db))
		r.Get("/{pollID}", handlers.MakeGetPoll(db))
		r.Put("/{pollID}", handlers.MakeUpdatePoll(db))
		r.Delete("/{pollID}", handlers.MakeDeletePoll(db))

		r.Post("/{pollID}/vote", handlers.MakeVotePoll(db))
		r.Get("/{pollID}/results", handlers.MakePollResults(db))
	})

	return r
}
