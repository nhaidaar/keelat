/**
 * POST /api/manage
 * Manage an existing short link (update or delete)
 * 
 * Request Body:
 * {
 *   "slug": "my-custom-slug",
 *   "token": "ak_xxxxx_xxxxx",
 *   "action": "update" | "delete" | "get",
 *   "newUrl": "https://new-url.com" (required for update action)
 * }
 * 
 * Response:
 * {
 *   "success": true,
 *   "message": "Link updated successfully",
 *   "data": { ... } (for get action)
 * }
 */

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
        const { slug, token, action, newUrl } = body;

        // Validate required fields
        if (!slug || !token) {
            return new Response(JSON.stringify({
                success: false,
                error: 'Slug and token are required'
            }), { status: 400, headers });
        }

        // Fetch existing link
        const existing = await env.LINKS.get(slug);
        if (!existing) {
            return new Response(JSON.stringify({
                success: false,
                error: 'Link not found'
            }), { status: 404, headers });
        }

        const linkData = JSON.parse(existing);

        // Verify token
        if (linkData.token !== token) {
            return new Response(JSON.stringify({
                success: false,
                error: 'Invalid token'
            }), { status: 403, headers });
        }

        // Handle actions
        switch (action) {
            case 'get':
                // Return link data (without exposing full token)
                return new Response(JSON.stringify({
                    success: true,
                    data: {
                        slug: slug,
                        url: linkData.url,
                        createdAt: linkData.createdAt,
                        clicks: linkData.clicks || 0
                    }
                }), { status: 200, headers });

            case 'update':
                if (!newUrl) {
                    return new Response(JSON.stringify({
                        success: false,
                        error: 'New URL is required for update action'
                    }), { status: 400, headers });
                }

                // Validate new URL
                try {
                    new URL(newUrl);
                } catch {
                    return new Response(JSON.stringify({
                        success: false,
                        error: 'Invalid URL format'
                    }), { status: 400, headers });
                }

                // Update the link
                linkData.url = newUrl;
                linkData.updatedAt = Date.now();
                await env.LINKS.put(slug, JSON.stringify(linkData));

                return new Response(JSON.stringify({
                    success: true,
                    message: 'Link updated successfully'
                }), { status: 200, headers });

            case 'delete':
                await env.LINKS.delete(slug);
                return new Response(JSON.stringify({
                    success: true,
                    message: 'Link deleted successfully'
                }), { status: 200, headers });

            default:
                return new Response(JSON.stringify({
                    success: false,
                    error: 'Invalid action. Use "get", "update", or "delete"'
                }), { status: 400, headers });
        }

    } catch (error) {
        console.error('Error managing link:', error);
        return new Response(JSON.stringify({
            success: false,
            error: 'Failed to manage link'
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
