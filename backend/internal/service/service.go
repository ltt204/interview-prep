// Package service does sampling, mock assembly and stats.
package service

import (
	"errors"
	"math/rand/v2"
	"slices"
	"time"

	"aptitude/backend/internal/model"
	"aptitude/backend/internal/repository"
)

var (
	ErrNotFound = errors.New("not found")
	// ErrInvalid is wrapped by every error caused by bad input.
	ErrInvalid = errors.New("invalid request")
)

type invalid string

func (e invalid) Error() string { return string(e) }
func (e invalid) Unwrap() error { return ErrInvalid }

type Service struct{ repo *repository.Repo }

func New(repo *repository.Repo) *Service { return &Service{repo} }

func (s *Service) Topics() ([]model.Topic, error) {
	all, err := s.repo.Topics()
	if err != nil {
		return nil, err
	}
	out := []model.Topic{}
	for _, t := range all {
		t.Generated = t.Slug == "abstract"
		if t.Generated || t.QuestionCount > 0 {
			out = append(out, t)
		}
	}
	return out, nil
}

func (s *Service) topic(slug string) (model.Topic, error) {
	all, err := s.repo.Topics()
	if err != nil {
		return model.Topic{}, err
	}
	i := slices.IndexFunc(all, func(t model.Topic) bool { return t.Slug == slug })
	if i < 0 {
		return model.Topic{}, ErrNotFound
	}
	return all[i], nil
}

// NoteQuestions returns up to n random practice questions taught by a note.
func (s *Service) NoteQuestions(note string, n int) ([]any, error) {
	if n < 1 || n > 100 {
		return nil, invalid("n must be 1..100")
	}
	qs, err := s.repo.NoteQuestions(note)
	if err != nil {
		return nil, err
	}
	return anys(group(sample(qs, n))), nil
}

// Questions returns up to n random practice questions (or personality items) of a topic.
func (s *Service) Questions(topic string, n int, difficulty string) ([]any, error) {
	if topic == "" {
		return nil, invalid("topic is required")
	}
	if n < 1 || n > 100 {
		return nil, invalid("n must be 1..100")
	}
	if difficulty != "" && difficulty != "normal" && difficulty != "hard" {
		return nil, invalid("difficulty must be normal or hard")
	}
	if _, err := s.topic(topic); err != nil {
		return nil, err
	}
	if topic == "personality" {
		if n%10 != 0 {
			return nil, invalid("n must be a multiple of 10 for personality")
		}
		return s.personality(n)
	}
	qs, err := s.repo.Questions("practice", topic, difficulty)
	if err != nil {
		return nil, err
	}
	return anys(group(sample(qs, n))), nil
}

// personality picks the same number of items per trait and per key.
func (s *Service) personality(n int) ([]any, error) {
	items, err := s.repo.Personality()
	if err != nil {
		return nil, err
	}
	type cell struct {
		trait string
		key   int
	}
	taken := map[cell]int{}
	out := []any{}
	for _, p := range sample(items, len(items)) {
		if c := (cell{p.Trait, p.Key}); taken[c] < n/10 {
			taken[c]++
			out = append(out, p)
		}
	}
	return out, nil
}

func (s *Service) Notes(topic string) ([]model.Note, error) {
	if topic != "" {
		if _, err := s.topic(topic); err != nil {
			return nil, err
		}
	}
	return s.repo.Notes(topic)
}

func (s *Service) Stats() ([]model.Stat, error) { return s.repo.Stats() }

// Log validates and stores answers; the server sets the timestamp.
func (s *Service) Log(answers []model.Answer) error {
	if len(answers) > 500 {
		return invalid("too many rows")
	}
	topics, err := s.repo.Topics()
	if err != nil {
		return err
	}
	now := time.Now().UTC().Format("2006-01-02T15:04:05.000Z")
	for i := range answers {
		a := &answers[i]
		switch {
		// question may be empty: argument questions have no text
		case a.Mode == "" || a.Correct == "":
			return invalid("mode and correct are required")
		case a.Sec < 0 || a.Sec > 86400:
			return invalid("sec out of range")
		case a.Topic != "" && !slices.ContainsFunc(topics, func(t model.Topic) bool { return t.Slug == a.Topic }):
			return invalid("unknown topic")
		}
		a.At = now
	}
	return s.repo.AddAnswers(answers)
}

// sample returns up to n items in random order; it reorders items in place.
func sample[T any](items []T, n int) []T {
	rand.Shuffle(len(items), func(i, j int) { items[i], items[j] = items[j], items[i] })
	return items[:min(n, len(items))]
}

// group moves questions sharing a non-empty context next to the first of them.
func group(qs []model.Question) []model.Question {
	first := map[string]int{}
	rank := make(map[int64]int, len(qs))
	for i, q := range qs {
		rank[q.ID] = i
		if q.Context == "" {
			continue
		}
		if f, ok := first[q.Context]; ok {
			rank[q.ID] = f
		} else {
			first[q.Context] = i
		}
	}
	slices.SortStableFunc(qs, func(a, b model.Question) int { return rank[a.ID] - rank[b.ID] })
	return qs
}

func anys[T any](in []T) []any {
	out := make([]any, len(in))
	for i, v := range in {
		out[i] = v
	}
	return out
}
