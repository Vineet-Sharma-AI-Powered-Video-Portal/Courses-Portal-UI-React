# Courses Portal - React/Next.js Application

A comprehensive course management and learning platform built with Next.js, React, and PrimeReact components.

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Project Structure](#project-structure)
- [Installation](#installation)
- [Development](#development)
- [Deployment](#deployment)
- [Available Themes](#available-themes)
- [UML Diagrams](#uml-diagrams)
- [API Documentation](#api-documentation)
- [Change Log](#change-log)

## 🎯 Overview

The Courses Portal is a full-stack web application designed for managing and delivering online courses. It provides a modern, responsive interface for both learners and administrators with features like course browsing, video playback, progress tracking, bookmarking, and comprehensive admin tools.

## ✨ Features

### For Learners
- **Course Catalog**: Browse and search through available courses
- **Course Player**: Integrated video player with transcript support
- **Progress Tracking**: Automatic save and resume functionality
- **Bookmark System**: Save and organize important moments in courses
- **Responsive Design**: Mobile-friendly interface
- **Continue Watching**: Pick up where you left off

### For Administrators
- **Course Management**: Create, edit, and delete courses
- **Content Management**: Upload and organize course materials
- **Asset Management**: Manage documents, PDFs, and supplementary materials
- **User Management**: Admin panel for user administration
- **Analytics**: Dashboard with course statistics

## 🏗️ Project Structure

```
courses-portal/
├── app/                    # Next.js App Router pages
│   ├── (main)/           # Public routes
│   ├── admin/            # Admin panel routes
│   ├── auth/             # Authentication routes
│   ├── api/              # API routes
│   └── course/           # Course-related routes
├── components/           # Reusable React components
├── context/             # React context providers
├── layout/              # Application layouts
├── services/            # API service layers
├── types/               # TypeScript definitions
├── utils/               # Utility functions
├── collections/         # Data schemas and samples
└── public/              # Static assets and themes
```

## 🚀 Installation

### Prerequisites

- Node.js 18+
- Docker (optional)
- MongoDB (for backend)

### Local Development

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd courses-portal
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   Create a `.env` file:
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
   NEXTAUTH_SECRET=your-secret-key
   ```

4. **Start development server**
   ```bash
   npm run dev
   ```

### Docker Development

```bash
# Development with hot reload
docker-compose up --build

# Production build
docker-compose -f docker-compose.prod.yml up --build -d
```

## 🎨 Available Themes

The application supports multiple PrimeReact themes located in `public/themes/`:

### PrimeOne Design Themes
- **Lara Light**: Indigo, Blue, Purple, Teal, Amber, Cyan, Green, Pink
- **Lara Dark**: Indigo, Blue, Purple, Teal, Amber, Cyan, Green, Pink
- **Soho**: Light & Dark variants
- **Viva**: Light & Dark variants

### Bootstrap Themes
- **Bootstrap 4**: Light Blue, Light Purple, Dark Blue, Dark Purple

### Material Design Themes
- **MD**: Light/Dark Indigo, Light/Dark Deep Purple
- **MD Compact**: Light/Dark Indigo, Light/Dark Deep Purple

### Theme Configuration
Themes can be switched dynamically through the AppConfig component. Each theme includes:
- Complete color scheme
- Typography settings
- Component styling
- Dark/light mode variants

To change themes:
1. Click the settings cog in the top bar
2. Select your preferred theme from the theme picker
3. The change applies immediately

## 🔧 Development

### Key Technologies

- **Frontend**: Next.js 14, React 18, TypeScript
- **UI Components**: PrimeReact, PrimeFlex, PrimeIcons
- **Styling**: SCSS with CSS modules
- **State Management**: React Context
- **Video Player**: React Player
- **Authentication**: JWT tokens with Google OAuth
- **API Client**: Custom fetch wrapper with auth

### Development Scripts

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run ESLint
npm run format       # Format code with Prettier
```

## 📊 UML Diagrams

### Component Architecture
```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Layout        │    │   Pages          │    │   Components    │
│                 │    │                  │    │                 │
│  - AppLayout    │◄───│  - MainPage      │◄───│  - CourseCard   │
│  - LayoutAdmin  │    │  - CourseDetail  │    │  - CoursePlayer │
│  - AppTopbar    │    │  - AdminCourses  │    │  - VideoList    │
│  - AppSidebar   │    │  - AuthPages     │    │  - Transcript   │
└─────────────────┘    └──────────────────┘    └─────────────────┘
         │                       │                       │
         └───────────────────────┼───────────────────────┘
                                 │
                     ┌───────────┴───────────┐
                     │                       │
             ┌─────────────┐         ┌─────────────┐
             │   Context   │         │   Services  │
             │             │         │             │
             │ - Auth      │         │ - API       │
             │ - Layout    │         │ - Courses   │
             │ - Menu      │         │ - Auth      │
             └─────────────┘         └─────────────┘
```

### Data Flow
```
User Action → Component → Service → API → Backend
     │                                          │
     └─────────── Context Update ←─────── Response
```

### Authentication Flow
```
┌─────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│  Login  │───►│ AuthContext │───►│ API Calls   │───►│ Backend     │
│  Page   │    │             │    │ with Token  │    │ Validation  │
└─────────┘    └─────────────┘    └─────────────┘    └─────────────┘
                      │                                      │
               ┌──────┴──────┐                         ┌─────┴─────┐
               │ Token Store │                         │ User Data │
               │  (Local     │                         │ Response  │
               │   Storage)  │                         └─────┬─────┘
               └─────────────┘                               │
                      │                                      │
               ┌──────┴──────┐                         ┌─────┴─────┐
               │  Automatic  │◄────────────────────────│  Set User │
               │  Token      │                         │  Context  │
               │  Injection  │                         └───────────┘
               └─────────────┘
```

## 🔌 API Documentation

### Course Service Endpoints

```typescript
// Course Management
GET    /api/v1/courses              # List courses with pagination
GET    /api/v1/courses/:id          # Get course details
POST   /api/v1/courses              # Create new course
PUT    /api/v1/courses/:id          # Update course
DELETE /api/v1/courses/:id          # Delete course

// Course Content
GET    /api/v1/courses/:id/contents # Get course videos/content
GET    /api/v1/course-contents/:id  # Get specific content

// Bookmarks
GET    /api/v1/bookmarks           # Get user bookmarks
POST   /api/v1/bookmarks           # Create bookmark
PUT    /api/v1/bookmarks/:id       # Update bookmark
DELETE /api/v1/bookmarks/:id       # Delete bookmark

// Progress Tracking
GET    /api/v1/continue-watching/user/:userId # Get progress
POST   /api/v1/continue-watching             # Update progress
```

### Authentication Endpoints

```typescript
// OAuth
GET    /auth/google/login          # Initiate Google OAuth
GET    /auth/callback              # OAuth callback handler

// User Management
GET    /auth/me                    # Get current user
POST   /auth/logout                # Logout user
```

## 🚀 Deployment

### Production Build

```bash
# Build the application
npm run build

# Start production server
npm start
```

### Docker Production

```bash
# Build and run with Docker
docker-compose -f docker-compose.prod.yml up --build -d
```

### Environment Variables for Production

```env
NEXT_PUBLIC_API_URL=https://your-api-domain.com/api/v1
NEXTAUTH_URL=https://your-domain.com
NEXTAUTH_SECRET=your-production-secret
```

## 📝 Change Log

### [Date: 2025-11-28]

#### Added
- Comprehensive README documentation with UML diagrams
- Theme configuration documentation
- API endpoint documentation
- Project structure overview
- Development and deployment guides

#### Enhanced
- Documentation structure and organization
- Installation instructions
- Feature descriptions
- Component architecture diagrams

#### Technical Updates
- Added detailed type definitions
- Improved service layer documentation
- Enhanced context usage examples
- Better development workflow documentation

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE.md](LICENSE.md) file for details.

## 🆘 Support

For support and questions:
- Check the [troubleshooting guide](#troubleshooting)
- Review existing GitHub issues
- Create a new issue with detailed description

---

**Built with ❤️ using Next.js, React, and PrimeReact**