# Website Sales CRM

A comprehensive CRM system designed specifically for companies that sell websites and digital services. Built with modern web technologies and integrated with DAO (Decentralized Autonomous Organization) features for enhanced analytics and automation.

## Features

### 🏪 Shop/Client Management
- Interactive map-based shop discovery and management
- Detailed client profiles with contact information
- Status tracking (Prospect → Contacted → Interested → Client)
- Territory management for sales teams

### 📅 Meeting Management
- Schedule meetings with clients
- Mobile-optimized meeting completion
- Real-time notes and outcome tracking
- Follow-up scheduling

### 💰 Sales Order Management
- Create and send professional quotes
- Service catalog with pricing
- Order status tracking
- Revenue analytics

### 📋 Request Management
- Track client requests and support tickets
- Priority-based organization
- Status updates and resolution tracking

### 🗺️ Interactive Map
- Click-to-add new shops
- Visual status indicators
- Territory visualization
- GPS location support

### 📊 Advanced Analytics
- Sales performance tracking
- Conversion funnel analysis
- DAO-powered visualization
- Real-time dashboards

### 🔐 Authentication & Security
- Secure user registration and login
- Role-based access control
- JWT token authentication

## Tech Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS
- **Backend**: Node.js, Express, MongoDB
- **Maps**: React Leaflet, OpenStreetMap
- **Real-time**: Socket.io
- **Analytics**: Custom DAO integration
- **Visualization**: Three.js (DAO components)

## Prerequisites

### System Requirements
- **Operating System**: Linux (Ubuntu 20.04+ recommended)
- **Node.js**: Version 18 or higher
- **MongoDB**: Version 5.0 or higher
- **Memory**: Minimum 2GB RAM
- **Storage**: 1GB free space

### Required Software

1. **Node.js & npm**:
   ```bash
   # Ubuntu/Debian
   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
   sudo apt-get install -y nodejs
   
   # CentOS/RHEL/Fedora
   curl -fsSL https://rpm.nodesource.com/setup_18.x | sudo bash -
   sudo dnf install -y nodejs
   ```

2. **MongoDB**:
   ```bash
   # Ubuntu/Debian
   wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | sudo apt-key add -
   echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/6.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-6.0.list
   sudo apt-get update
   sudo apt-get install -y mongodb-org
   
   # Start MongoDB
   sudo systemctl start mongod
   sudo systemctl enable mongod
   ```

## Installation & Setup

1. **Clone/Copy the CRM project**:
   ```bash
   cd website-sales-crm
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Set up environment variables**:
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   nano .env
   ```

4. **Start the application**:
   ```bash
   ./start.sh
   ```

   Or manually:
   ```bash
   npm run dev
   ```

## Running the CRM

### Quick Start
```bash
./start.sh
```

### Manual Start
```bash
# Terminal 1 - Start MongoDB (if not running as service)
mongod

# Terminal 2 - Start the application
npm run dev
```

### Production Deployment
```bash
# Build the application
npm run build

# Start in production mode
npm start
```

## Accessing the Application

- **Frontend**: http://localhost:5173
- **API**: http://localhost:3001
- **Health Check**: http://localhost:3001/api/health

### Default Login
- **Email**: admin@websalescrm.com
- **Password**: admin (change after first login)

## Web Server Setup (Optional)

You **do not need** Apache or Nginx to run this CRM. It includes its own web server. However, for production deployments, you may want to use a reverse proxy:

### Nginx Configuration (Optional)
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:5173;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    location /api {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## Usage Guide

### For Salespersons

1. **Register**: Create your salesperson account
2. **Explore the Map**: View your territory and nearby shops
3. **Add Shops**: Click on the map to add new prospects
4. **Schedule Meetings**: Plan your visits and demos
5. **Track Progress**: Update meeting outcomes and notes
6. **Create Quotes**: Generate professional sales orders
7. **Manage Requests**: Handle client support requests

### Mobile Usage

The CRM is fully optimized for mobile devices:
- Responsive design for all screen sizes
- Touch-friendly controls
- Quick meeting completion on-the-go
- GPS location support for field sales

## API Documentation

### Authentication
```bash
# Register
POST /api/auth/register
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "phone": "+1234567890"
}

# Login
POST /api/auth/login
{
  "email": "john@example.com",
  "password": "password123"
}
```

### Key Endpoints
- `GET /api/shops` - List shops
- `POST /api/shops` - Create shop
- `GET /api/meetings` - List meetings
- `POST /api/meetings` - Schedule meeting
- `GET /api/sales` - List sales orders
- `POST /api/sales` - Create sales order
- `GET /api/analytics/dashboard` - Dashboard data

## Database Structure

The CRM uses MongoDB with the following collections:
- `users` - Salesperson accounts
- `shops` - Client/prospect information
- `meetings` - Scheduled and completed meetings
- `sales_orders` - Quotes and orders
- `requests` - Client support requests

## Troubleshooting

### Common Issues

1. **MongoDB Connection Error**:
   ```bash
   sudo systemctl status mongod
   sudo systemctl start mongod
   ```

2. **Port Already in Use**:
   ```bash
   # Kill process on port 3001
   sudo lsof -ti:3001 | xargs kill -9
   ```

3. **Permission Denied**:
   ```bash
   chmod +x start.sh
   ```

4. **npm Install Fails**:
   ```bash
   rm -rf node_modules package-lock.json
   npm install
   ```

### Logs
- Application logs: Console output
- MongoDB logs: `/var/log/mongodb/mongod.log`
- Error logs: Check browser console for frontend errors

## Support

For issues and questions:
1. Check the troubleshooting section
2. Review application logs
3. Verify all prerequisites are installed
4. Ensure MongoDB is running

## Features in Detail

### DAO Integration
- Blockchain-based transaction tracking
- Decentralized analytics
- Smart contract automation for sales rules
- 3D visualization of sales network

### Real-time Features
- Live updates across user sessions
- Real-time notifications
- Socket.io integration

### Security Features
- JWT authentication
- Role-based permissions
- Secure password hashing
- API rate limiting

## License

MIT License - See LICENSE file for details.