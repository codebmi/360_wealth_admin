require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

(async () => {
  console.log('🔗 Using', process.env.NEXT_PUBLIC_SUPABASE_URL, '\n');

  console.log('🔍 Latest 5 analyses:');
  const { data: recent, error: recentErr } = await supabase
    .from('analyses')
    .select('id, user_id, created_at, is_completed')
    .order('created_at', { ascending: false })
    .limit(5);
  if (recentErr) {
    console.log('❌ Error:', recentErr.message);
  } else {
    console.log((recent?.length || 0) + ' found');
    (recent || []).forEach((r, i) => console.log(`${i+1}. ${r.id}  user=${r.user_id}  ${new Date(r.created_at).toLocaleString()}  completed=${r.is_completed}`));
  }

  const ids = [
    'f465d37d-5fca-49f0-a38f-abc9e7fa3893',
    'b0579123-b6fc-45fd-bce2-2b6e29ed0131',
    'db7692f2-c7d4-4cbd-bdce-be3a21dcf4e7',
    '3b28748e-7135-4657-aace-4e5c25857736'
  ];
  for (const id of ids) {
    const { data, error } = await supabase
      .from('analyses')
      .select('id, user_id, created_at, is_completed')
      .eq('id', id);
    if (error) {
      console.log(`❌ Query ${id} error:`, error.message);
    } else {
      console.log(`🔎 ${id}:`, (data && data.length) ? 'FOUND' : 'not found');
    }
  }
})();
