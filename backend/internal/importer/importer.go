// Package importer reads the old JSON files and the seed files.
package importer

import (
	"bufio"
	"encoding/json"
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"slices"
	"strings"

	"aptitude/backend/internal/model"
)

type item struct {
	Text  string   `json:"text"`
	Ctx   string   `json:"ctx"`
	Opts  []string `json:"opts"`
	Ans   int      `json:"ans"`
	Why   string   `json:"why"`
	Fixed bool     `json:"fixed"`
	Trait string   `json:"trait"`
	Key   int      `json:"key"`
	// optional, "normal" or "hard"
	Difficulty string `json:"difficulty"`
	Note       string `json:"note"`
}

// Categories whose topic needs no seed entry.
var fixedTopics = map[string]string{
	"numerical": "numerical", "verbal": "verbal", "critical": "critical-thinking",
	"abstract": "abstract", "personality": "personality",
	"momo_dsa": "dsa", "momo_java": "java", "momo_db": "database",
	"momo_os": "operating-system", "momo_net": "networking",
}

func readJSON(path string, v any) error {
	b, err := os.ReadFile(path)
	if err != nil {
		return err
	}
	if err := json.Unmarshal(b, v); err != nil {
		return fmt.Errorf("%s: %w", path, err)
	}
	return nil
}

// Load reads questions.json, backend/seed and answers.jsonl from the source directory.
func Load(source string) (model.Data, error) {
	var d model.Data
	var file map[string]json.RawMessage
	var mock map[string]json.RawMessage
	var seed map[string]string
	if err := readJSON(filepath.Join(source, "questions.json"), &file); err != nil {
		return d, err
	}
	if err := json.Unmarshal(file["mock"], &mock); err != nil {
		return d, fmt.Errorf("questions.json mock: %w", err)
	}
	delete(file, "mock")
	delete(file, "learn") // replaced by seed/notes.json
	if err := readJSON(filepath.Join(source, "backend", "seed", "topics.json"), &seed); err != nil {
		return d, err
	}
	if err := readJSON(filepath.Join(source, "backend", "seed", "notes.json"), &d.Notes); err != nil {
		return d, err
	}

	byText := map[string]map[string]bool{} // question text -> topics
	byCat := map[string]map[string]bool{}  // category -> topics
	add := func(m map[string]map[string]bool, k, v string) {
		if m[k] == nil {
			m[k] = map[string]bool{}
		}
		m[k][v] = true
	}

	for _, pool := range []struct {
		name string
		cats map[string]json.RawMessage
	}{{"practice", file}, {"mock", mock}} {
		// sorted, so ids are the same on every import
		names := make([]string, 0, len(pool.cats))
		for cat := range pool.cats {
			names = append(names, cat)
		}
		slices.Sort(names)
		for _, cat := range names {
			if cat == "platform_company" {
				continue
			}
			var items []item
			if err := json.Unmarshal(pool.cats[cat], &items); err != nil {
				return d, fmt.Errorf("%s %s: %w", pool.name, cat, err)
			}
			for i, it := range items {
				id := fmt.Sprintf("%s/%s/%d", pool.name, cat, i)
				if cat == "personality" {
					if it.Text == "" || it.Trait == "" || (it.Key != 1 && it.Key != -1) {
						return d, fmt.Errorf("%s: bad personality item", id)
					}
					d.Personality = append(d.Personality, model.PersonalityItem{Text: it.Text, Trait: it.Trait, Key: it.Key})
					continue
				}
				topic, ok := fixedTopics[cat]
				if !ok {
					if topic, ok = seed[id]; !ok {
						return d, fmt.Errorf("%s: no entry in seed/topics.json", id)
					}
				}
				if topic == "drop" {
					continue
				}
				// argument questions keep the whole prompt in ctx
				if it.Text+it.Ctx == "" || it.Ans < 0 || it.Ans >= len(it.Opts) {
					return d, fmt.Errorf("%s: bad question", id)
				}
				difficulty := "normal"
				if cat == "platform_hard" {
					difficulty = "hard"
				}
				if it.Difficulty != "" {
					if it.Difficulty != "normal" && it.Difficulty != "hard" {
						return d, fmt.Errorf("%s: bad difficulty %q", id, it.Difficulty)
					}
					difficulty = it.Difficulty
				}
				d.Questions = append(d.Questions, model.Question{
					Topic: topic, Pool: pool.name, Difficulty: difficulty, Context: it.Ctx, Text: it.Text,
					Options: it.Opts, Answer: it.Ans, Explanation: it.Why, FixedOrder: it.Fixed, Note: it.Note,
				})
				if it.Text != "" {
					add(byText, it.Text, topic)
				}
				add(byCat, cat, topic)
			}
		}
	}

	only := func(m map[string]bool) string {
		if len(m) == 1 {
			for k := range m {
				return k
			}
		}
		return ""
	}
	f, err := os.Open(filepath.Join(source, "answers.jsonl"))
	if errors.Is(err, fs.ErrNotExist) {
		return d, nil
	} else if err != nil {
		return d, err
	}
	defer f.Close()
	lines := bufio.NewScanner(f)
	lines.Buffer(nil, 1<<20)
	for n := 1; lines.Scan(); n++ {
		if strings.TrimSpace(lines.Text()) == "" {
			continue
		}
		var row struct {
			At, Mode, Cat, Q, Rule, Answer string
			Chosen                         *string
			OK                             bool
			Sec                            int
		}
		if err := json.Unmarshal(lines.Bytes(), &row); err != nil {
			return d, fmt.Errorf("answers.jsonl line %d: %w", n, err)
		}
		if row.Cat == "platform_company" {
			continue
		}
		topic := only(byText[row.Q])
		if topic == "" {
			topic = fixedTopics[row.Cat]
		}
		if topic == "" {
			topic = only(byCat[row.Cat])
		}
		d.Answers = append(d.Answers, model.Answer{
			At: row.At, Mode: row.Mode, Topic: topic, Question: row.Q, Explanation: row.Rule,
			Chosen: row.Chosen, Correct: row.Answer, OK: row.OK, Sec: row.Sec,
		})
	}
	return d, lines.Err()
}
