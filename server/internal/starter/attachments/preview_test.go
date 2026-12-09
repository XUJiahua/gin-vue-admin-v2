package attachments

import "testing"

func TestPreviewTypeAllowsOnlyRasterImagesAndPDF(t *testing.T) {
	allowed := map[string]string{
		"\x89PNG\r\n\x1a\n0000":        "image/png",
		"\xff\xd8\xff\xe0000":          "image/jpeg",
		"GIF89a0000":                   "image/gif",
		"RIFF\x00\x00\x00\x00WEBPVP8 ": "image/webp",
		"%PDF-1.7\n":                   "application/pdf",
	}
	for data, want := range allowed {
		if got, ok := PreviewType([]byte(data)); !ok || got != want {
			t.Fatalf("%q: got %q %v", data[:4], got, ok)
		}
	}
	for _, data := range []string{
		`<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>`,
		`<?xml version="1.0"?><svg/>`,
		"<!DOCTYPE html><html><script>alert(1)</script>",
		"<html><body>x",
		"plain text",
		"", "RIFF\x00\x00\x00\x00WAVE",
		" %PDF-1.7", // signature must be at offset 0
	} {
		if kind, ok := PreviewType([]byte(data)); ok {
			t.Fatalf("%q accepted as %s", data, kind)
		}
	}
}
