#!/bin/bash

# Update all dashboard pages with high-contrast colors

for file in app/dashboard/clients/page.tsx app/dashboard/questions/page.tsx app/dashboard/pwn/mapping/page.tsx app/dashboard/pwn/logs/page.tsx app/dashboard/analytics/page.tsx app/dashboard/admin-users/page.tsx; do
  if [ -f "$file" ]; then
    echo "Updating: $file"
    
    # Card backgrounds - make them darker with better contrast
    sed -i '' 's/bg-gradient-to-br from-navy-dark\/60 to-navy\/60 backdrop-blur-sm/bg-navy-dark\/90 backdrop-blur-sm border border-white\/10/g' "$file"
    sed -i '' 's/bg-white rounded/bg-navy-dark\/90 backdrop-blur-sm border border-white\/10 rounded/g' "$file"
    
    # Table styling
    sed -i '' 's/bg-gradient-to-r from-navy via-navy-dark to-navy border-b-2 border-gold\/30/bg-navy-darker border-b-2 border-gold\/40/g' "$file"
    sed -i '' 's/text-xs font-bold text-gold/text-xs font-bold text-gold-light/g' "$file"
    sed -i '' 's/divide-y divide-white\/10/divide-y divide-white\/20/g' "$file"
    
    # Text colors - ensure maximum contrast
    sed -i '' 's/text-white\/50/text-white\/70/g' "$file"
    sed -i '' 's/text-white\/60/text-white\/80/g' "$file"
    
    # Hover states
    sed -i '' 's/hover:bg-white\/5/hover:bg-white\/10/g' "$file"
    sed -i '' 's/hover:bg-gold\/20/hover:bg-gold\/30/g' "$file"
    
    # Buttons and badges
    sed -i '' 's/bg-blue-100 text-blue-700/bg-blue-500\/20 text-blue-300 border border-blue-500\/30/g' "$file"
    sed -i '' 's/bg-purple-100 text-purple-700/bg-purple-500\/20 text-purple-300 border border-purple-500\/30/g' "$file"
    sed -i '' 's/bg-red-100 text-red-700/bg-red-500\/20 text-red-300 border border-red-500\/30/g' "$file"
    sed -i '' 's/bg-green-100 text-green-700/bg-green-500\/20 text-green-300 border border-green-500\/30/g' "$file"
    
    # Input fields
    sed -i '' 's/border border-white\/20/border border-white\/30 bg-navy\/50/g' "$file"
    sed -i '' 's/className="w-full px-4 py-3 border/className="w-full px-4 py-3 bg-navy\/50 border border-white\/30 text-white placeholder-white\/40/g' "$file"
    
  fi
done

echo "Color updates complete!"
