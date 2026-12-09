package modulecontract

import (
	"fmt"
	"regexp"
	"strings"
	"unicode"
	"unicode/utf8"
)

type FieldLocale struct {
	Label      string            `json:"label"`
	Help       string            `json:"help"`
	EnumLabels map[string]string `json:"enumLabels,omitempty"`
}
type Locale struct {
	Label string `json:"label"`
	// Description is an optional one-line workspace summary, declared in both languages or neither.
	Description string                 `json:"description,omitempty"`
	Fields      map[string]FieldLocale `json:"fields"`
	Groups      map[string]string      `json:"groups"`
}
type QuerySpec struct {
	Search  []string `json:"search"`
	Filters []string `json:"filters"`
	Sort    []string `json:"sort"`
}
type FieldGroup struct {
	Key    string   `json:"key"`
	Fields []string `json:"fields"`
}
type Presentation struct {
	Columns []string     `json:"columns"`
	Groups  []FieldGroup `json:"groups"`
}

func validHelp(value string) bool {
	if !utf8.ValidString(value) || strings.TrimSpace(value) != value || utf8.RuneCountInString(value) < 1 || utf8.RuneCountInString(value) > 240 {
		return false
	}
	for _, r := range value {
		if unicode.IsControl(r) || unicode.Is(unicode.Cf, r) || strings.ContainsRune("<>{}", r) {
			return false
		}
	}
	return true
}
func (m Manifest) validatePresentation() error {
	if m.Query == nil || m.Presentation == nil || len(m.Locales) != 2 {
		return fmt.Errorf("query, presentation and both locales are required")
	}
	fields := map[string]Field{}
	for _, f := range m.Fields {
		fields[f.Name] = f
	}
	validateNames := func(names []string, kind string) error {
		seen := map[string]bool{}
		for _, name := range names {
			if seen[name] {
				return fmt.Errorf("duplicate %s field", kind)
			}
			seen[name] = true
			f, ok := fields[name]
			if kind == "sort" && (name == "id" || name == "createdAt" || name == "updatedAt") {
				continue
			}
			if !ok {
				return fmt.Errorf("unknown %s field", kind)
			}
			if kind == "search" && (f.Type != "string" || len(f.Enum) > 0) {
				return fmt.Errorf("search requires a plain string")
			}
			if kind == "filter" && (len(f.Enum) == 0 && f.Type != "boolean") {
				return fmt.Errorf("filter requires enum or boolean")
			}
		}
		if kind == "sort" && !seen["id"] {
			return fmt.Errorf("sort must include id")
		}
		return nil
	}
	if len(m.Query.Sort) < 1 || len(m.Presentation.Columns) < 1 {
		return fmt.Errorf("sort and columns must not be empty")
	}
	for _, item := range []struct {
		names []string
		kind  string
	}{{m.Query.Search, "search"}, {m.Query.Filters, "filter"}, {m.Query.Sort, "sort"}, {m.Presentation.Columns, "column"}} {
		if err := validateNames(item.names, item.kind); err != nil {
			return err
		}
	}
	if len(m.Presentation.Groups) < 1 || len(m.Presentation.Groups) > 4 {
		return fmt.Errorf("requires 1..4 field groups")
	}
	groups := map[string]bool{}
	assigned := map[string]bool{}
	for _, group := range m.Presentation.Groups {
		if !regexp.MustCompile(`^[a-z][a-z0-9_]{0,31}$`).MatchString(group.Key) || groups[group.Key] || len(group.Fields) == 0 {
			return fmt.Errorf("invalid or duplicate group")
		}
		groups[group.Key] = true
		for _, name := range group.Fields {
			if _, ok := fields[name]; !ok || assigned[name] {
				return fmt.Errorf("group fields must cover each field once")
			}
			assigned[name] = true
		}
	}
	if len(assigned) != len(fields) {
		return fmt.Errorf("group fields are incomplete")
	}
	if (m.Locales["zh-CN"].Description == "") != (m.Locales["en-US"].Description == "") {
		return fmt.Errorf("module description must be declared in both languages or neither")
	}
	for _, language := range []string{"zh-CN", "en-US"} {
		locale, ok := m.Locales[language]
		if locale.Description != "" && (!validHelp(locale.Description) || utf8.RuneCountInString(locale.Description) > 120) {
			return fmt.Errorf("invalid module description %s", language)
		}
		if !ok || !validLabel(locale.Label) || len(locale.Fields) != len(fields) || len(locale.Groups) != len(groups) {
			return fmt.Errorf("incomplete locale %s", language)
		}
		if language == "zh-CN" && locale.Label != m.Label {
			return fmt.Errorf("Chinese module caption drift")
		}
		for name, f := range fields {
			text, ok := locale.Fields[name]
			if !ok || !validLabel(text.Label) || !validHelp(text.Help) || len(text.EnumLabels) != len(f.Enum) || (len(f.Enum) == 0 && text.EnumLabels != nil) {
				return fmt.Errorf("invalid translated field %s/%s", language, name)
			}
			if language == "zh-CN" && text.Label != f.Label {
				return fmt.Errorf("Chinese field caption drift")
			}
			for _, value := range f.Enum {
				caption, ok := text.EnumLabels[value]
				if !ok || !validLabel(caption) || (language == "zh-CN" && caption != f.EnumLabels[value]) {
					return fmt.Errorf("invalid translated enum %s/%s", language, name)
				}
			}
		}
		for key := range groups {
			if !validLabel(locale.Groups[key]) {
				return fmt.Errorf("missing translated group")
			}
		}
	}
	return nil
}
func (m Manifest) SearchFields() []Field { return m.queryFields(m.Query.Search) }
func (m Manifest) FilterFields() []Field { return m.queryFields(m.Query.Filters) }
func (m Manifest) queryFields(names []string) []Field {
	result := []Field{}
	for _, name := range names {
		for _, f := range m.Fields {
			if f.Name == name {
				result = append(result, f)
			}
		}
	}
	return result
}
func (m Manifest) GroupFields(group FieldGroup) []Field { return m.queryFields(group.Fields) }

// MaxInputBytes bounds even escaped Unicode JSON for the finite DTO shape.
func (m Manifest) MaxInputBytes() int {
	size := 8192
	for _, field := range m.Fields {
		if field.Type == "string" {
			size += 12 * field.MaxLength
		}
	}
	return size
}
