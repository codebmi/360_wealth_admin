import { createClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password, full_name, role = 'admin', is_active = true } = body

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      )
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !supabaseServiceKey) {
      return NextResponse.json(
        { error: 'Supabase configuration missing' },
        { status: 500 }
      )
    }

    // Use admin client with service role key
    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    })

    // Check if user already exists
    const { data: existingUsers, error: listError } = await supabase.auth.admin.listUsers()
    
    if (listError) {
      console.warn('Error checking existing users:', listError.message)
      // Continue anyway - better to try creating than to fail completely
    } else if (existingUsers) {
      const userExists = existingUsers.users.some(user => user.email?.toLowerCase() === email.toLowerCase())
      if (userExists) {
        return NextResponse.json(
          { error: `Een account met het e-mailadres "${email}" bestaat al. Gebruik een ander e-mailadres.` },
          { status: 409 } // 409 Conflict
        )
      }
    }

    // Create auth user
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: email,
      password: password,
      email_confirm: true, // Auto-confirm email
      user_metadata: {
        full_name: full_name || ''
      }
    })

    if (authError) {
      // Check if error is about duplicate email
      if (authError.message.toLowerCase().includes('already') || 
          authError.message.toLowerCase().includes('exists') ||
          authError.message.toLowerCase().includes('duplicate')) {
        return NextResponse.json(
          { error: `Een account met het e-mailadres "${email}" bestaat al. Gebruik een ander e-mailadres.` },
          { status: 409 }
        )
      }
      
      return NextResponse.json(
        { error: `Failed to create auth user: ${authError.message}` },
        { status: 400 }
      )
    }

    if (!authData.user) {
      return NextResponse.json(
        { error: 'Failed to create user' },
        { status: 500 }
      )
    }

    // Ensure profile exists (it might be created by a trigger, but we'll create/update it explicitly)
    const { error: profileError } = await supabase
      .from('profiles')
      .upsert({
        id: authData.user.id,
        email: email,
        full_name: full_name || null,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'id'
      })

    if (profileError) {
      console.warn('Profile upsert warning (may already exist):', profileError.message)
      // Continue anyway - profile might be created by trigger
    }

    // Wait a bit to ensure profile is available (in case trigger is async)
    await new Promise(resolve => setTimeout(resolve, 500))

    // Create admin_users entry
    const { error: adminError } = await supabase
      .from('admin_users')
      .insert([{
        id: authData.user.id,
        role: role,
        is_active: is_active
      }])

    if (adminError) {
      // Clean up auth user if admin_users insert fails
      await supabase.auth.admin.deleteUser(authData.user.id)
      return NextResponse.json(
        { error: `Failed to create admin user entry: ${adminError.message}` },
        { status: 400 }
      )
    }

    return NextResponse.json({
      success: true,
      user: {
        id: authData.user.id,
        email: authData.user.email,
        full_name: full_name,
        role: role,
        is_active: is_active
      }
    })

  } catch (error: any) {
    console.error('Error creating admin user:', error)
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}

