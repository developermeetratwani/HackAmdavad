import { NextRequest, NextResponse } from 'next/server';
import { prefersMarkdown, renderMarkdownForPath } from '@/lib/markdown-pages';

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (prefersMarkdown(request.headers.get('accept'))) {
    const markdown = renderMarkdownForPath(pathname);
    if (markdown) {
      const approxTokens = Math.max(1, Math.ceil(markdown.length / 4));
      return new NextResponse(markdown, {
        status: 200,
        headers: {
          'Content-Type': 'text/markdown; charset=utf-8',
          Vary: 'Accept',
          'Cache-Control': 'public, max-age=300',
          'x-markdown-tokens': String(approxTokens),
        },
      });
    }
  }

  const response = NextResponse.next();
  const existingVary = response.headers.get('Vary') || '';
  if (!existingVary.toLowerCase().includes('accept')) {
    response.headers.set(
      'Vary',
      existingVary ? `${existingVary}, Accept` : 'Accept'
    );
  }
  return response;
}

export const config = {
  matcher: [
    '/',
    '/register',
    '/join',
    '/interest',
    '/sponsor',
    '/volunteer',
    '/brochure',
  ],
};
