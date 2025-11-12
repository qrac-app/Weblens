# Weblens Setup Guide

## Quick Start (5 minutes)

### 1. Install Dependencies
```bash
npm install
```

### 2. Set Environment Variables

#### In Convex Dashboard or CLI:
```bash
# Firecrawl API Key (get from https://firecrawl.dev/)
npx convex env set FIRECRAWL_API_KEY "fc-your-key-here"

# Google OAuth (already set, but for reference)
npx convex env set AUTH_GOOGLE_ID "your-google-client-id"
npx convex env set AUTH_GOOGLE_SECRET "your-google-client-secret"
```

### 3. Push Autumn Config
```bash
# Initialize Autumn (if not done)
npx atmn init

# Push pricing config
npx atmn push
```

### 4. Start Development Server
```bash
npm run dev
```

This will:
- Run `npx convex dev --once` to sync functions
- Start Vite dev server on http://localhost:5173
- Start Convex dev mode for live updates

---

## Testing the App

### Flow 1: Basic Workflow
1. Go to http://localhost:5173
2. Click "Sign in with Google"
3. Click "Go to Dashboard"
4. Click "New Workspace" → Enter name
5. Click workspace card → Click "New Document"
6. Enter title and content
7. Wait 1 second → See "Saved" indicator

### Flow 2: Web Scraping
1. Open a document
2. Click "Sources" in sidebar or toolbar
3. Enter URL (e.g., https://example.com)
4. Click "Add Source"
5. Watch job status change: running → done
6. See stored page appear in list

### Flow 3: Collaboration
1. Open document in two browser tabs
2. See "Online: 2" in presence indicator
3. In tab 1: Click "Comments" → Add comment
4. In tab 2: See comment appear immediately

### Flow 4: Publishing
1. Open a document
2. Click "Publish" button in sidebar
3. Enter slug (e.g., "my-report")
4. Click "View Published"
5. See public page at `/publish/my-report`

---

## Deployment to Netlify

### 1. Build the App
```bash
npm run build
```

### 2. Connect to Netlify
- Go to https://app.netlify.com/
- Click "Add new site" → "Import an existing project"
- Connect GitHub repo: N-45div/Weblens
- Configure build settings:
  - Build command: `npm run build`
  - Publish directory: `.output/public`

### 3. Set Environment Variables in Netlify
```
VITE_CONVEX_URL=https://necessary-panda-382.convex.cloud
AUTH_GOOGLE_ID=your-google-client-id
AUTH_GOOGLE_SECRET=your-google-client-secret
```

### 4. Update OAuth Redirect
- Go to Google Cloud Console
- Add Netlify URL to authorized redirect URIs
- Format: `https://your-site.netlify.app/api/auth/callback/google`

### 5. Deploy
- Click "Deploy site"
- Wait for build to complete
- Test on production URL

---

## Troubleshooting

### Issue: "FIRECRAWL_API_KEY not set"
**Solution**: Run `npx convex env set FIRECRAWL_API_KEY "your-key"`

### Issue: Scraping fails with 401
**Solution**: Verify API key is correct at https://firecrawl.dev/dashboard

### Issue: Google sign-in fails
**Solution**: Check OAuth redirect URIs in Google Cloud Console

### Issue: TypeScript errors on route params
**Solution**: These are cosmetic warnings from TanStack Router type system. App works correctly.

### Issue: Auto-save not triggering
**Solution**: Wait 1 second after typing. Debounce is set to 1000ms.

### Issue: Comments not appearing
**Solution**: Check Convex dashboard for errors. Ensure user is authenticated.

---

## Project Structure

```
weblens/
├── convex/                 # Backend functions
│   ├── schema.ts          # Database schema (11 tables)
│   ├── auth.ts            # Google OAuth config
│   ├── workspaces.ts      # Workspace CRUD
│   ├── docs.ts            # Document CRUD
│   ├── comments.ts        # Comments system
│   ├── presence.ts        # Real-time presence
│   ├── jobs.ts            # Job status queries
│   ├── pages.ts           # Scraped pages queries
│   ├── crawlJobs.ts       # Job mutations
│   └── ingest.ts          # Firecrawl scraping action
├── src/
│   └── routes/            # TanStack Router pages
│       ├── index.tsx      # Landing page
│       ├── app.tsx        # Dashboard
│       ├── w/$workspaceId.tsx  # Workspace view
│       ├── d/$docId.tsx   # Document editor
│       └── publish/$slug.tsx   # Public page
├── autumn.config.ts       # Pricing tiers
├── .coderabbit.yaml      # CodeRabbit config
└── package.json          # Dependencies
```

---

## Key Features

### Auto-Save
- Debounced 1 second after typing stops
- Visual feedback: "Saving..." → "Saved"
- No manual save button needed

### Real-Time Presence
- Pings every 10 seconds
- Shows count of online users
- Expires after 30 seconds of inactivity

### Job Status Tracking
- Creates job record on scrape start
- Updates status: running → done/error
- Shows in Sources panel with icons

### Collapsible Panels
- Sources and Comments panels toggle independently
- State persists during session
- Clean, distraction-free writing

---

## API Keys Required

### Firecrawl (Required for scraping)
- Sign up: https://firecrawl.dev/
- Get API key from dashboard
- Free tier: 500 scrapes/month

### Google OAuth (Required for auth)
- Create project: https://console.cloud.google.com/
- Enable Google+ API
- Create OAuth 2.0 credentials
- Add authorized redirect URIs

### Autumn (Optional for billing)
- Sign up: https://useautumn.com/
- Get secret key from dashboard
- Configure in Convex env

---

## Performance Tips

1. **Convex Queries**: Use indexes for fast lookups
2. **Auto-Save**: Debounce prevents excessive writes
3. **Presence**: 10s interval balances accuracy vs load
4. **Scraping**: Jobs run async, don't block UI

---

## Security Notes

- ✅ All mutations check authentication
- ✅ Workspace/doc access verified via membership
- ✅ Published pages are intentionally public
- ✅ API keys stored in Convex env (not committed)
- ✅ OAuth tokens handled by Convex Auth

---

## Support

- **Convex Docs**: https://docs.convex.dev/
- **TanStack Start Docs**: https://tanstack.com/start/
- **Firecrawl Docs**: https://docs.firecrawl.dev/
- **Autumn Docs**: https://docs.useautumn.com/

---

## License

Built for TanStack Start Hackathon 2025
