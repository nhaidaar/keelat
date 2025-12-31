/**
 * POST /api/shorten
 * Creates a new short link
 * 
 * Request Body:
 * {
 *   "url": "https://example.com/long-url",
 *   "slug": "my-custom-slug" (optional)
 * }
 * 
 * Response:
 * {
 *   "success": true,
 *   "shortUrl": "https://domain.com/my-custom-slug",
 *   "slug": "my-custom-slug",
 *   "token": "ak_xxxxx_xxxxx"
 * }
 */

// Reserved slugs that cannot be used
const RESERVED_SLUGS = ['api', 'admin', 'login', 'dashboard', 'assets', 'static', 'favicon.ico', '_next'];

// Generate a cryptographically secure random token
function generateToken() {
    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    const array = new Uint8Array(11);
    crypto.getRandomValues(array);
    const part1 = Array.from(array.slice(0, 5), b => chars[b % chars.length]).join('');
    const part2 = Array.from(array.slice(5), b => chars[b % chars.length]).join('');
    return `ak_${part1}_${part2}`;
}

// Generate a cryptographically secure random slug if not provided
function generateSlug() {
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    const array = new Uint8Array(6);
    crypto.getRandomValues(array);
    return Array.from(array, b => chars[b % chars.length]).join('');
}

// Validate slug format
function isValidSlug(slug) {
    if (!slug || typeof slug !== 'string') return false;
    if (slug.length > 30) return false;
    if (RESERVED_SLUGS.includes(slug.toLowerCase())) return false;
    return /^[a-zA-Z0-9_-]+$/.test(slug);
}

// Validate URL format (only http/https allowed)
function isValidUrl(url) {
    try {
        const parsed = new URL(url);
        return ['http:', 'https:'].includes(parsed.protocol);
    } catch {
        return false;
    }
}

export async function onRequestPost(context) {
    const { request, env } = context;

    // CORS headers - restrict to your domain
    const headers = {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': 'https://kee.lat',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
    };

    try {
        const body = await request.json();
        const { url, slug: providedSlug } = body;

        // Validate URL
        if (!url || !isValidUrl(url)) {
            return new Response(JSON.stringify({
                success: false,
                error: 'Invalid or missing URL'
            }), { status: 400, headers });
        }

        // Generate or validate slug
        let slug = providedSlug ? providedSlug.trim() : generateSlug();

        if (providedSlug && !isValidSlug(slug)) {
            return new Response(JSON.stringify({
                success: false,
                error: 'Invalid slug. Use only letters, numbers, hyphens, and underscores (max 30 chars). Reserved words are not allowed.'
            }), { status: 400, headers });
        }

        // Check if slug already exists
        const existing = await env.LINKS.get(slug);
        if (existing) {
            return new Response(JSON.stringify({
                success: false,
                error: 'Slug already taken. Please choose another.'
            }), { status: 409, headers });
        }

        // Generate token and create link data
        const token = generateToken();
        const linkData = {
            url: url,
            token: token,
            createdAt: Date.now(),
            clicks: 0
        };

        // Save to KV
        await env.LINKS.put(slug, JSON.stringify(linkData));

        // Build the short URL
        const requestUrl = new URL(request.url);
        const shortUrl = `${requestUrl.origin}/${slug}`;

        return new Response(JSON.stringify({
            success: true,
            shortUrl: shortUrl,
            slug: slug,
            token: token
        }), { status: 201, headers });

    } catch (error) {
        console.error('Error creating short link:', error);
        return new Response(JSON.stringify({
            success: false,
            error: 'Failed to create short link'
        }), { status: 500, headers });
    }
}

// Handle OPTIONS for CORS preflight
export async function onRequestOptions() {
    return new Response(null, {
        headers: {
            'Access-Control-Allow-Origin': 'https://kee.lat',
            'Access-Control-Allow-Methods': 'POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type',
        }
    });
}
