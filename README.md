# KEE.LAT - Token-Based URL Shortener

A lightweight, anonymous URL shortener powered by Cloudflare Pages + KV.

## Features
- **No Login Required** - Create short links instantly
- **Token-Based Management** - Edit or delete links using your secret token
- **Ultra Fast** - Edge-cached redirects via Cloudflare
- **Anonymous** - No user tracking, no email collection

## Tech Stack
- HTML + Tailwind CSS + Vanilla JavaScript
- Cloudflare Pages (Hosting)
- Cloudflare Pages Functions (Serverless API)
- Cloudflare KV (JSON Storage)

## Local Development

### Prerequisites
- Node.js 18+
- Cloudflare account (free tier works)

### Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Run locally with a mock KV:**
   ```bash
   npm run dev
   ```
   This starts a local server at `http://localhost:8788` with a simulated KV store.

## Deployment to Cloudflare

### 1. Create KV Namespace

```bash
# Create production namespace
npm run kv:create

# Create preview namespace (for development)
npm run kv:create:preview
```

Copy the generated IDs and update `wrangler.toml`:

```toml
[[kv_namespaces]]
binding = "LINKS"
id = "<YOUR_KV_NAMESPACE_ID>"
preview_id = "<YOUR_KV_PREVIEW_ID>"
```

### 2. Deploy to Cloudflare Pages

**Option A: Via CLI**
```bash
npm run deploy
```

**Option B: Via Dashboard**
1. Go to [Cloudflare Dashboard](https://dash.cloudflare.com/)
2. Navigate to Workers & Pages > Create
3. Connect your GitHub repository
4. Set build output directory to `/`
5. Add KV binding: `LINKS` → your namespace

### 3. Custom Domain (Optional)
1. In Cloudflare Pages, go to Custom Domains
2. Add your domain (e.g., `kee.lat`)
3. Update DNS if needed

## API Endpoints

### POST /api/shorten
Create a new short link.

**Request:**
```json
{
  "url": "https://example.com/very-long-url",
  "slug": "my-link" // optional
}
```

**Response:**
```json
{
  "success": true,
  "shortUrl": "https://your-domain.com/my-link",
  "slug": "my-link",
  "token": "ak_xxxxx_xxxxx"
}
```

### POST /api/manage
Manage an existing link (get, update, delete).

**Request:**
```json
{
  "slug": "my-link",
  "token": "ak_xxxxx_xxxxx",
  "action": "get" | "update" | "delete",
  "newUrl": "https://new-url.com" // required for update
}
```

### GET /:slug
Redirects to the target URL (301 redirect).

## Project Structure

```
short-link/
├── index.html          # Main frontend
├── wrangler.toml       # Cloudflare configuration
├── package.json        # Node scripts
├── functions/
│   ├── api/
│   │   ├── shorten.js  # Create short links
│   │   └── manage.js   # Update/delete links
│   └── [slug].js       # Dynamic redirect handler
└── README.md
```

## Reserved Slugs

The following slugs cannot be used:
- `api`, `admin`, `login`, `dashboard`, `assets`, `static`, `favicon.ico`, `_next`

## License

MIT
