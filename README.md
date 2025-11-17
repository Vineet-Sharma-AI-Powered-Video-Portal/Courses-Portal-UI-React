This is a [Next.js](https://nextjs.org/) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Getting Started

## Folder Structure
```
├── app
│   ├── admin
│   │   ├── layout.tsx
│   │   ├── pages
│   │   └── page.tsx
│   │   └── upload.ts
│   ├── auth
│   │   ├── access
│   │   ├── error
│   │   └── login
│   ├── layout.tsx
│   └── (main)
│       ├── layout.tsx
│       └── page.tsx
├── CHANGELOG.md
├── api
├── component
│   ├── CourseCard.jsx
│   ├── CourseList.jsx
│   └── TokenModal.jsx
├── service
│   ├── courrse_service.jsx
├── models
│   ├── CourseCard.jsx
├── layout
│   ├── AppConfig.tsx
│   ├── AppFooter.tsx
│   ├── AppMenuitem.tsx
│   ├── AppMenu.tsx
│   ├── AppSidebar.tsx
│   ├── AppTopbar.tsx
│   ├── context
│   │   ├── layoutcontext.tsx
│   │   └── menucontext.tsx
│   ├── LayoutAdmin.tsx
│   └── Layout.tsx
├── types
│   ├── index.d.ts
│   └── layout.d.ts
├── public
│   ├── layout
│   │   └── images
│   │   └── favicon.ico
│   └── themes
│       ├── bootstrap4-dark-blue
│       └── lara-dark-blue
├── styles
│   └── layout
│       ├── _config.scss
│       ├── _content.scss
│       ├── _footer.scss
│       ├── layout.scss
│       ├── _main.scss
│       ├── _menu.scss
│       ├── _mixins.scss
│       ├── _responsive.scss
│       ├── _topbar.scss
│       ├── _typography.scss
│       ├── _utils.scss
│       └── _variables.scss
├── .env
├── .env.example
├── package.json
├── .gitignore
├── README.md
└── tsconfig.json


```

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Learn More

To learn more about Next.js, take a look at the following resources:

-   [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
-   [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

# Docker Support

## Usage Instructions
## Build and run with Docker:

```
# Build the image
npm run docker:build

# Run the container
npm run docker:run
```

## Or use Docker Compose:

```
# Start in detached mode
npm run docker:compose

# Start in foreground (see logs)
npm run docker:compose:dev
```
### For development with hot reloading:
```
# Using the development configuration
docker-compose up course-portal-ui-dev
```

### Environment Variables
The application will use the environment variables from:

- The .env file (built into the image during build)
- Environment variables passed to the container (which override the built-in ones)

### Notes:
- Port Configuration:  The application runs on port 3000 by default
- Environment Variables: The NEXT_PUBLIC_API_URL is set to http://localhost:8000/api/v1 as specified

- Multi-stage Build: For a production-optimized build, consider using a multi-stage Dockerfile

- Security: The .dockerignore file prevents sensitive files from being included in the Docker image

The application will be accessible at http://localhost:3000 when running in Docker.