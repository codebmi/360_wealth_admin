require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

async function checkData() {
  console.log('Checking database data...\n');
  
  // Check profiles
  console.log('=== PROFILES ===');
  const { data: profiles, error: profilesError } = await supabase
    .from('profiles')
    .select('*');
  
  if (profilesError) {
    console.error('Error fetching profiles:', profilesError);
  } else {
    console.log(`Found ${profiles?.length || 0} profiles`);
    console.log(profiles);
  }
  
  // Check analyses
  console.log('\n=== ANALYSES ===');
  const { data: analyses, error: analysesError } = await supabase
    .from('analyses')
    .select('*');
  
  if (analysesError) {
    console.error('Error fetching analyses:', analysesError);
  } else {
    console.log(`Found ${analyses?.length || 0} analyses`);
    console.log(analyses);
  }
  
  // Check admin_users
  console.log('\n=== ADMIN USERS ===');
  const { data: admins, error: adminsError } = await supabase
    .from('admin_users')
    .select('*');
  
  if (adminsError) {
    console.error('Error fetching admin_users:', adminsError);
  } else {
    console.log(`Found ${admins?.length || 0} admin users`);
    console.log(admins);
  }
}

checkData().catch(console.error);
