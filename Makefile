.PHONY: all clean build-frontend build-backend

all: clean build-frontend build-backend

build-frontend:
	@echo "📦 Building Frontend..."
	cd frontend && npm install && npm run build

build-backend:
	@echo "Gd Building Backend..."
	cd backend && GOOS=darwin GOARCH=arm64 go build -ldflags="-s -w" -o ../dashportal main.go
	@echo "✅ Binaries created"

clean:
	@echo "bw Cleaning..."
	rm -rf backend/dist
	rm -f dashportal
