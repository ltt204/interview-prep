package service

import (
	"slices"

	"aptitude/backend/internal/model"
)

type sectionDef struct {
	title, kind string
	n, minutes  int
	// pick draws the questions; nil for abstract, which the browser generates.
	pick func(s *Service) ([]any, error)
}

type mockDef struct {
	id, name string
	sections []sectionDef
}

var mockDefs = []mockDef{
	{"cognitive", "Cognitive", []sectionDef{
		reasoning("Numerical Reasoning", "numerical", 12, 10),
		reasoning("Verbal Reasoning", "verbal", 15, 10),
		abstract(50, 10),
		reasoning("Critical Thinking", "critical-thinking", 16, 12),
	}},
	{"personality-abstract", "Personality + abstract", []sectionDef{
		{"Workplace personality", "personality", 40, 8, func(s *Service) ([]any, error) { return s.personality(40) }},
		abstract(25, 12),
	}},
	{"momo-technical", "MoMo SWE technical (guessed format)", []sectionDef{
		practice("DSA and complexity", "momo-dsa", 10, 12),
		practice("Database and SQL", "momo-database", 6, 5),
		practice("Operating system", "momo-os", 5, 4),
		practice("Network and HTTP", "momo-network", 5, 4),
	}},
	{"technical", "Technical", []sectionDef{
		{"Technical", "questions", 25, 10, func(s *Service) ([]any, error) {
			tech, err := s.technical("normal", 22)
			if err != nil {
				return nil, err
			}
			num, err := s.repo.Questions("mock", "numerical", "")
			if err != nil {
				return nil, err
			}
			all := append(tech, sample(num, 3)...)
			return anys(group(sample(all, len(all)))), nil
		}},
	}},
	{"technical-hard", "Technical hard", []sectionDef{
		{"Technical (hard)", "questions", 20, 10, func(s *Service) ([]any, error) {
			qs, err := s.technical("hard", 20)
			return anys(group(qs)), err
		}},
	}},
}

func reasoning(title, topic string, n, minutes int) sectionDef {
	return fromPool("mock", title, topic, n, minutes)
}

// practice is for topics that have no questions in the mock pool.
func practice(title, topic string, n, minutes int) sectionDef {
	return fromPool("practice", title, topic, n, minutes)
}

func fromPool(pool, title, topic string, n, minutes int) sectionDef {
	return sectionDef{title, "questions", n, minutes, func(s *Service) ([]any, error) {
		qs, err := s.repo.Questions(pool, topic, "")
		return anys(group(sample(qs, n))), err
	}}
}

func abstract(n, minutes int) sectionDef {
	return sectionDef{"Abstract Reasoning", "abstract", n, minutes, nil}
}

// technical draws n mock questions from the technical topic group.
func (s *Service) technical(difficulty string, n int) ([]model.Question, error) {
	topics, err := s.repo.Topics()
	if err != nil {
		return nil, err
	}
	qs, err := s.repo.Questions("mock", "", difficulty)
	if err != nil {
		return nil, err
	}
	qs = slices.DeleteFunc(qs, func(q model.Question) bool {
		return !slices.ContainsFunc(topics, func(t model.Topic) bool { return t.Slug == q.Topic && t.Group == "technical" })
	})
	return sample(qs, n), nil
}

func (d mockDef) model() model.Mock {
	m := model.Mock{ID: d.id, Name: d.name}
	for _, s := range d.sections {
		m.Sections = append(m.Sections, model.Section{Title: s.title, Kind: s.kind, N: s.n, Minutes: s.minutes})
	}
	return m
}

// Mocks lists the mocks without questions.
func (s *Service) Mocks() []model.Mock {
	out := []model.Mock{}
	for _, d := range mockDefs {
		out = append(out, d.model())
	}
	return out
}

// Mock returns one mock with freshly sampled questions.
func (s *Service) Mock(id string) (model.Mock, error) {
	i := slices.IndexFunc(mockDefs, func(d mockDef) bool { return d.id == id })
	if i < 0 {
		return model.Mock{}, ErrNotFound
	}
	m := mockDefs[i].model()
	for j, sec := range mockDefs[i].sections {
		m.Sections[j].Questions = []any{}
		if sec.pick == nil {
			continue
		}
		qs, err := sec.pick(s)
		if err != nil {
			return model.Mock{}, err
		}
		m.Sections[j].Questions = qs
	}
	return m, nil
}
