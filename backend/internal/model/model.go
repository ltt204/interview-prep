// Package model holds the types shared by all layers; JSON tags are the API.
package model

type Topic struct {
	Slug          string `json:"slug"`
	Name          string `json:"name"`
	Group         string `json:"group"`
	QuestionCount int    `json:"questionCount"`
	Generated     bool   `json:"generated"`
}

type Question struct {
	ID          int64    `json:"id"`
	Topic       string   `json:"topic"`
	Difficulty  string   `json:"difficulty"`
	Context     string   `json:"context"`
	Text        string   `json:"text"`
	Options     []string `json:"options"`
	Answer      int      `json:"answer"`
	Explanation string   `json:"explanation"`
	FixedOrder  bool     `json:"fixedOrder"`
	Pool        string   `json:"-"`
	Note        string   `json:"-"`
}

type PersonalityItem struct {
	ID    int64  `json:"id"`
	Topic string `json:"topic"`
	Text  string `json:"text"`
	Trait string `json:"trait"`
	Key   int    `json:"key"`
}

type Note struct {
	ID    string  `json:"id"`
	Topic *string `json:"topic"`
	Title string  `json:"title"`
	HTML  string  `json:"html"`
	// practice questions this note teaches
	QuestionCount int `json:"questionCount"`
}

type Section struct {
	Title   string `json:"title"`
	Kind    string `json:"kind"`
	N       int    `json:"n"`
	Minutes int    `json:"minutes"`
	// nil in the mock list, so the field is left out there.
	Questions []any `json:"questions,omitzero"`
}

type Mock struct {
	ID       string    `json:"id"`
	Name     string    `json:"name"`
	Sections []Section `json:"sections"`
}

type Answer struct {
	At          string  `json:"-"`
	Mode        string  `json:"mode"`
	Topic       string  `json:"topic"` // empty means unknown
	Question    string  `json:"question"`
	Explanation string  `json:"explanation"`
	Chosen      *string `json:"chosen"`
	Correct     string  `json:"correct"`
	OK          bool    `json:"ok"`
	Sec         int     `json:"sec"`
}

type Stat struct {
	Topic   string `json:"topic"`
	Correct int    `json:"correct"`
	Total   int    `json:"total"`
}

// Data is everything the importer writes in one go.
type Data struct {
	Questions   []Question
	Personality []PersonalityItem
	Notes       []Note
	Answers     []Answer
}
