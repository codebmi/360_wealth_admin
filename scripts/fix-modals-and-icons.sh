#!/bin/bash

# Fix modals and icons across all pages

for file in app/dashboard/questions/page.tsx app/dashboard/clients/page.tsx app/dashboard/pwn/mapping/page.tsx app/dashboard/admin-users/page.tsx; do
  if [ -f "$file" ]; then
    echo "Fixing modals and icons in: $file"
    
    # Fix modal max width - make them smaller
    sed -i '' 's/max-w-2xl w-full max-h-\[90vh\]/max-w-lg w-full max-h-[85vh]/g' "$file"
    sed -i '' 's/max-w-3xl w-full max-h-\[90vh\]/max-w-xl w-full max-h-[85vh]/g' "$file"
    sed -i '' 's/max-w-4xl w-full max-h-\[90vh\]/max-w-2xl w-full max-h-[85vh]/g' "$file"
    
    # Fix modal backdrop
    sed -i '' 's/bg-black\/50 z-50/bg-black\/70 backdrop-blur-md z-50/g' "$file"
    
    # Fix edit icon colors - make them gold for visibility
    sed -i '' 's/text-navy hover:bg-navy\/10/text-gold hover:bg-gold\/20/g' "$file"
    sed -i '' 's/className="p-2 text-navy/className="p-2 text-gold/g' "$file"
    
    # Fix modal header background
    sed -i '' 's/sticky top-0 bg-white border-b/sticky top-0 bg-navy-darker border-b/g' "$file"
    
    # Fix modal container backgrounds
    sed -i '' 's/bg-navy-dark\/90 backdrop-blur-sm border border-white\/10/bg-navy-dark border border-gold\/20/g' "$file"
    
    # Fix input field sizes in modals - reduce padding
    sed -i '' 's/px-4 py-3 bg-navy/px-3 py-2 bg-navy/g' "$file"
    
    # Fix modal spacing
    sed -i '' 's/p-6 space-y-6/p-4 space-y-4/g' "$file"
    
  fi
done

echo "Modal and icon fixes complete!"
