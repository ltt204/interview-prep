// Package handler is the HTTP layer.
package handler

import (
	"encoding/json"
	"errors"
	"io"
	"io/fs"
	"log"
	"net/http"
	"strconv"

	"aptitude/backend/internal/model"
	"aptitude/backend/internal/service"
)

const maxBody = 200_000

// New serves /api and the files in static, nothing else.
func New(s *service.Service, static string) http.Handler {
	mux := http.NewServeMux()
	get := func(pattern string, f func(*http.Request) (any, error)) {
		mux.HandleFunc("GET "+pattern, func(w http.ResponseWriter, r *http.Request) {
			v, err := f(r)
			if err != nil {
				fail(w, err)
				return
			}
			reply(w, http.StatusOK, v)
		})
	}
	get("/api/topics", func(*http.Request) (any, error) { return s.Topics() })
	get("/api/questions", func(r *http.Request) (any, error) {
		q := r.URL.Query()
		n, _ := strconv.Atoi(q.Get("n")) // 0 on error, which the service rejects
		if note := q.Get("note"); note != "" {
			return s.NoteQuestions(note, n)
		}
		return s.Questions(q.Get("topic"), n, q.Get("difficulty"))
	})
	get("/api/notes", func(r *http.Request) (any, error) { return s.Notes(r.URL.Query().Get("topic")) })
	get("/api/mocks", func(*http.Request) (any, error) { return s.Mocks(), nil })
	get("/api/mocks/{id}", func(r *http.Request) (any, error) { return s.Mock(r.PathValue("id")) })
	get("/api/stats", func(*http.Request) (any, error) { return s.Stats() })
	mux.HandleFunc("POST /api/answers", func(w http.ResponseWriter, r *http.Request) {
		var rows []model.Answer
		// Unmarshal, unlike Decode, rejects trailing data.
		body, err := io.ReadAll(http.MaxBytesReader(w, r.Body, maxBody))
		if err == nil {
			err = json.Unmarshal(body, &rows)
		}
		if err != nil || rows == nil {
			reply(w, http.StatusBadRequest, map[string]string{"error": "body must be a JSON array of answers, at most 200000 bytes"})
			return
		}
		if err := s.Log(rows); err != nil {
			fail(w, err)
			return
		}
		w.WriteHeader(http.StatusNoContent)
	})
	mux.HandleFunc("/api/", func(w http.ResponseWriter, _ *http.Request) { fail(w, service.ErrNotFound) })
	mux.Handle("/", http.FileServer(noList{http.Dir(static)}))
	return mux
}

// noList hides directory listings: a directory is served only if it has an index.html.
type noList struct{ http.FileSystem }

func (n noList) Open(name string) (http.File, error) {
	f, err := n.FileSystem.Open(name)
	if err != nil {
		return nil, err
	}
	info, err := f.Stat()
	if err == nil && info.IsDir() {
		index, indexErr := n.FileSystem.Open(name + "/index.html")
		if indexErr != nil {
			f.Close()
			return nil, fs.ErrNotExist
		}
		index.Close()
	}
	return f, nil
}

func fail(w http.ResponseWriter, err error) {
	status, msg := http.StatusInternalServerError, "internal error"
	switch {
	case errors.Is(err, service.ErrNotFound):
		status, msg = http.StatusNotFound, err.Error()
	case errors.Is(err, service.ErrInvalid):
		status, msg = http.StatusBadRequest, err.Error()
	default:
		log.Print(err)
	}
	reply(w, status, map[string]string{"error": msg})
}

func reply(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	if err := json.NewEncoder(w).Encode(v); err != nil {
		log.Print(err)
	}
}
