package handler_test

import (
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"aptitude/backend/internal/handler"
	"aptitude/backend/internal/importer"
	"aptitude/backend/internal/model"
	"aptitude/backend/internal/repository"
	"aptitude/backend/internal/service"
)

func write(t *testing.T, path, body string) {
	t.Helper()
	os.MkdirAll(filepath.Dir(path), 0o755)
	if err := os.WriteFile(path, []byte(body), 0o644); err != nil {
		t.Fatal(err)
	}
}

// setup imports a small fixture and returns the handler and its repository.
func setup(t *testing.T) (http.Handler, *repository.Repo, model.Data) {
	t.Helper()
	dir := t.TempDir()
	q := func(text, ctx string) string {
		return fmt.Sprintf(`{"text":%q,"ctx":%q,"opts":["a","b"],"ans":1,"why":"w"}`, text, ctx)
	}
	var pers []string
	for _, trait := range []string{"E", "A", "O", "C", "S"} {
		for i := range 8 {
			pers = append(pers, fmt.Sprintf(`{"text":"p","trait":%q,"key":%d}`, trait, 1-2*(i%2)))
		}
	}
	list := func(s ...string) string { return "[" + strings.Join(s, ",") + "]" }
	write(t, filepath.Join(dir, "questions.json"), `{"learn":[],"personality":`+list(pers...)+`,
		"numerical":`+list(q("n1", ""))+`,
		"docker":`+list(q("d1", ""))+`,
		"momo_dsa":`+list(strings.Replace(q("md", ""), "{", `{"note":"s",`, 1))+`,
		"platform_company":`+list(q("c1", ""))+`,
		"platform_tech":`+list(q("t1", "s"), q("t2", ""), q("t3", "s"), q("gone", ""))+`,
		"mock":{"platform_company":[],"platform_tech":`+list(q("m1", ""))+`,"platform_hard":`+list(q("h1", ""))+`,"numerical":`+list(q("mn", ""))+`}}`)
	write(t, filepath.Join(dir, "backend/seed/topics.json"), `{"practice/docker/0":"devops",
		"practice/platform_tech/0":"dsa","practice/platform_tech/1":"dsa","practice/platform_tech/2":"dsa","practice/platform_tech/3":"drop",
		"mock/platform_tech/0":"dsa","mock/platform_hard/0":"database"}`)
	write(t, filepath.Join(dir, "backend/seed/notes.json"), `[{"id":"s","topic":null,"title":"S","html":"<p>"},{"id":"d","topic":"devops","title":"D","html":""}]`)
	row := func(cat, q string, ok bool) string {
		return fmt.Sprintf(`{"at":"x","mode":"train","cat":%q,"q":%q,"rule":"r","chosen":null,"answer":"b","ok":%v,"sec":1}`+"\n", cat, q, ok)
	}
	write(t, filepath.Join(dir, "answers.jsonl"),
		row("platform_company", "c1", true)+ // skipped
			row("platform_tech", "t1", true)+ // by text
			row("docker", "old text", false)+ // by category
			row("platform_tech", "old text", false)+ // ambiguous (dsa only here, so dsa)
			row("unknown", "old text", false)) // NULL

	data, err := importer.Load(dir)
	if err != nil {
		t.Fatal(err)
	}
	repo, err := repository.Open(filepath.Join(dir, "test.db"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { repo.Close() })
	if err := repo.Import(data); err != nil {
		t.Fatal(err)
	}
	static := filepath.Join(dir, "dist")
	write(t, filepath.Join(static, "index.html"), "home")
	write(t, filepath.Join(static, "assets/a.js"), "js")
	return handler.New(service.New(repo), static), repo, data
}

func do(h http.Handler, method, url, body string) *httptest.ResponseRecorder {
	w := httptest.NewRecorder()
	h.ServeHTTP(w, httptest.NewRequest(method, url, strings.NewReader(body)))
	return w
}

func get[T any](t *testing.T, h http.Handler, url string) T {
	t.Helper()
	w := do(h, "GET", url, "")
	var v T
	if err := json.Unmarshal(w.Body.Bytes(), &v); w.Code != 200 || err != nil {
		t.Fatalf("%s: %d %s", url, w.Code, w.Body)
	}
	return v
}

func TestImport(t *testing.T) {
	_, repo, data := setup(t)
	if len(data.Questions) != 9 || len(data.Personality) != 40 || len(data.Notes) != 2 || len(data.Answers) != 4 {
		t.Fatal(len(data.Questions), len(data.Personality), len(data.Notes), len(data.Answers))
	}
	var topics []string
	for _, a := range data.Answers {
		topics = append(topics, a.Topic)
	}
	if got := strings.Join(topics, ","); got != "dsa,devops,dsa," {
		t.Fatal(got)
	}
	if err := repo.Import(data); !errors.Is(err, repository.ErrNotEmpty) {
		t.Fatal("second import:", err)
	}
}

func TestReads(t *testing.T) {
	h, _, _ := setup(t)

	var slugs []string
	for _, x := range get[[]model.Topic](t, h, "/api/topics") {
		slugs = append(slugs, fmt.Sprintf("%s:%d", x.Slug, x.QuestionCount))
	}
	if got := strings.Join(slugs, " "); got != "dsa:4 devops:1 numerical:1 abstract:0 personality:40" {
		t.Fatal(got)
	}

	for range 20 {
		qs := get[[]model.Question](t, h, "/api/questions?topic=dsa&n=100")
		a := strings.Join([]string{qs[0].Context, qs[1].Context, qs[2].Context, qs[3].Context}, "|")
		if len(qs) != 4 || !strings.Contains(a, "s|s") {
			t.Fatal("context split", a)
		}
	}
	if qs := get[[]model.Question](t, h, "/api/questions?note=s&n=10"); len(qs) != 1 || qs[0].Text != "md" {
		t.Fatal("note questions", qs)
	}
	if n := get[[]model.Note](t, h, "/api/notes"); n[0].QuestionCount != 1 || n[1].QuestionCount != 0 {
		t.Fatal("note counts", n)
	}
	items := get[[]model.PersonalityItem](t, h, "/api/questions?topic=personality&n=20")
	count := map[string]int{}
	for _, p := range items {
		count[fmt.Sprint(p.Trait, p.Key)]++
	}
	if len(items) != 20 || len(count) != 10 {
		t.Fatal(count)
	}
	if n := get[[]model.Note](t, h, "/api/notes?topic=devops"); len(n) != 1 || n[0].ID != "d" {
		t.Fatal(n)
	}

	if body := do(h, "GET", "/api/mocks", "").Body.String(); strings.Contains(body, `"questions":`) {
		t.Fatal("list has questions")
	}
	m := get[model.Mock](t, h, "/api/mocks/technical")
	if len(m.Sections[0].Questions) != 2 { // m1 + mn; h1 is hard
		t.Fatal(m.Sections[0].Questions)
	}
	if body := do(h, "GET", "/api/mocks/cognitive", "").Body.String(); !strings.Contains(body, `"kind":"abstract","n":50,"minutes":10,"questions":[]`) {
		t.Fatal(body)
	}

	if s := get[model.Mock](t, h, "/api/mocks/momo-technical").Sections; len(s) != 4 || len(s[0].Questions) != 4 {
		t.Fatal(s) // every practice dsa question
	}

	// mock personality items have the same shape as practice ones
	body := do(h, "GET", "/api/mocks/personality-abstract", "").Body.String()
	if !strings.Contains(body, `"topic":"personality","text":"p","trait":`) {
		t.Fatal(body)
	}
	// options are never shuffled by the server
	for range 20 {
		for _, q := range get[[]model.Question](t, h, "/api/questions?topic=dsa&n=100") {
			if q.Options[0] != "a" || q.Answer != 1 {
				t.Fatal(q)
			}
		}
	}

	for url, code := range map[string]int{
		"/api/questions?n=5": 400, "/api/questions?topic=dsa&n=0": 400, "/api/questions?topic=dsa&n=101": 400,
		"/api/questions?topic=dsa&n=5&difficulty=x": 400, "/api/questions?topic=personality&n=15": 400,
		"/api/questions?topic=nope&n=5": 404, "/api/notes?topic=nope": 404, "/api/mocks/nope": 404, "/api/nope": 404,
		"/": 200, "/assets/a.js": 200, "/assets/": 404, "/test.db": 404,
	} {
		if w := do(h, "GET", url, ""); w.Code != code {
			t.Error(url, w.Code, w.Body)
		}
	}
}

func TestAnswersAndStats(t *testing.T) {
	h, _, _ := setup(t)
	row := `{"mode":"train","topic":"dsa","question":"q","explanation":"","chosen":null,"correct":"b","ok":true,"sec":2}`
	for body, code := range map[string]int{
		"": 400, "null": 400, "{}": 400, "[" + row + "] x": 400, "[{}]": 400,
		"[" + strings.Replace(row, "dsa", "nope", 1) + "]": 400,
		"[" + strings.Repeat(row+",", 500) + row + "]":     400,
		"[" + strings.Repeat(" ", 200_000) + "]":           400,
	} {
		if w := do(h, "POST", "/api/answers", body); w.Code != code {
			t.Error(body[:min(len(body), 60)], w.Code, w.Body)
		}
	}
	p := strings.Replace(row, "dsa", "personality", 1)
	if w := do(h, "POST", "/api/answers", "["+row+","+p+"]"); w.Code != 204 {
		t.Fatal(w.Code, w.Body)
	}
	got := fmt.Sprint(get[[]model.Stat](t, h, "/api/stats"))
	if got != "[{dsa 2 3} {devops 0 1}]" {
		t.Fatal(got)
	}
}
