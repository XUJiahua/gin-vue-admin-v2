package attachments

import (
	"bytes"
	"net/http"
)

// PreviewType returns the inline content type for bytes the browser may render safely, decided by
// the file signature (never by name or client-supplied type). Only PNG, JPEG, GIF, WebP and PDF are
// allowed; SVG, HTML and everything else are rejected.
func PreviewType(data []byte) (string, bool) {
	switch {
	case bytes.HasPrefix(data, []byte("%PDF-")):
		return "application/pdf", true
	case len(data) >= 12 && bytes.Equal(data[0:4], []byte("RIFF")) && bytes.Equal(data[8:12], []byte("WEBP")):
		return "image/webp", true
	}
	switch kind := http.DetectContentType(data); kind {
	case "image/png", "image/jpeg", "image/gif":
		return kind, true
	}
	return "", false
}
