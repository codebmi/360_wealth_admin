require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

(async () => {
  console.log('🔗 Connected to:', process.env.NEXT_PUBLIC_SUPABASE_URL);
  console.log('👂 Watching analyses table for NEW records...\n');
  
  // Get baseline count
  const { count: initialCount } = await supabase
    .from('analyses')
    .select('*', { count: 'exact', head: true });
  
  console.log(`📊 Current analyses in DB: ${initialCount}\n`);
  console.log('🚀 Start a new flow in Flutter NOW!\n');
  console.log('Waiting for new records (checking every 2 seconds)...\n');
  
  let lastCount = initialCount;
  let checkCount = 0;
  
  const interval = setInterval(async () => {
    checkCount++;
    const { data: all, count: currentCount } = await supabase
      .from('analyses')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false });
    
    if (currentCount > lastCount) {
      console.log(`\n🎉 NEW RECORD DETECTED! (Check #${checkCount})`);
      console.log(`Total: ${lastCount} → ${currentCount}\n`);
      
      const newRecords = all.slice(0, currentCount - lastCount);
      newRecords.forEach(r => {
        console.log(`✅ ID: ${r.id}`);
        console.log(`   User: ${r.user_id}`);
        console.log(`   Created: ${new Date(r.created_at).toLocaleString()}`);
        console.log(`   Completed: ${r.is_completed}`);
        console.log('');
      });
      
      lastCount = currentCount;
    } else if (checkCount % 5 === 0) {
      console.log(`Check #${checkCount}: Still ${currentCount} records...`);
    }
  }, 2000);
  
  // Stop after 2 minutes
  setTimeout(() => {
    clearInterval(interval);
    console.log('\n⏱️ Timeout - stopped watching');
    process.exit(0);
  }, 120000);
})();
