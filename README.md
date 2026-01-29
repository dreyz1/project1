# Fullbright College Academic Scheduling System

A sophisticated web-based scheduling platform designed for academic administrators to automate the complex task of generating conflict-free class timetables.

## Features

- **Authentication System**: JWT-based admin access with secure login
- **Resource Management**: Complete CRUD operations for Teachers, Subjects, Rooms, Sections, and Departments
- **AI-Powered Schedule Generation**: Intelligent constraint-satisfaction algorithms to optimize resource allocation
- **Interactive Schedule Visualization**: Weekly timetable grid with color-coded departments
- **Advanced Filtering**: Multi-select filters to isolate specific teachers, rooms, sections, or departments
- **Conflict Detection**: Real-time conflict identification with suggested resolutions
- **Export Functionality**: One-click Excel/CSV download of schedules

## Tech Stack

- **Framework**: React 18 + Vite
- **Routing**: React Router v6
- **UI Components**: shadcn/ui (Radix UI primitives)
- **Styling**: Tailwind CSS with custom design system
- **State Management**: React Context API
- **Forms**: React Hook Form with Zod validation
- **Export**: xlsx library for Excel exports
- **Notifications**: Sonner for toast notifications

## Getting Started

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

### Build

```bash
npm run build
```

## Default Credentials

- **Email**: admin@fullbright.edu
- **Password**: admin123

## Project Structure

```
src/
├── components/       # Reusable UI components
├── context/         # React Context providers (Auth, Schedule)
├── layouts/         # Layout components (DashboardLayout)
├── pages/           # Page components
│   ├── LoginPage.tsx
│   ├── DashboardHome.tsx
│   ├── TeachersPage.tsx
│   ├── SubjectsPage.tsx
│   ├── RoomsPage.tsx
│   ├── SectionsPage.tsx
│   ├── DepartmentsPage.tsx
│   ├── GenerateSchedulePage.tsx
│   ├── ScheduleViewPage.tsx
│   └── SettingsPage.tsx
├── types/           # TypeScript type definitions
└── App.tsx          # Main application component
```

## Design System

The application uses a **Swiss International with Data Visualization** design archetype:

- **Typography**: 
  - Space Grotesk (headers)
  - Inter (body text)
  - JetBrains Mono (code/data)
  
- **Colors**:
  - Primary: Deep charcoal (#1a1d29)
  - Accent: Electric blue (#0066ff)
  - Science: Electric blue (#0066ff)
  - Arts: Coral (#ff6b4a)
  - Mathematics: Emerald (#00d4aa)

## Key Features Implemented

### 1. Resource Management
- Add, edit, and delete teachers, subjects, rooms, sections, and departments
- Inline editing with modal forms
- Department-based organization
- CSV import capability (UI ready)

### 2. Schedule Generation
- AI-powered constraint satisfaction algorithm
- Real-time progress tracking
- Conflict detection and highlighting
- Auto-resolve functionality
- Manual conflict resolution

### 3. Schedule Visualization
- Interactive weekly grid view
- Color-coded by department
- Sticky headers for easy navigation
- Click to view detailed information
- Responsive design

### 4. Filtering System
- Filter by department, teacher, room, or section
- Multiple filters can be applied simultaneously
- Clear all filters option
- Active filter indicators

### 5. Export Capabilities
- Export to Excel format
- Includes all schedule data
- Formatted with proper columns
- One-click download

## User Flow

1. **Login** → Admin authentication
2. **Dashboard** → Overview of resources and stats
3. **Add Resources** → Create teachers, subjects, rooms, sections
4. **Generate Schedule** → AI creates optimized timetable
5. **View Schedule** → Interactive grid with filters
6. **Export** → Download schedule as Excel file

## Future Enhancements

- Real-time collaboration
- Drag-and-drop schedule editing
- Teacher availability management
- Room capacity constraints
- Advanced conflict resolution algorithms
- Email notifications
- Print-friendly schedule views
- Historical schedule comparison

## License

© 2025 Fullbright College. All rights reserved.

