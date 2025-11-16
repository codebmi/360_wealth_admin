import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';

// CORS headers
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, content-type',
};

/**
 * OPTIONS /api/admin/delete-user
 * Handle CORS preflight
 */
export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders });
}

/**
 * DELETE /api/admin/delete-user
 * 
 * Verwijdert een gebruiker volledig uit de database inclusief auth account
 * Gebruikt admin service role om auth.users te kunnen verwijderen
 */
export async function DELETE(request: NextRequest) {
  try {
    // Get the user's session token from the request
    const authHeader = request.headers.get('authorization');
    if (!authHeader) {
      return NextResponse.json(
        { error: 'Geen authenticatie token' },
        { status: 401, headers: corsHeaders }
      );
    }

    // Haal de user ID op uit de request body
    const { userId } = await request.json();
    
    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is verplicht' },
        { status: 400, headers: corsHeaders }
      );
    }

    // Maak een Supabase client met de service role key (admin rechten)
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!, // Admin key
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    );

    // Maak ook een client met de user's token om te verifiëren dat ze zichzelf verwijderen
    const userToken = authHeader.replace('Bearer ', '');
    const supabaseUser = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    // Verifieer de user's token
    const { data: { user }, error: authError } = await supabaseUser.auth.getUser(userToken);
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Ongeldige authenticatie' },
        { status: 401, headers: corsHeaders }
      );
    }

    // Controleer dat de gebruiker zichzelf probeert te verwijderen
    if (user.id !== userId) {
      return NextResponse.json(
        { error: 'Je kan alleen je eigen account verwijderen' },
        { status: 403, headers: corsHeaders }
      );
    }

    console.log(`🗑️  Starting deletion for user: ${userId} (${user.email})`);

    // Stap 1: Verwijder analyses
    try {
      const { data: deletedAnalyses, error: analysesError } = await supabaseAdmin
        .from('analyses')
        .delete()
        .eq('user_id', userId)
        .select();
      
      if (analysesError) {
        console.warn('⚠️  Error deleting analyses:', analysesError);
      } else {
        console.log(`✅ Deleted ${deletedAnalyses?.length || 0} analyses`);
      }
    } catch (e) {
      console.warn('⚠️  Failed to delete analyses:', e);
    }

    // Stap 2: Verwijder PWN results
    try {
      const { data: deletedPwn, error: pwnError } = await supabaseAdmin
        .from('pwn_results')
        .delete()
        .eq('user_id', userId)
        .select();
      
      if (pwnError) {
        console.warn('⚠️  Error deleting PWN results:', pwnError);
      } else {
        console.log(`✅ Deleted ${deletedPwn?.length || 0} PWN results`);
      }
    } catch (e) {
      console.warn('⚠️  Failed to delete PWN results:', e);
    }

    // Stap 3: Verwijder profile
    try {
      const { error: profileError } = await supabaseAdmin
        .from('profiles')
        .delete()
        .eq('id', userId);
      
      if (profileError) {
        console.warn('⚠️  Error deleting profile:', profileError);
      } else {
        console.log('✅ Profile deleted');
      }
    } catch (e) {
      console.warn('⚠️  Failed to delete profile:', e);
    }

    // Stap 4: Verwijder de auth user (dit is de belangrijkste stap!)
    const { error: deleteAuthError } = await supabaseAdmin.auth.admin.deleteUser(userId);
    
    if (deleteAuthError) {
      console.error('❌ Error deleting auth user:', deleteAuthError);
      return NextResponse.json(
        { error: `Fout bij verwijderen auth account: ${deleteAuthError.message}` },
        { status: 500, headers: corsHeaders }
      );
    }

    console.log('✅ Auth user deleted successfully');

    return NextResponse.json({
      success: true,
      message: 'Account succesvol verwijderd',
      deletedUserId: userId,
    }, { headers: corsHeaders });

  } catch (error: any) {
    console.error('❌ Error in delete-user API:', error);
    return NextResponse.json(
      { error: error.message || 'Er is een fout opgetreden bij het verwijderen van het account' },
      { status: 500, headers: corsHeaders }
    );
  }
}

