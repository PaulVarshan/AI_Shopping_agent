import { NextResponse } from 'next/server'
import { createClient } from '../../../../lib/supabase/server'
import { prisma } from '../../../../lib/prisma/client'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  // if "next" is in param, use it as the redirect URL
  const next = searchParams.get('next') ?? '/'

  if (code) {
    const supabase = await createClient()
    const { error, data } = await supabase.auth.exchangeCodeForSession(code)
    
    if (!error && data.user) {
      // Sync user profile to our Prisma database
      const profile = await prisma.profile.findUnique({
        where: { id: data.user.id }
      })

      if (!profile) {
        await prisma.profile.create({
          data: {
            id: data.user.id,
            display_name: data.user.user_metadata?.full_name || data.user.email?.split('@')[0] || 'User',
          }
        })
      }

      return NextResponse.redirect(`${origin}${next}`)
    }
  }

  // return the user to an error page with instructions
  return NextResponse.redirect(`${origin}/?error=auth-failed`)
}
