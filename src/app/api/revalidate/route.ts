import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { timingSafeEqual } from 'crypto';

/**
 * On-demand ISR hook, called by the Django backend (products/signals.py) after
 * catalog edits so pages can use long revalidate times and still update instantly.
 *
 * POST { paths: ["/products/some-slug", "/products/category/[slug]", ...] }
 * Header: x-revalidate-secret: REVALIDATE_SECRET (same value on Vercel and Render)
 */
export const dynamic = 'force-dynamic';

function authorized(header: string | null): boolean {
    const secret = process.env.REVALIDATE_SECRET;
    if (!secret || !header) return false;
    const a = Buffer.from(header);
    const b = Buffer.from(secret);
    return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
    if (!authorized(request.headers.get('x-revalidate-secret'))) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const paths: string[] = Array.isArray(body?.paths)
        ? body.paths.filter((p: unknown): p is string => typeof p === 'string' && p.startsWith('/')).slice(0, 50)
        : [];

    for (const path of paths) {
        // Route patterns like /products/category/[slug] refresh every page of that route
        if (path.includes('[')) {
            revalidatePath(path, 'page');
        } else {
            revalidatePath(path);
        }
    }

    return NextResponse.json({ revalidated: paths });
}
