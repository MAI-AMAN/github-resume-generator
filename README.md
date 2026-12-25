# Portfolio Generator

Portfolio Generator turns a resume, a LinkedIn ID, a GitHub ID and an optional photo into a finished portfolio website. You check what was read, pick one of six designs and download the result as a single file that works on any web host.

## Features

- **Reads what you already have**: the resume and photo are read in your browser and are not uploaded. Projects come from GitHub
- **A details screen**: correct the text, choose and order projects, and decide whether your email and location are shown
- **Six designs**, each making a different argument for you:
  - **Hello** puts your photo and your own words first, then your repositories and stack
  - **Feature** gives the page to your best project
  - **Path** draws every job, project and degree to scale on one chart
  - **Proof** links each skill to the work where you used it
  - **Walkthrough** is a set of slides for an interview or a call
  - **Simple** lists everything on one plain page
- **Download**: one `index.html` with its styles, fonts and photo inside. It loads nothing from other servers and works offline
- **Optional AI summary**: with a Groq key, the profile text is written from your GitHub activity
- **Caching**: GitHub responses are kept in the database to save API calls

## How It Works

1. **User Input**: Add a resume, name, GitHub ID and LinkedIn ID on the landing page. A photo is optional. The resume and photo are read in the browser and are not uploaded
2. **Data Fetching**: The system fetches profile, repositories, and contribution data from GitHub
3. **AI Processing**: Groq AI analyzes the profile and generates professional summaries and highlights
4. **Details Check**: The person corrects what was read, picks projects and decides whether to show their email and location
5. **Choose a Design**: The gallery shows all six designs with the person's own details, at computer and phone width
6. **Download**: The finished website is saved as `index.html`, ready to upload to any web host

## Quick Start

### Prerequisites

- Node.js 20 or higher
- PostgreSQL database
- Optional Groq API key for AI-written summaries
- Optional GitHub token for GraphQL enrichment

### Installation

1. Clone the repository:
```bash
git clone https://github.com/MAI-AMAN/github-resume-generator.git
cd github-resume-generator
```

2. Create a file named `.env` in the project root with your configuration:
```env
# Required
API_KEYS=key1,key2,key3
DATABASE_URL=postgresql://user:password@host:port/database

# Optional
GROQ_API_KEY=your_groq_api_key_here
GITHUB_TOKEN=your_github_token
GITHUB_CLIENT_ID=your_github_oauth_client_id
GITHUB_CLIENT_SECRET=your_github_oauth_client_secret
BETTER_AUTH_SECRET=a_long_random_string
NEXT_PUBLIC_API_URL=http://localhost:3000
NEXT_PUBLIC_SITE_URL=http://localhost:3000
CACHE_ENABLED=true
DEFAULT_CACHE_TTL=3600
DEBUG=false
NODE_ENV=development
```

3. Install the locked dependencies:
```bash
npm ci
```

4. Set up the database:
```bash
npx prisma db push
npx prisma generate
```

5. Run the development server:
```bash
npm run dev
```

6. Open your browser:
```
http://localhost:3000
```

Fill in the form on the landing page to generate a portfolio.

## Project Structure

```
github-resume-generator/
├── app/
│   ├── (portfolio)/
│   │   └── [username]/
│   │       └── page.tsx          # Dynamic portfolio pages
│   ├── api/
│   │   ├── custom-url/           # Custom URL endpoints
│   │   │   ├── check/            # Check URL availability
│   │   │   └── register/         # Register custom URL
│   │   ├── user/
│   │   │   └── [username]/
│   │   │       ├── profile/      # GitHub profile with AI content
│   │   │       ├── projects/    # Featured projects
│   │   │       ├── about/       # About section
│   │   │       └── contributions/ # Contribution graph data
│   │   └── linkedin/
│   │       └── [username]/       # LinkedIn profile data
│   │   └── screenshot/
│   │       └── route.ts          # Screenshot API endpoint
│   ├── layout.tsx                 # Root layout
│   └── page.tsx                   # Landing page
├── components/                    # Sign-in button, user menu, page tracking
├── templates/
│   ├── details.tsx                # The "Check your details" screen
│   ├── gallery.tsx                # The "Choose a design" screen
│   ├── deck-data.ts               # Resume reading and details saved in the browser
│   └── five/                      # The six designs
│       ├── person.ts              # What a design may show
│       ├── live.tsx               # A design with its Download button
│       ├── download.tsx           # Builds the single-file website
│       └── behaviour.ts           # What the designs do when used, shared with the download
├── lib/
│   ├── config/
│   │   └── settings.ts            # Environment configuration
│   ├── modules/
│   │   ├── github/                # GitHub API integration
│   │   │   ├── fetcher.ts        # Profile and data fetching
│   │   │   ├── projects.ts       # Project ranking algorithm
│   │   │   └── contributions.ts  # Contribution graph
│   │   ├── ai/
│   │   │   └── generator.ts      # AI content generation
│   │   └── linkedin/
│   │       └── fetcher.ts        # LinkedIn integration
│   └── utils/
│       ├── cache.ts              # Database-backed caching
│       ├── custom-url.ts         # Custom URL utilities
│       ├── user.ts               # Username validation
│       └── api-client.ts         # API client wrapper
├── prisma/
│   └── schema.prisma              # Database schema
└── types/                         # TypeScript type definitions
```

## API Endpoints

### Portfolio Data

- `GET /api/user/[username]/profile` - Fetch GitHub profile with AI-generated bio and SEO metadata
- `GET /api/user/[username]/projects` - Get featured projects and language statistics
- `GET /api/user/[username]/about` - Get AI-generated about section
- `GET /api/user/[username]/contributions` - Get contribution graph data
- `GET /api/user/[username]/prs-by-org` - Get pull requests grouped by organization

### Custom URLs

- `POST /api/custom-url/check` - Check if a custom URL slug is available
- `POST /api/custom-url/register` - Register a custom URL for a GitHub username

### LinkedIn

- `GET /api/linkedin/[username]` - Fetch LinkedIn profile data

### Screenshot

- `GET /api/screenshot` - (API key required) Capture screenshots of websites for project previews
  - Query parameters:
    - `url` (required): The URL to capture
    - `width` (optional): Viewport width in pixels (default: 1280)
    - `height` (optional): Viewport height in pixels (default: 800)
    - `format` (optional): Output format - png, jpeg, or pdf (default: png)
    - `quality` (optional): Image quality for JPEG, 1-100 (default: 80)
    - `fullPage` (optional): Capture full page height (default: false)

All API endpoints require an `X-API-Key` header (except when `DEBUG=true`). The API key must match one of the keys in the `API_KEYS` environment variable.

## Custom Share URLs

A portfolio address can use a chosen name instead of the GitHub username, for example `yoursite.com/john-doe`. This is available through the API only; there is no screen for it at the moment.

### How It Works

1. `POST /api/custom-url/check` validates the name and says whether it is free
2. `POST /api/custom-url/register` stores it with the GitHub username
3. Visiting the address shows that person's public GitHub profile. Details edited on the details screen stay in the browser they were entered in

### Validation Rules

- 3-40 characters
- Lowercase letters, numbers, and hyphens only
- Cannot start or end with a hyphen
- Reserved words are blocked (api, admin, www, etc.)
- Must be unique

## Database Schema

The application uses PostgreSQL with Prisma ORM. The main models are:

- **Cache**: Stores cached API responses with expiration times
- **CustomUrl**: Maps custom URL slugs to GitHub usernames

Create or update the tables from `prisma/schema.prisma`:
```bash
npx prisma db push
```

## Environment Variables

### Required

- `API_KEYS`: Comma-separated list of API keys for authentication
- `DATABASE_URL`: PostgreSQL connection string
- `NEXT_PUBLIC_API_URL`: The address the app is served from, with no trailing slash (for example `https://your-site.com`). Pages load their data through it and GitHub sign-in returns to it. Required in production; defaults to `http://localhost:3000`. It is read at build time, so rebuild after changing it.
- `BETTER_AUTH_SECRET`: A long random string that protects sign-in sessions. Required in production.

### Optional

- `GROQ_API_KEY`: Groq API key for AI-written summaries
- `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`: GitHub OAuth app credentials, needed for sign-in
- `NEXT_PUBLIC_SITE_URL`: A site address allowed to call the API from the browser
- `GITHUB_TOKEN`: GitHub personal access token (optional for public profiles, enables GraphQL enrichment)
- `CACHE_ENABLED`: Enable/disable caching (default: true)
- `DEFAULT_CACHE_TTL`: Cache time-to-live in seconds (default: 3600)
- `DEBUG`: Bypass API key authentication (default: false)
- `NODE_ENV`: Environment mode (development/production/test)
- `SCREENSHOT_API_URL`: URL of the Screenshot API service (e.g., `https://your-worker.workers.dev`) - Required for live project screenshots

## Tech Stack

- **Framework**: Next.js 16 with App Router
- **Language**: TypeScript
- **UI**: CSS modules and Tailwind CSS
- **AI**: Vercel AI SDK with Groq provider (Llama 3.1 8B)
- **Database**: PostgreSQL with Prisma ORM
- **API**: GitHub GraphQL API
- **Caching**: Database-backed caching with Prisma
- **Authentication**: API key-based middleware

## Caching Strategy

The application uses a database-backed caching system for most endpoints:

- Cache entries are stored in PostgreSQL with expiration times
- Default TTL is 3600 seconds (1 hour)
- Automatic cleanup of expired entries (1% chance on each write)
- Tag-based cache organization for easy invalidation
- Cache is checked before making external API calls
- Most portfolio endpoints use caching to reduce API calls and improve performance

## Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Import the project in Vercel
3. Set the environment variables in the Vercel dashboard, including `NEXT_PUBLIC_API_URL` with your production address
4. Create the database tables once from your computer. Run `npx prisma db push` with `DATABASE_URL` set to the production database
5. Deploy

The build does not change the database. Run `npx prisma db push` again whenever `prisma/schema.prisma` changes.

### Other Platforms

The application can be deployed to any platform that supports Next.js:

1. Set up a PostgreSQL database
2. Configure all environment variables
3. Run `npm run build` to build the application
4. Run `npx prisma db push` to create the tables
5. Start the application with `npm start`

## Development

### Running Locally

```bash
npm run dev
```

### Building for Production

```bash
npm run build
npm start
```

### Database Changes

This repository does not include migration files. After editing `prisma/schema.prisma`, update the database directly:
```bash
npx prisma db push
```

Prisma warns before a change that would lose data. Back up a production database first.

### Linting

```bash
npm run lint
```

## Troubleshooting

### Environment Validation Failed

Ensure all required environment variables are set in `.env` and that `API_KEYS` and `DATABASE_URL` are not empty.

### Invalid API Key

Verify that the `X-API-Key` header matches one of the keys in the `API_KEYS` environment variable. Set `DEBUG=true` to bypass authentication during development.

### GitHub User Not Found

Check the username spelling and ensure the GitHub user exists and is public. If you're rate-limited, add a `GITHUB_TOKEN` to increase your rate limit.

### Private Repository Access with GitHub OAuth

To enable users to access their private repositories:

1. **Create a GitHub OAuth App**:
   - Go to GitHub Settings → Developer settings → OAuth Apps
   - Click "New OAuth App"
   - Set Application name: "Portfolio Generator" (or your app name)
   - Set Homepage URL: `http://localhost:3000` (or your production URL)
   - Set Authorization callback URL: `http://localhost:3000/api/auth/callback/github` (or your production callback URL)
   - Click "Register application"
   - Copy the **Client ID** and generate a **Client Secret**

2. **Set OAuth credentials in your environment**:
   ```env
   GITHUB_CLIENT_ID=your_client_id_here
   GITHUB_CLIENT_SECRET=your_client_secret_here
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```

3. **How it works**:
   - Users can click "Sign in with GitHub" on the landing page
   - After authentication, their GitHub access token is securely stored
   - When viewing their own portfolio, private repositories are automatically included
   - The system uses the user's token to fetch both public and private repos
   - Other users' portfolios will only show public repositories (as expected)

4. **Server-side token for public portfolios**:
   - You can still set `GITHUB_TOKEN` for server-side operations
   - This is used as a fallback when no user is authenticated
   - Useful for public portfolio generation without user login

### Database Connection Issues

Verify your `DATABASE_URL` is correct and that the database is accessible. Ensure the tables exist by running `npx prisma db push`.

## Documentation

- [IMPLEMENTATION.md](./IMPLEMENTATION.md) - Detailed architecture and implementation details
- [LICENSE](./LICENSE) - GNU General Public License v3.0

## Contributing

Contributions are welcome. Please feel free to submit a Pull Request.

## License

GNU General Public License v3.0. See [LICENSE](./LICENSE) for the terms and the original copyright notice.

This is a modified version of an earlier GPL-3.0 project, changed from November 2025 onwards. Modifications are copyright (C) 2025-2026 MAI-AMAN and are released under the same license.
