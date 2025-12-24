# DashPortal

DashPortal is a modern, lightweight dashboard application designed to aggregate and monitor your bookmarks and service links. It reads configuration from local YAML configurations and presents them in a clean, organized interface with real-time health status checks.

![DashPortal Screenshot](img/screenshot.png)

## Table of Contents
- [About the project](#about-the-project)
- [Built With](#built-with)
- [Prerequisites](#prerequisites)
- [Features](#features)
- [Usage](#usage)
- [Contributing](#contributing)
- [Building from Source](#building-from-source)

## About the project

DashPortal serves as a central hub for SRE, DevOps, developers, and teams to manage links to various environments (e.g., Production, Staging, Dev). Instead of static HTML bookmarks, DashPortal uses a structured file-system approach where folders and YAML files define the navigation structure.

Key capabilities include:
- **Dynamic Navigation**: The sidebar is automatically generated from your directory structure.
- **Live Health Checks**: The backend proxies requests to check if your services are reachable, avoiding CORS issues in the browser.
- **Environment Management**: Easily switch between different environments defined for a specific service or project.

## Built With

*   **Backend**: [Go](https://go.dev/) for high-concurrency health checks.
*   **Frontend**: [React](https://react.dev/) via [Vite](https://vitejs.dev/) for a reactive UI.
*   **Styling**: [Tailwind CSS](https://tailwindcss.com/)
*   **Icons**: [Lucide React](https://lucide.dev/)
* **YAML Parsing**: `sigs.k8s.io/yaml` for Kubernetes-compatible parsing.

## Prerequisites

To build and run this project, you will need:

*   **Go**: Version 1.21+.
*   **Node.js**: Version 18+ (for building the frontend).
*   **Make**: For using the provided Makefile automation.

## Features

* **Dynamic Directory Mapping**: Organizes resources into domains based on your folder structure.
* **Health Status Indicators**: Visual badges (Online, Issue, Offline, Checking) for every link.
* **Environment Toggles**: Fast switching between "NonProd" and "Prod" contexts.
* **Global Search**: Quickly find resources across all environments.
* **Hot Configuration**: Change the configuration directory path directly from the UI settings.

## Usage

### 1. Configuration Structure
Create a directory (e.g., `my-bookmarks`) and add folders and YAML files.

**Directory Structure Example:**
```text
my-bookmarks/
├── DevOps/
│   ├── monitoring.yaml
│   └── ci-cd.yaml
└── Personal/
    └── study.yaml
```

**YAML File Format (`monitoring.yaml`):**
```yaml
name: "Monitoring Stack" # Display name in the dashboard header
environments:
  prod:
    name: "Production"   # Label for the environment tab
    resources:
      - name: "Grafana"
        url: "https://grafana.example.com"
      - name: "Prometheus"
        url: "http://prometheus.example.com"
  staging:
    resources:
      - name: "Grafana (Staging)"
        url: "https://grafana-stage.example.com"
```

### 2. Running the Application
You can run the binary with optional flags:

```bash
./dashportal --port 8080 --config /absolute/path/to/my-bookmarks
```

*   `--port`: Sets the HTTP port (default: 8080).
*   `--config`: Sets the initial directory path to scan.

If no config path is provided, you will be prompted to enter one in the UI upon first load.

## Contributing

Contributions are welcome!
1. Fork the repository.
2. Create a feature branch (git checkout -b feature/AmazingFeature).
3. Commit your changes.
4. Push to the branch.
5. Open a Pull Request.

## Building from Source

1. Build the frontend:
    ```bash
    cd frontend
    npm install
    npm run build
    ```

2. Build the backend:
    ```bash
    cd backend
    go mod tidy
    go build -o dashportal main.go
    ```
    This command embeds the frontend/dist folder into the final binary.
