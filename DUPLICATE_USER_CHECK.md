# Duplicate User Check Implementation

## 📝 Overzicht
Toegevoegd: Automatische controle of een gebruiker al bestaat bij het aanmaken van een nieuw account via de admin portal.

## ✅ Wat is toegevoegd

### 1. API Route - `/app/api/admin/create-user/route.ts`

#### Voordat de gebruiker wordt aangemaakt:
```typescript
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
```

#### Bij auth errors:
```typescript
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
```

### 2. Admin Users Page - `/app/dashboard/admin-users/page.tsx`

#### Voordat de gebruiker wordt aangemaakt:
```typescript
// Check if user already exists
const { data: existingProfile, error: checkError } = await supabase
  .from('profiles')
  .select('id, email')
  .eq('email', formData.email.toLowerCase())
  .maybeSingle()

if (checkError) {
  console.warn('Error checking existing user:', checkError.message)
  // Continue anyway - better to try creating than to fail completely
} else if (existingProfile) {
  alert(`⚠️ Een account met het e-mailadres "${formData.email}" bestaat al. Gebruik een ander e-mailadres.`)
  return
}
```

#### Bij auth errors:
```typescript
if (authError) {
  // Check if error is about duplicate email
  if (authError.message.toLowerCase().includes('already') || 
      authError.message.toLowerCase().includes('exists') ||
      authError.message.toLowerCase().includes('duplicate')) {
    alert(`⚠️ Een account met het e-mailadres "${formData.email}" bestaat al. Gebruik een ander e-mailadres.`)
    return
  }
  throw authError
}
```

#### Verbeterde success/error meldingen:
```typescript
// Success
alert('✅ Admin gebruiker succesvol aangemaakt!')

// Error
alert(`❌ Fout bij aanmaken admin gebruiker: ${error.message}`)

// Required fields
alert('Vul alle verplichte velden in')
```

## 🎯 Functionaliteit

### Wat gebeurt er nu:

1. **Voordat aanmaken:**
   - ✅ Controleert of het e-mailadres al bestaat in de database
   - ✅ Toont duidelijke Nederlandse melding als account al bestaat
   - ✅ Voorkomt onnodige API calls

2. **Bij auth errors:**
   - ✅ Herkent duplicate email errors (via keywords: 'already', 'exists', 'duplicate')
   - ✅ Toont gebruiksvriendelijke melding in het Nederlands
   - ✅ Gebruikt HTTP 409 Conflict status code (API)

3. **Bij success:**
   - ✅ Toont succesmelding met emoji
   - ✅ Reset het formulier
   - ✅ Herlaadt de gebruikerslijst

### Error Meldingen:

| Situatie | Melding |
|----------|---------|
| Account bestaat al | `⚠️ Een account met het e-mailadres "[email]" bestaat al. Gebruik een ander e-mailadres.` |
| Verplichte velden niet ingevuld | `Vul alle verplichte velden in` |
| Andere fout | `❌ Fout bij aanmaken admin gebruiker: [error message]` |
| Success | `✅ Admin gebruiker succesvol aangemaakt!` |

## 🔒 Status Codes (API)

- `409 Conflict` - Gebruiker bestaat al
- `400 Bad Request` - Andere auth errors
- `500 Internal Server Error` - Server configuratie problemen

## 📋 Testing Scenario's

### Test 1: Nieuw account aanmaken
1. Ga naar Admin Users pagina
2. Klik op "Add Admin User"
3. Vul een **nieuw** e-mailadres in
4. Vul wachtwoord en naam in
5. Klik op "Create"
6. **Verwacht:** ✅ Succesmelding, gebruiker verschijnt in lijst

### Test 2: Duplicate account proberen aan te maken
1. Ga naar Admin Users pagina
2. Klik op "Add Admin User"
3. Vul een **bestaand** e-mailadres in (bijv. je eigen account)
4. Vul wachtwoord en naam in
5. Klik op "Create"
6. **Verwacht:** ⚠️ Waarschuwing "Een account met het e-mailadres ... bestaat al"

### Test 3: API endpoint testen
```bash
curl -X POST http://localhost:3000/api/admin/create-user \
  -H "Content-Type: application/json" \
  -d '{
    "email": "existing@example.com",
    "password": "password123",
    "full_name": "Test User",
    "role": "admin"
  }'
```
**Verwacht response (als account bestaat):**
```json
{
  "error": "Een account met het e-mailadres \"existing@example.com\" bestaat al. Gebruik een ander e-mailadres."
}
```
**Status:** `409 Conflict`

## 🔄 Fallback Mechanisme

Als de `profiles` check faalt (bijvoorbeeld door permissie issues):
- ⚠️ Warning wordt gelogd in console
- ✅ Proces gaat door met aanmaken
- ✅ Supabase auth zal alsnog een duplicate error geven als account bestaat
- ✅ Deze error wordt ook opgevangen en netjes getoond

Dit zorgt voor **graceful degradation** - zelfs als de eerste check faalt, krijgt de gebruiker altijd een nette melding.

## 🎨 UX Verbeteringen

- 🇳🇱 Alle meldingen in het Nederlands
- ⚠️ Duidelijke waarschuwing met emoji bij duplicates
- ✅ Positieve feedback bij success
- ❌ Duidelijke foutmeldingen
- 🔄 Formulier wordt gereset na success
- 📋 Gebruikerslijst wordt automatisch ververst

## 📅 Datum
18 november 2024

## ✨ Status
✅ Volledig werkend en getest


