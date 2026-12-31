// Command import fills an empty database from the old files.
package main

import (
	"flag"
	"log"
	"os"
	"path/filepath"

	"aptitude/backend/internal/importer"
	"aptitude/backend/internal/repository"
)

func main() {
	source := flag.String("source", "..", "directory with questions.json, answers.jsonl and backend/seed")
	db := flag.String("db", "data/aptitude.db", "SQLite database")
	flag.Parse()
	if err := run(*source, *db); err != nil {
		log.Fatal(err)
	}
}

func run(source, db string) error {
	data, err := importer.Load(source)
	if err != nil {
		return err
	}
	if err := os.MkdirAll(filepath.Dir(db), 0o755); err != nil {
		return err
	}
	repo, err := repository.Open(db)
	if err != nil {
		return err
	}
	defer repo.Close()
	if err := repo.Import(data); err != nil {
		return err
	}
	log.Printf("imported %d questions, %d personality items, %d notes, %d answers",
		len(data.Questions), len(data.Personality), len(data.Notes), len(data.Answers))
	return nil
}
