// Command server serves the API and the built frontend on 127.0.0.1.
package main

import (
	"cmp"
	"flag"
	"log"
	"net/http"
	"os"
	"time"

	"aptitude/backend/internal/handler"
	"aptitude/backend/internal/repository"
	"aptitude/backend/internal/service"
)

func main() {
	db := flag.String("db", "data/aptitude.db", "SQLite database")
	static := flag.String("static", "../frontend/out", "built frontend")
	flag.Parse()

	// opening would silently create an empty database
	if _, err := os.Stat(*db); err != nil {
		log.Fatalf("%v (run cmd/import first)", err)
	}
	repo, err := repository.Open(*db)
	if err != nil {
		log.Fatal(err)
	}
	defer repo.Close()

	srv := &http.Server{
		Addr:         "127.0.0.1:" + cmp.Or(os.Getenv("PORT"), "8000"),
		Handler:      handler.New(service.New(repo), *static),
		ReadTimeout:  10 * time.Second,
		WriteTimeout: 30 * time.Second,
		IdleTimeout:  time.Minute,
	}
	log.Printf("listening on http://%s", srv.Addr)
	log.Fatal(srv.ListenAndServe())
}
