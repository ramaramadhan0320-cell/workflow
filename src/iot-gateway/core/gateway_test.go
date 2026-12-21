package core

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

type fakeDevice struct{}

func (fakeDevice) Adapter() string { return "fake" }

func (fakeDevice) ToStandard(deviceID string, raw map[string]any) (StandardUplink, error) {
	return StandardUplink{Event: "heartbeat", DeviceID: deviceID, Payload: raw, Timestamp: "t"}, nil
}

func (fakeDevice) ToDeviceRaw(cmd StandardCommand) (map[string]any, error) {
	return map[string]any{"cmd": cmd.Command}, nil
}

func (d fakeDevice) RegisterRoutes(mux *http.ServeMux, gw *Gateway) {
	mux.HandleFunc("POST /ingest/fake/{device_id}", gw.IngestHandler(d))
}

func newTestGateway(t *testing.T) *Gateway {
	t.Helper()
	file := filepath.Join(t.TempDir(), "devices.json")
	raw, _ := json.Marshal([]DeviceManifest{{
		DeviceID:  "fake-01",
		Name:      "Fake",
		Adapter:   "fake",
		Mode:      "push",
		TargetURL: "http://192.168.1.10/secret",
		Emits:     []string{"heartbeat"},
	}})
	if err := os.WriteFile(file, raw, 0o600); err != nil {
		t.Fatal(err)
	}
	return &Gateway{DevicesFile: file, Token: "test-token"}
}

func TestAuthOKFailsClosed(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/devices", nil)

	if (&Gateway{}).AuthOK(req) {
		t.Fatal("empty IOT_GATEWAY_TOKEN must not authorize")
	}

	gw := &Gateway{Token: "test-token"}
	if gw.AuthOK(req) {
		t.Fatal("missing header must not authorize")
	}
	req.Header.Set("X-GATEWAY-TOKEN", "wrong")
	if gw.AuthOK(req) {
		t.Fatal("wrong token must not authorize")
	}
	req.Header.Set("X-GATEWAY-TOKEN", "test-token")
	if !gw.AuthOK(req) {
		t.Fatal("correct token must authorize")
	}
}

func TestDevicesHandlerRequiresAuthAndHidesTargetURL(t *testing.T) {
	gw := newTestGateway(t)
	mux := http.NewServeMux()
	mux.HandleFunc("GET /devices", gw.DevicesHandler)

	res := httptest.NewRecorder()
	mux.ServeHTTP(res, httptest.NewRequest(http.MethodGet, "/devices", nil))
	if res.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401, got %d", res.Code)
	}

	req := httptest.NewRequest(http.MethodGet, "/devices", nil)
	req.Header.Set("X-GATEWAY-TOKEN", "test-token")
	res = httptest.NewRecorder()
	mux.ServeHTTP(res, req)
	if res.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", res.Code)
	}
	if body := res.Body.String(); strings.Contains(body, "target_url") || strings.Contains(body, "192.168.1.10") {
		t.Fatalf("target_url must not leak to the ERP: %s", body)
	}
}

func TestIngestHandlerRejectsUnauthenticated(t *testing.T) {
	gw := newTestGateway(t)
	mux := http.NewServeMux()
	fakeDevice{}.RegisterRoutes(mux, gw)

	res := httptest.NewRecorder()
	mux.ServeHTTP(res, httptest.NewRequest(http.MethodPost, "/ingest/fake/fake-01", strings.NewReader(`{"value":1}`)))
	if res.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 without token, got %d", res.Code)
	}

	req := httptest.NewRequest(http.MethodPost, "/ingest/fake/fake-01", strings.NewReader(`{"value":1}`))
	req.Header.Set("X-GATEWAY-TOKEN", "test-token")
	res = httptest.NewRecorder()
	mux.ServeHTTP(res, req)
	if res.Code != http.StatusOK {
		t.Fatalf("expected 200 with token, got %d: %s", res.Code, res.Body.String())
	}
}
