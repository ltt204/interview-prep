// Package repository is the only place with SQL.
package repository

import (
	"database/sql"
	"encoding/json"
	"errors"

	_ "modernc.org/sqlite"

	"aptitude/backend/internal/model"
	"aptitude/backend/migrations"
)

type Repo struct{ db *sql.DB }

// Open opens the database file and applies the schema.
func Open(path string) (*Repo, error) {
	db, err := sql.Open("sqlite", path+"?_pragma=foreign_keys(1)&_pragma=busy_timeout(5000)")
	if err != nil {
		return nil, err
	}
	// One connection serialises writers, plenty for a single-user app.
	db.SetMaxOpenConns(1)
	if _, err := db.Exec(migrations.Init); err != nil {
		db.Close()
		return nil, err
	}
	return &Repo{db}, nil
}

func (r *Repo) Close() error { return r.db.Close() }

func query[T any](db *sql.DB, scan func(*sql.Rows, *T) error, q string, args ...any) ([]T, error) {
	rows, err := db.Query(q, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []T{} // encodes as [] rather than null
	for rows.Next() {
		var v T
		if err := scan(rows, &v); err != nil {
			return nil, err
		}
		out = append(out, v)
	}
	return out, rows.Err()
}

// Topics returns every topic with its practice question count.
func (r *Repo) Topics() ([]model.Topic, error) {
	return query(r.db, func(rs *sql.Rows, t *model.Topic) error {
		return rs.Scan(&t.Slug, &t.Name, &t.Group, &t.QuestionCount)
	}, `SELECT id, name, group_name,
		(SELECT COUNT(*) FROM questions q WHERE q.topic_id = t.id AND q.pool = 'practice')
		+ CASE WHEN id = 'personality' THEN (SELECT COUNT(*) FROM personality_items) ELSE 0 END
		FROM topics t ORDER BY t.rowid`)
}

// NoteQuestions returns the practice questions a note teaches.
func (r *Repo) NoteQuestions(note string) ([]model.Question, error) {
	return query(r.db, scanQuestion, selectQuestions+`
		WHERE pool = 'practice' AND id IN (SELECT question_id FROM question_notes WHERE note_id = ?1)`, note)
}

func scanQuestion(rs *sql.Rows, q *model.Question) error {
	var opts string
	if err := rs.Scan(&q.ID, &q.Topic, &q.Difficulty, &q.Context, &q.Text, &opts, &q.Answer, &q.Explanation, &q.FixedOrder); err != nil {
		return err
	}
	return json.Unmarshal([]byte(opts), &q.Options)
}

const selectQuestions = `SELECT id, topic_id, difficulty, context, text, options, answer, explanation, fixed_order
		FROM questions`

// Questions returns a pool, optionally narrowed by topic and difficulty (empty means any).
func (r *Repo) Questions(pool, topic, difficulty string) ([]model.Question, error) {
	return query(r.db, scanQuestion, selectQuestions+`
		WHERE pool = ?1 AND (?2 = '' OR topic_id = ?2) AND (?3 = '' OR difficulty = ?3)`,
		pool, topic, difficulty)
}

func (r *Repo) Personality() ([]model.PersonalityItem, error) {
	return query(r.db, func(rs *sql.Rows, p *model.PersonalityItem) error {
		p.Topic = "personality"
		return rs.Scan(&p.ID, &p.Text, &p.Trait, &p.Key)
	}, `SELECT id, text, trait, key FROM personality_items`)
}

func (r *Repo) Notes(topic string) ([]model.Note, error) {
	return query(r.db, func(rs *sql.Rows, n *model.Note) error {
		return rs.Scan(&n.ID, &n.Topic, &n.Title, &n.HTML, &n.QuestionCount)
	}, `SELECT id, topic_id, title, html,
		(SELECT COUNT(*) FROM question_notes qn JOIN questions q ON q.id = qn.question_id
			WHERE qn.note_id = notes.id AND q.pool = 'practice')
		FROM notes WHERE ?1 = '' OR topic_id = ?1 ORDER BY sort`, topic)
}

func (r *Repo) Stats() ([]model.Stat, error) {
	return query(r.db, func(rs *sql.Rows, s *model.Stat) error {
		return rs.Scan(&s.Topic, &s.Correct, &s.Total)
	}, `SELECT a.topic_id, SUM(a.ok), COUNT(*) FROM answers a JOIN topics t ON t.id = a.topic_id
		WHERE a.topic_id <> 'personality' GROUP BY a.topic_id ORDER BY t.rowid`)
}

func (r *Repo) AddAnswers(answers []model.Answer) error {
	tx, err := r.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()
	if err := insertAnswers(tx, answers); err != nil {
		return err
	}
	return tx.Commit()
}

func insertAnswers(tx *sql.Tx, answers []model.Answer) error {
	for _, a := range answers {
		if _, err := tx.Exec(`INSERT INTO answers (at, mode, topic_id, question, explanation, chosen, correct, ok, sec)
			VALUES (?, ?, NULLIF(?, ''), ?, ?, ?, ?, ?, ?)`,
			a.At, a.Mode, a.Topic, a.Question, a.Explanation, a.Chosen, a.Correct, a.OK, a.Sec); err != nil {
			return err
		}
	}
	return nil
}

var ErrNotEmpty = errors.New("database is not empty")

// Import writes all data in one transaction, only into an empty database.
func (r *Repo) Import(d model.Data) error {
	tx, err := r.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()

	var rows int
	if err := tx.QueryRow(`SELECT (SELECT COUNT(*) FROM questions) + (SELECT COUNT(*) FROM personality_items)
		+ (SELECT COUNT(*) FROM notes) + (SELECT COUNT(*) FROM answers)`).Scan(&rows); err != nil {
		return err
	}
	if rows > 0 {
		return ErrNotEmpty
	}
	for _, q := range d.Questions {
		opts, err := json.Marshal(q.Options)
		if err != nil {
			return err
		}
		res, err := tx.Exec(`INSERT INTO questions (topic_id, pool, difficulty, context, text, options, answer, explanation, fixed_order)
			VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
			q.Topic, q.Pool, q.Difficulty, q.Context, q.Text, string(opts), q.Answer, q.Explanation, q.FixedOrder)
		if err != nil {
			return err
		}
		if q.Note == "" {
			continue
		}
		id, err := res.LastInsertId()
		if err != nil {
			return err
		}
		if _, err := tx.Exec(`INSERT INTO question_notes (question_id, note_id) VALUES (?, ?)`, id, q.Note); err != nil {
			return err
		}
	}
	for _, p := range d.Personality {
		if _, err := tx.Exec(`INSERT INTO personality_items (text, trait, key) VALUES (?, ?, ?)`, p.Text, p.Trait, p.Key); err != nil {
			return err
		}
	}
	for i, n := range d.Notes {
		if _, err := tx.Exec(`INSERT INTO notes (id, topic_id, title, html, sort) VALUES (?, ?, ?, ?, ?)`,
			n.ID, n.Topic, n.Title, n.HTML, i); err != nil {
			return err
		}
	}
	if err := insertAnswers(tx, d.Answers); err != nil {
		return err
	}
	return tx.Commit()
}
