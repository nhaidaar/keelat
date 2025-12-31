/**
 * GET /:slug
 * Redirects to the target URL for a given slug
 * 
 * This is the main redirect handler. When a user visits domain.com/my-slug,
 * this function looks up the slug in KV and returns a 301 redirect.
 */

// Reserved paths that should not be handled as slugs
const RESERVED_PATHS = ['api', 'admin', 'login', 'dashboard', 'assets', 'static', 'favicon.ico', '_next'];

export async function onRequest(context) {
    const { request, env, params } = context;
    const slug = params.slug;

    // Skip reserved paths (they should be handled by other routes)
    if (RESERVED_PATHS.includes(slug.toLowerCase())) {
        return new Response('Not Found', { status: 404 });
    }

    // Skip if it looks like a file request
    if (slug.includes('.')) {
        return new Response('Not Found', { status: 404 });
    }

    try {
        // Look up the slug in KV
        const data = await env.LINKS.get(slug);

        if (!data) {
            // Redirect to home page with error parameter
            const url = new URL(request.url);
            return Response.redirect(`${url.origin}/?error=notfound&slug=${encodeURIComponent(slug)}`, 302);
        }

        const linkData = JSON.parse(data);

        // Increment click count (fire-and-forget, don't wait)
        const updatedData = {
            ...linkData,
            clicks: (linkData.clicks || 0) + 1
        };
        context.waitUntil(env.LINKS.put(slug, JSON.stringify(updatedData)));

        // Return 301 permanent redirect
        return Response.redirect(linkData.url, 301);

    } catch (error) {
        console.error('Error redirecting:', error);
        return new Response('Internal Server Error', { status: 500 });
    }
}
