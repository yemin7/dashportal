package main

import (
	"crypto/tls"
	"embed"
	"encoding/json"
	"flag"
	"fmt"
	"io"
	"io/fs"
	"net"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"
	"sigs.k8s.io/yaml"
)

//go:embed dist
var staticContent embed.FS

type ConfigManager struct {
	path string
	mu   sync.RWMutex
}

func (c *ConfigManager) Get() string {
	c.mu.RLock()
	defer c.mu.RUnlock()
	return c.path
}

func (c *ConfigManager) Set(p string) {
	c.mu.Lock()
	defer c.mu.Unlock()
	c.path = p
}

var configManager = &ConfigManager{}

var healthClient = &http.Client{
	Timeout: 3 * time.Second,
	Transport: &http.Transport{
		TLSClientConfig:   &tls.Config{InsecureSkipVerify: true},
		DisableKeepAlives: true,
	},
}

func main() {
	port := flag.String("port", "8080", "Port to run on")
	initialPath := flag.String("config", "", "Initial config path")
	flag.Parse()

	if *initialPath != "" {
		if absPath, err := filepath.Abs(*initialPath); err == nil {
			configManager.Set(absPath)
		} else {
			configManager.Set(*initialPath)
		}
	}

	http.HandleFunc("/api/config", handleGetConfig)
	http.HandleFunc("/api/health", handleHealthCheck)
	http.HandleFunc("/api/set-path", handleSetPath)

	handleFrontend()

	server := &http.Server{
		Addr:              ":" + *port,
		ReadHeaderTimeout: 3 * time.Second,
	}

	fmt.Printf("🚀 DashPortal running at http://localhost:%s\n", *port)
	if err := server.ListenAndServe(); err != nil {
		fmt.Printf("Error: %v\n", err)
	}
}

func handleGetConfig(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	path := configManager.Get()

	if path == "" {
		w.WriteHeader(http.StatusNotFound)
		_ = json.NewEncoder(w).Encode(map[string]string{"error": "no_path_set"})
		return
	}

	data, err := aggregateYaml(path)
	if err != nil {
		w.WriteHeader(http.StatusInternalServerError)
		_ = json.NewEncoder(w).Encode(map[string]string{"error": err.Error()})
		return
	}

	response := map[string]interface{}{
		"currentPath": path,
		"config":      json.RawMessage(data),
	}

	_ = json.NewEncoder(w).Encode(response)
}

func handleHealthCheck(w http.ResponseWriter, r *http.Request) {
	targetURL := r.URL.Query().Get("url")
	if targetURL == "" {
		http.Error(w, "Missing url parameter", http.StatusBadRequest)
		return
	}

	u, err := url.Parse(targetURL)
	if err != nil || (u.Scheme != "http" && u.Scheme != "https") {
		http.Error(w, "Invalid URL scheme", http.StatusBadRequest)
		return
	}

	if ips, err := net.LookupIP(u.Hostname()); err == nil {
		for _, ip := range ips {
			if ip.IsLinkLocalUnicast() {
				http.Error(w, "Access to link-local addresses is forbidden", http.StatusForbidden)
				return
			}
		}
	}

	resp, err := healthClient.Head(targetURL)
	if err != nil {
		w.WriteHeader(http.StatusBadGateway)
		return
	}

	if shouldRetryWithGet(resp.StatusCode) {
		_ = resp.Body.Close()
		resp, err = healthClient.Get(targetURL)
		if err != nil {
			w.WriteHeader(http.StatusBadGateway)
			return
		}
	}

	defer resp.Body.Close()
	w.WriteHeader(resp.StatusCode)
}

func shouldRetryWithGet(code int) bool {
	return code == http.StatusMethodNotAllowed ||
		code == http.StatusNotImplemented ||
		code == http.StatusBadRequest
}

func handleSetPath(w http.ResponseWriter, r *http.Request) {
	if r.Method == http.MethodGet {
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]string{"path": configManager.Get()})
		return
	}

	var body struct{ Path string `json:"path"` }
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		http.Error(w, "Invalid request", 400)
		return
	}

	cleanPath := filepath.Clean(body.Path)
	info, err := os.Stat(cleanPath)
	if err != nil || !info.IsDir() {
		w.WriteHeader(http.StatusBadRequest)
		_ = json.NewEncoder(w).Encode(map[string]string{"error": "Directory does not exist or is inaccessible"})
		return
	}

	configManager.Set(cleanPath)
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(map[string]string{"status": "success"})
}

func handleFrontend() {
	public, _ := fs.Sub(staticContent, "dist")
	fileServer := http.FileServer(http.FS(public))

	http.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		if strings.HasPrefix(r.URL.Path, "/api") {
			http.NotFound(w, r)
			return
		}
		path := strings.TrimPrefix(r.URL.Path, "/")
		if path == "" {
			serveIndex(public, w)
			return
		}
		f, err := public.Open(path)
		if err != nil {
			serveIndex(public, w)
			return
		}
		_ = f.Close()
		fileServer.ServeHTTP(w, r)
	})
}

func serveIndex(public fs.FS, w http.ResponseWriter) {
	f, err := public.Open("index.html")
	if err != nil {
		http.Error(w, "Index not found", 404)
		return
	}
	defer f.Close()
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	_, _ = io.Copy(w, f)
}

func aggregateYaml(dirPath string) ([]byte, error) {
	fullConfig := make(map[string]map[string]interface{})
	err := filepath.WalkDir(dirPath, func(path string, d fs.DirEntry, err error) error {
		if err != nil {
			return nil
		}

		name := d.Name()
		if d.IsDir() {
			if strings.HasPrefix(name, ".") && path != dirPath {
				return filepath.SkipDir
			}
			return nil
		}

		if strings.HasPrefix(name, ".") || (!strings.HasSuffix(name, ".yaml") && !strings.HasSuffix(name, ".yml")) {
			return nil
		}

		relPath, err := filepath.Rel(dirPath, path)
		if err != nil {
			return nil
		}

		dir := filepath.Dir(relPath)
		if dir == "." {
			dir = "Root"
		}

		fileName := strings.TrimSuffix(filepath.Base(relPath), filepath.Ext(relPath))
		if content, readErr := os.ReadFile(path); readErr == nil {
			var yamlData interface{}
			if yaml.Unmarshal(content, &yamlData) == nil && yamlData != nil {
				if fullConfig[dir] == nil {
					fullConfig[dir] = make(map[string]interface{})
				}
				fullConfig[dir][fileName] = yamlData
			}
		}
		return nil
	})
	if err != nil {
		return nil, err
	}
	return json.Marshal(fullConfig)
}
