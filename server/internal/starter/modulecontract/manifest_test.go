package modulecontract

import (
	"encoding/json"
	"strings"
	"testing"
)

func example(t *testing.T) Manifest {
	t.Helper()
	m, err := Read("../../../../contracts/modules/workorders.json")
	if err != nil {
		t.Fatal(err)
	}
	return m
}
func TestContractRejectsAmbiguousAndUnsafeInput(t *testing.T) {
	m := example(t)
	raw := string(m.Canonical())
	for name, data := range map[string]string{
		"unknown":          strings.Replace(raw, `"version": 1`, `"version": 1, "unexpected": true`, 1),
		"duplicate":        strings.Replace(raw, `"version": 1`, `"version": 1, "version": 1`, 1),
		"trailing":         raw + `{}`,
		"nested duplicate": strings.Replace(raw, `"title": "检查备份"`, `"title": "检查备份", "title": "other"`, 1),
	} {
		t.Run(name, func(t *testing.T) {
			if _, err := Decode([]byte(data)); err == nil {
				t.Fatal("ambiguous input accepted")
			}
		})
	}
	tests := map[string]func(*Manifest){
		"advanced namespace":   func(m *Manifest) { m.Name = "tunnel"; m.Migration = "0012_tunnel" },
		"customer namespace":   func(m *Manifest) { m.Name = "customers"; m.Migration = "0009_customers" },
		"attachment namespace": func(m *Manifest) { m.Name = "attachments"; m.Migration = "0007_attachments" },
		"membership namespace": func(m *Manifest) { m.Name = "members"; m.Migration = "0006_members" },
		"path traversal":       func(m *Manifest) { m.Name = "../escape" },
		"signed migration":     func(m *Manifest) { m.Migration = "+003_workorders" },
		"reserved field":       func(m *Manifest) { m.Fields[0].Name = "owner_id" },
		"sql field":            func(m *Manifest) { m.Fields[0].Name = `title);DROP TABLE x` },
		"vue interpolation":    func(m *Manifest) { m.Label = "{{globalThis}}" },
		"invalid enum":         func(m *Manifest) { m.Fields[1].Enum = []string{"open' OR '1'='1"} },
		"empty range":          func(m *Manifest) { n := int64(100); m.Fields[2].Minimum = &n },
		"duplicate Go field":   func(m *Manifest) { m.Fields[0].Name = "a1"; m.Fields[1].Name = "a_1" },
		"duplicate field":      func(m *Manifest) { m.Fields[1].Name = m.Fields[0].Name },
		"missing value":        func(m *Manifest) { m.Acceptance.Create = json.RawMessage(`{}`) },
		"null bool": func(m *Manifest) {
			m.Acceptance.Create = json.RawMessage(strings.Replace(string(m.Acceptance.Create), "false", "null", 1))
		},
		"same samples": func(m *Manifest) { m.Acceptance.Update = m.Acceptance.Create },
	}
	for name, change := range tests {
		t.Run(name, func(t *testing.T) {
			m := example(t)
			change(&m)
			if err := m.Validate(); err == nil {
				t.Fatal("unsafe contract accepted")
			}
		})
	}
}
func TestZeroAndFalseAreValid(t *testing.T) {
	if _, err := Read("../../../../contracts/examples/inventory.json"); err != nil {
		t.Fatal(err)
	}
}

func TestDisplayDeclarations(t *testing.T) {
	for name, change := range map[string]func(*Manifest){
		"unknown tone key":       func(m *Manifest) { m.Fields[1].EnumTones = map[string]string{"other": "info"} },
		"invalid tone":           func(m *Manifest) { m.Fields[1].EnumTones = map[string]string{"open": "red"} },
		"empty tone":             func(m *Manifest) { m.Fields[1].EnumTones = map[string]string{"open": ""} },
		"nonenum tone":           func(m *Manifest) { m.Fields[0].EnumTones = map[string]string{} },
		"missing caption":        func(m *Manifest) { delete(m.Fields[1].EnumLabels, "open") },
		"extra caption":          func(m *Manifest) { m.Fields[1].EnumLabels["other"] = "其他" },
		"bidi caption":           func(m *Manifest) { m.Fields[1].EnumLabels["open"] = "待\u202e处理" },
		"control caption":        func(m *Manifest) { m.Fields[1].EnumLabels["open"] = "待\n处理" },
		"markup caption":         func(m *Manifest) { m.Fields[1].EnumLabels["open"] = "<b>待处理</b>" },
		"long caption":           func(m *Manifest) { m.Fields[1].EnumLabels["open"] = strings.Repeat("长", 61) },
		"missing display field":  func(m *Manifest) { m.DisplayField = "missing" },
		"enum display field":     func(m *Manifest) { m.DisplayField = "status" },
		"numeric display field":  func(m *Manifest) { m.DisplayField = "priority" },
		"empty nonenum captions": func(m *Manifest) { m.Fields[0].EnumLabels = map[string]string{} },
		"nonenum captions":       func(m *Manifest) { m.Fields[0].EnumLabels = map[string]string{"title": "标题"} },
	} {
		t.Run(name, func(t *testing.T) {
			m := example(t)
			change(&m)
			if m.Validate() == nil {
				t.Fatal("invalid display declaration accepted")
			}
		})
	}
	m := example(t)
	m.Fields[1].EnumLabels["open"] = `待处理 & "复核"`
	m.Locales["zh-CN"].Fields["status"].EnumLabels["open"] = m.Fields[1].EnumLabels["open"]
	if err := m.Validate(); err != nil {
		t.Fatal(err)
	}
	m.DisplayField = ""
	if err := m.Validate(); err != nil {
		t.Fatal(err)
	}
}

func TestEnumTonesAreOptionalFinitePresentation(t *testing.T) {
	for _, tone := range []string{"neutral", "info", "success", "warning", "danger"} {
		m := example(t)
		m.Fields[1].EnumTones = map[string]string{"open": tone}
		if err := m.Validate(); err != nil {
			t.Fatal(err)
		}
		if err := m.ValidateValues(m.Acceptance.Create); err != nil {
			t.Fatal(err)
		}
	}
	m := example(t)
	m.Fields[1].EnumTones = nil
	if err := m.Validate(); err != nil {
		t.Fatal(err)
	}
}

func TestProductMetadataRejectsIncompleteAndUnsafeDeclarations(t *testing.T) {
	for name, change := range map[string]func(*Manifest){
		"old input":             func(m *Manifest) { m.Locales = nil },
		"missing query":         func(m *Manifest) { m.Query = nil },
		"unknown search":        func(m *Manifest) { m.Query.Search = []string{"owner_id"} },
		"enum search":           func(m *Manifest) { m.Query.Search = []string{"status"} },
		"string filter":         func(m *Manifest) { m.Query.Filters = []string{"title"} },
		"sort expression":       func(m *Manifest) { m.Query.Sort = []string{"name DESC"} },
		"duplicate columns":     func(m *Manifest) { m.Presentation.Columns = []string{"title", "title"} },
		"missing group field":   func(m *Manifest) { m.Presentation.Groups[0].Fields = []string{"title"} },
		"duplicate group field": func(m *Manifest) { m.Presentation.Groups[0].Fields = append(m.Presentation.Groups[0].Fields, "title") },
		"missing English field": func(m *Manifest) { delete(m.Locales["en-US"].Fields, "title") },
		"missing English enum":  func(m *Manifest) { delete(m.Locales["en-US"].Fields["status"].EnumLabels, "open") },
		"caption drift":         func(m *Manifest) { m.Fields[0].Label = "漂移" },
		"unsafe help": func(m *Manifest) {
			f := m.Locales["en-US"].Fields["title"]
			f.Help = "<script>"
			m.Locales["en-US"].Fields["title"] = f
		},
	} {
		t.Run(name, func(t *testing.T) {
			m := example(t)
			change(&m)
			if m.Validate() == nil {
				t.Fatal("unsafe metadata accepted")
			}
		})
	}
}
