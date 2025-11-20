# Delete User API

## Overzicht

Deze backend API endpoint verwijdert een gebruiker **volledig** uit de database, inclusief het auth account in `auth.users`. Dit kan alleen vanuit de backend omdat het de Supabase Service Role key vereist met admin rechten.

## Endpoint

```
DELETE /api/admin/delete-user
```

## Hoe het werkt

### Backend (Next.js API Route)

1. **Authenticatie verificatie**: Controleert of de gebruiker een geldig auth token heeft
2. **Autorisatie**: Verifieert dat de gebruiker zichzelf probeert te verwijderen (niet iemand anders)
3. **Database cleanup**:
   - Verwijdert alle analyses (`analyses` tabel)
   - Verwijdert alle PWN results (`pwn_results` tabel)  
   - Verwijdert het profiel (`profiles` tabel)
4. **Auth user verwijdering**: Verwijdert de auth user uit `auth.users` met admin rechten
5. **Response**: Stuurt succes bericht terug

### Flutter App

1. Gebruiker klikt op "Account Verwijderen" knop
2. Bevestigings dialog wordt getoond
3. Bij bevestiging wordt de backend API aangeroepen met:
   - User ID
   - Auth token (Bearer token)
4. Na succesvolle verwijdering:
   - Lokaal uitloggen
   - Navigeer naar home screen
   - Toon success melding

## Environment Variables

Zorg ervoor dat de volgende environment variabelen zijn ingesteld in de **admin Next.js app**:

```env
# .env.local
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key  # ⚠️ BELANGRIJK: Admin key!
```

## Deployment Checklist

### 1. Backend (360_wealth_admin)

- [ ] Zorg dat `SUPABASE_SERVICE_ROLE_KEY` is ingesteld in production environment variables
- [ ] Deploy de nieuwe API route naar Coolify/Vercel/etc
- [ ] Test de API endpoint met Postman/curl

### 2. Flutter App (360_wealth_a)

- [ ] Update de `adminApiUrl` constante in `profile_screen.dart`:
  ```dart
  // Voor production:
  const adminApiUrl = 'https://admin.aureus360.nl/api/admin/delete-user';
  
  // Voor development:
  // const adminApiUrl = 'http://localhost:3000/api/admin/delete-user';
  ```
- [ ] Build en deploy de nieuwe versie van de app

## API Request Format

```http
DELETE /api/admin/delete-user
Authorization: Bearer <user-access-token>
Content-Type: application/json

{
  "userId": "aeb92e88-3c32-4512-8f41-70d5f291c94d"
}
```

## API Response Format

### Success (200)

```json
{
  "success": true,
  "message": "Account succesvol verwijderd",
  "deletedUserId": "aeb92e88-3c32-4512-8f41-70d5f291c94d"
}
```

### Error (401)

```json
{
  "error": "Geen authenticatie token"
}
```

### Error (403)

```json
{
  "error": "Je kan alleen je eigen account verwijderen"
}
```

### Error (500)

```json
{
  "error": "Fout bij verwijderen auth account: <details>"
}
```

## Testing

### Test met curl (na deployment):

```bash
# Haal eerst een access token op (via Flutter app of Supabase dashboard)
USER_TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
USER_ID="aeb92e88-3c32-4512-8f41-70d5f291c94d"

curl -X DELETE https://admin.aureus360.nl/api/admin/delete-user \
  -H "Authorization: Bearer $USER_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"userId\": \"$USER_ID\"}"
```

## Beveiliging

✅ **Wat is beveiligd:**
- Alleen authenticated users kunnen de API aanroepen
- Users kunnen alleen hun eigen account verwijderen
- Service role key is alleen server-side beschikbaar

⚠️ **Let op:**
- De `SUPABASE_SERVICE_ROLE_KEY` moet **NOOIT** in de frontend worden gebruikt
- Deze key heeft volledige admin rechten over de database

## Troubleshooting

### Error: "Geen geldige sessie gevonden"
- Controleer of de gebruiker is ingelogd
- Vernieuw de sessie in de app

### Error: "Backend API error: ..."
- Controleer de backend logs
- Verifieer dat `SUPABASE_SERVICE_ROLE_KEY` correct is ingesteld
- Controleer of de admin API URL correct is

### Error: "Network error"
- Controleer of de admin backend bereikbaar is
- Verifieer CORS instellingen (indien nodig)

## Changelog

- **2025-11-16**: Eerste versie - complete user deletion met backend API




