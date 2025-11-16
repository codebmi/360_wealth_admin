import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  // Skip middleware for API routes - they handle their own auth
  if (request.nextUrl.pathname.startsWith('/api/')) {
    return NextResponse.next()
  }

  let supabaseResponse = NextResponse.next({
    request,
  })

  // Check if environment variables are set
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    console.error('Missing Supabase environment variables')
    // Allow request to continue if env vars are missing (will fail at runtime)
    return supabaseResponse
  }

  const supabase = createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  let user = null

  // Try to get user with error handling
  try {
    // Use getSession which is more reliable in middleware context
    const { data: { session }, error: sessionError } = await supabase.auth.getSession()
    
    if (sessionError) {
      console.warn('Session error in middleware:', sessionError.message)
    } else if (session?.user) {
      user = session.user
    } else {
      // If no session, try getUser as fallback
      const { data: { user: authUser }, error: userError } = await supabase.auth.getUser()
      if (!userError && authUser) {
        user = authUser
      } else if (userError) {
        console.warn('Auth error in middleware:', userError.message)
      }
    }
  } catch (error) {
    // Network errors or other fetch failures
    // Log but don't block the request - let pages handle auth
    // Status 0 errors are typically network/CORS issues
    if (error instanceof Error) {
      const errorMessage = error.message || 'Unknown error'
      // Only log if it's not a common network error to reduce noise
      if (!errorMessage.includes('fetch failed') && !errorMessage.includes('ECONNREFUSED')) {
        console.warn('Failed to fetch user in middleware:', errorMessage)
      }
    }
  }

  // Protected routes - require authentication
  if (request.nextUrl.pathname.startsWith('/dashboard')) {
    if (!user) {
      const url = request.nextUrl.clone()
      url.pathname = '/login'
      return NextResponse.redirect(url)
    }

    // Check if user is admin with error handling
    try {
      const { data: adminUser, error: adminError } = await supabase
      .from('admin_users')
      .select('id, is_active')
      .eq('id', user.id)
      .single()

      if (adminError || !adminUser || !adminUser.is_active) {
        const url = request.nextUrl.clone()
        url.pathname = '/unauthorized'
        return NextResponse.redirect(url)
      }
    } catch (error) {
      // If we can't check admin status, redirect to unauthorized for safety
      console.warn('Failed to check admin status:', error instanceof Error ? error.message : 'Unknown error')
      const url = request.nextUrl.clone()
      url.pathname = '/unauthorized'
      return NextResponse.redirect(url)
    }
  }

  // Redirect authenticated users away from login page
  if (request.nextUrl.pathname === '/login' && user) {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * Feel free to modify this pattern to include more paths.
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}


