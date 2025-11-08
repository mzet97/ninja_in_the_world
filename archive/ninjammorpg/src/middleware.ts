import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  const session = request.cookies.get('supabase_session')
  
  // Protect dashboard and other authenticated routes
  if (request.nextUrl.pathname.startsWith('/dashboard') || 
      request.nextUrl.pathname.startsWith('/missions') ||
      request.nextUrl.pathname.startsWith('/combat') ||
      request.nextUrl.pathname.startsWith('/training') ||
      request.nextUrl.pathname.startsWith('/market') ||
      request.nextUrl.pathname.startsWith('/village') ||
      request.nextUrl.pathname.startsWith('/tournaments') ||
      request.nextUrl.pathname.startsWith('/settings')) {
    
    if (!session) {
      return NextResponse.redirect(new URL('/login', request.url))
    }
  }
  
  // Redirect authenticated users away from login/register
  if (request.nextUrl.pathname === '/login' || request.nextUrl.pathname === '/register') {
    if (session) {
      return NextResponse.redirect(new URL('/dashboard', request.url))
    }
  }
  
  return NextResponse.next()
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/missions/:path*',
    '/combat/:path*',
    '/training/:path*',
    '/market/:path*',
    '/village/:path*',
    '/tournaments/:path*',
    '/settings/:path*',
    '/login',
    '/register'
  ]
}