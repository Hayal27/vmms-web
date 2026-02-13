#!/bin/bash

# VMMS Deployment Script
# Ethiopian IT Park Corporation - Visitor & Material Management System
# Version: 3.0.0 - Enterprise Production Ready
# Platform: Cross-platform (Linux, macOS, Windows with WSL/Git Bash)

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
WHITE='\033[1;37m'
NC='\033[0m'

PROJECT_NAME="VMMS"
ORGANIZATION="Ethiopian IT Park Corporation"
VERSION="3.0.0"
BACKEND_PORT=5000
FRONTEND_PORT=5173
DB_NAME="vmms"
DB_USER="root"

DEPLOY_BACKEND=true
DEPLOY_FRONTEND=true
SETUP_DATABASE=true
USE_PM2=true
SKIP_DEPS=false
PRODUCTION_MODE=false

echo -e "${BLUE}🚀 VMMS Deployment Script${NC}"
echo -e "${BLUE}Ethiopian IT Park Corporation${NC}"
echo -e "${BLUE}================================${NC}"

# Function to print status
print_status() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Check prerequisites
check_prerequisites() {
    echo -e "${BLUE}🔍 Checking prerequisites...${NC}"
    
    # Check Node.js
    if ! command -v node &> /dev/null; then
        print_error "Node.js is not installed. Please install Node.js 18+"
        exit 1
    fi
    
    NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
    if [ "$NODE_VERSION" -lt 18 ]; then
        print_error "Node.js version must be 18 or higher. Current: $(node --version)"
        exit 1
    fi
    print_status "Node.js $(node --version) ✓"
    
    # Check npm
    if ! command -v npm &> /dev/null; then
        print_error "npm is not installed"
        exit 1
    fi
    print_status "npm $(npm --version) ✓"
    
    # Check MySQL
    if ! command -v mysql &> /dev/null; then
        print_warning "MySQL client not found. Make sure MySQL server is running."
    else
        print_status "MySQL client ✓"
    fi
    
}

# Setup environment
setup_environment() {
    echo -e "${BLUE}⚙️  Setting up environment...${NC}"
    
    # Create .env files if they don't exist
    if [ ! -f ".env" ]; then
        cp .env.example .env
        print_status "Created root .env file"
    fi
    
    if [ ! -f "backend/.env" ]; then
        cp backend/.env.example backend/.env 2>/dev/null || echo "# Backend Environment Variables
NODE_ENV=${NODE_ENV}
PORT=${BACKEND_PORT}
DB_HOST=localhost
DB_PORT=3306
DB_NAME=${DB_NAME}
DB_USER=vmms_user
DB_PASSWORD=vmms_password_2024
JWT_SECRET=vmms-jwt-secret-key-2024-secure
CORS_ORIGIN=http://localhost:${FRONTEND_PORT}" > backend/.env
        print_status "Created backend .env file"
    fi
    
    if [ ! -f "frontend/.env" ]; then
        echo "VITE_API_BASE_URL=http://localhost:${BACKEND_PORT}/api
VITE_APP_NAME=VMMS - Ethiopian IT Park
VITE_APP_VERSION=5.0.0
VITE_DEFAULT_LANGUAGE=en
VITE_TIMEZONE=Africa/Addis_Ababa
VITE_CURRENCY=ETB
VITE_DATE_FORMAT=DD/MM/YYYY
VITE_TIME_FORMAT=HH:mm
VITE_DEBUG_MODE=false
VITE_LOG_LEVEL=error
VITE_API_TIMEOUT=10000
VITE_SESSION_TIMEOUT=1800000
VITE_TOKEN_EXPIRY=3600000" > frontend/.env
        print_status "Created frontend .env file with essential configuration"
    fi
}

# Install dependencies
install_dependencies() {
    echo -e "${BLUE}📦 Installing dependencies...${NC}"
    
    # Backend dependencies
    echo "Installing backend dependencies..."
    cd backend
    npm ci --production
    cd ..
    print_status "Backend dependencies installed"
    
    # Frontend dependencies
    echo "Installing frontend dependencies..."
    cd frontend
    npm ci
    cd ..
    print_status "Frontend dependencies installed"
}

# Setup database
setup_database() {
    echo -e "${BLUE}🗄️  Setting up database...${NC}"
    
    # Check if database exists
    if mysql -u root -p -e "USE ${DB_NAME};" 2>/dev/null; then
        print_warning "Database ${DB_NAME} already exists"
        read -p "Do you want to recreate it? (y/N): " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            mysql -u root -p -e "DROP DATABASE IF EXISTS ${DB_NAME};"
            mysql -u root -p -e "CREATE DATABASE ${DB_NAME};"
            print_status "Database ${DB_NAME} recreated"
        fi
    else
        mysql -u root -p -e "CREATE DATABASE ${DB_NAME};"
        print_status "Database ${DB_NAME} created"
    fi
    
    # Import schema
    if [ -f "backend/models/vmms.sql" ]; then
        mysql -u root -p ${DB_NAME} < backend/models/vmms.sql
        print_status "Database schema imported"
    else
        print_error "Database schema file not found: backend/models/vmms.sql"
        exit 1
    fi
}

# Build frontend
build_frontend() {
    echo -e "${BLUE}🏗️  Building frontend...${NC}"
    
    cd frontend
    npm run build
    cd ..
    print_status "Frontend built successfully"
}

# Start services
start_services() {
    echo -e "${BLUE}🚀 Starting services...${NC}"
    
    # Check if PM2 is installed
    if ! command -v pm2 &> /dev/null; then
        print_warning "PM2 not found. Installing PM2..."
        npm install -g pm2
    fi
    
    # Start backend with PM2
    cd backend
    pm2 start server.js --name "${PROJECT_NAME}-backend" --env production
    cd ..
    print_status "Backend started with PM2"
    
    # Start frontend (for development) or serve static files
    if [ "$NODE_ENV" = "development" ]; then
        cd frontend
        pm2 start "npm run dev" --name "${PROJECT_NAME}-frontend"
        cd ..
        print_status "Frontend started in development mode"
    else
        print_status "Frontend built for production (serve with nginx or static server)"
    fi
    
    # Save PM2 configuration
    pm2 save
    pm2 startup
}

# Health check
health_check() {
    echo -e "${BLUE}🏥 Running health checks...${NC}"
    
    # Wait for services to start
    sleep 5
    
    # Check backend health
    if curl -f http://localhost:${BACKEND_PORT}/health &> /dev/null; then
        print_status "Backend health check passed"
    else
        print_error "Backend health check failed"
        pm2 logs ${PROJECT_NAME}-backend --lines 10
    fi
    
    # Check database connection
    if mysql -u root -p -e "SELECT 1 FROM ${DB_NAME}.users LIMIT 1;" &> /dev/null; then
        print_status "Database connection verified"
    else
        print_warning "Database connection check failed"
    fi
}


# Main deployment function
deploy() {
    echo -e "${GREEN}Starting VMMS deployment...${NC}"
    
    check_prerequisites
    setup_environment
    install_dependencies
    setup_database
    build_frontend
    start_services
    health_check
    
    echo -e "${GREEN}🎉 VMMS deployment completed successfully!${NC}"
    echo -e "${BLUE}Backend: http://localhost:${BACKEND_PORT}${NC}"
    echo -e "${BLUE}Frontend: http://localhost:${FRONTEND_PORT}${NC}"
    echo -e "${BLUE}Organization: Ethiopian IT Park Corporation${NC}"
}

# Script usage
usage() {
    echo "Usage: $0 [OPTION]"
    echo "Options:"
    echo "  deploy      Deploy VMMS (default)"
    echo "  check       Check prerequisites only"
    echo "  help        Show this help message"
}

# Main script logic
case "${1:-deploy}" in
    "deploy")
        deploy
        ;;
    "check")
        check_prerequisites
        ;;
    "help")
        usage
        ;;
    *)
        echo "Invalid option: $1"
        usage
        exit 1
        ;;
esac
