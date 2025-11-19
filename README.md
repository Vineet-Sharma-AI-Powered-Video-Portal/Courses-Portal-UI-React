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
### Command to generate Folder structure for context
```
 tree -I node_modules -I public  > folder_structure.txt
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

# Bookmarks
- [Bookmarks] [README_Bookmarks.md] 