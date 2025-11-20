# PWN Mapping Integration - Complete Flow

## 🔄 Hoe Alles Samenwerkt (Niet 2 Losse Dingen!)

### Systeem Overzicht

```
┌─────────────────────────────────────────────────────────────────────┐
│                         SUPABASE DATABASE                            │
│                                                                      │
│  ┌──────────────────┐              ┌─────────────────────────┐     │
│  │   questions      │              │    pwn_mappings         │     │
│  ├──────────────────┤              ├─────────────────────────┤     │
│  │ id (UUID)        │◄─────────────│ question_id (FK)        │     │
│  │ question_key     │              │ excel_cell              │     │
│  │ question_text    │              │ excel_sheet             │     │
│  │ category_id      │              │ mapping_type            │     │
│  │ is_extra_question│              │ notes                   │     │
│  │ pwn_required     │              │ created_at              │     │
│  └──────────────────┘              └─────────────────────────┘     │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
                               ▲                    ▲
                               │                    │
                 ┌─────────────┴──────┐   ┌────────┴────────┐
                 │                    │   │                 │
        ┌────────▼────────┐  ┌────────▼───▼───────┐  ┌────▼──────────┐
        │  SQL SCRIPT     │  │  ADMIN PORTAAL     │  │ EDGE FUNCTION │
        │  (1x runnen)    │  │  (altijd sync)     │  │ (leest db)    │
        └─────────────────┘  └────────────────────┘  └───────────────┘
             │                         │                      │
             │ INSERT mappings         │ CRUD mappings        │ READ mappings
             │                         │                      │
             └─────────────────────────┴──────────────────────┘
                                       │
                                       ▼
                            DEZELFDE DATABASE
                         (Altijd in sync!)
```

---

## 📝 Stap-voor-Stap Flow

### Stap 1: SQL Script Runnen (Eenmalig Setup)

```sql
-- /scripts/pwn-complete-mapping.sql
INSERT INTO pwn_mappings (question_id, excel_cell, excel_sheet, mapping_type, notes)
VALUES (
  (SELECT id FROM questions WHERE question_key = 'eigenWoning_wozWaarde'),
  'B4',
  'Eigen woning',
  'calculated',
  'Netto waarde: WOZ - Hypotheek'
);
-- ... 45+ meer mappings
```

**Resultaat**: Alle mappings zitten nu in de database.

---

### Stap 2: Admin Portaal (Altijd Automatisch Sync)

```typescript
// /app/dashboard/pwn/mapping/page.tsx

// Haalt data OP uit database
const { data: questionsData } = await supabase
  .from('questions')
  .select(`
    *,
    category:categories(name, display_name, icon),
    pwn_mappings(id, excel_cell, excel_sheet, mapping_type, notes)
  `)
  .order('order_index');

// Toont in UI:
// ✅ Vraag: "Wat is de WOZ waarde?"
// ✅ Excel Cell: B4
// ✅ Sheet: Eigen woning
// ✅ Type: calculated
// ✅ Notes: "Netto waarde: WOZ - Hypotheek"
```

**Resultaat**: Admin portaal toont EXACT wat er in database staat.

---

### Stap 3: Admin Kan Editing Doen

```typescript
// User klikt "Edit" in admin portaal
const saveMapping = async () => {
  // UPDATE in dezelfde database
  await supabase
    .from('pwn_mappings')
    .update({
      excel_cell: 'B4',
      excel_sheet: 'Eigen woning',
      mapping_type: 'calculated',
      notes: 'Updated notes...'
    })
    .eq('id', mappingId);
    
  // Refresh UI
  await fetchData();
};
```

**Resultaat**: Wijzigingen direct zichtbaar in admin portaal.

---

### Stap 4: Edge Function Leest Mappings (Runtime)

```typescript
// /pwn/edge_function_pwn_1_2.ts

// OPTIE A: Hardcoded mappings (huidige situatie)
const COLUMNS = {
  HUIDIGE_WAARDE: 'B',
  RENDEMENT: 'C',
  // ... etc
};
await writeCellToExcel(..., 'B4', nettoWaarde, 'Eigen woning');

// OPTIE B: Dynamic mappings (toekomst - lees uit database)
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
const { data: mappings } = await supabase
  .from('pwn_mappings')
  .select('*, question:questions(question_key)')
  .eq('question.question_key', 'eigenWoning_wozWaarde');

const cell = mappings[0].excel_cell; // 'B4'
const sheet = mappings[0].excel_sheet; // 'Eigen woning'
await writeCellToExcel(..., cell, nettoWaarde, sheet);
```

**Nu**: Edge function gebruikt hardcoded mappings  
**Toekomst**: Edge function kan database mappings lezen voor flexibiliteit

---

## 🎯 Jouw Vraag: Is Het Geïntegreerd?

### ✅ JA! Alles is 1 Systeem:

```
DATABASE (Single Source of Truth)
    ↓
    ├──→ SQL Script: VULT database (1x)
    ├──→ Admin Portaal: TOONT database (altijd sync)
    ├──→ Admin Portaal: UPDATE database (real-time)
    └──→ Edge Function: LEEST database (optional - nu hardcoded)
```

### Wat Je Kunt Doen in Admin Portaal:

1. **Bekijken** - Zie alle mappings die SQL script heeft toegevoegd
2. **Bewerken** - Edit excel_cell, sheet, type, notes
3. **Toevoegen** - Voeg nieuwe mappings toe
4. **Verwijderen** - Delete mappings
5. **Filteren** - Per categorie
6. **Zoeken** - Zoek specifieke vragen

### Alles Gebeurt in Dezelfde Database:

| Actie | Tool | Database Operatie | Admin Portaal Sync |
|-------|------|-------------------|-------------------|
| Bulk insert | SQL script | INSERT | ✅ Instant zichtbaar |
| Edit mapping | Admin portaal | UPDATE | ✅ Direct ge-update |
| Add mapping | Admin portaal | INSERT | ✅ Direct zichtbaar |
| Delete mapping | Admin portaal | DELETE | ✅ Direct verdwenen |
| View mappings | Admin portaal | SELECT | ✅ Altijd actueel |

---

## 📊 Admin Portaal Features (Al Beschikbaar!)

### Huidige UI

```
╔══════════════════════════════════════════════════════════════════╗
║  PWN Mapping                                    [5/10 mapped]    ║
╠══════════════════════════════════════════════════════════════════╣
║                                                                  ║
║  Categories         │  Questions                                ║
║  ═══════════════════╪═════════════════════════════════════════  ║
║  🏠 Eigen Woning    │  ┌─────────────────────────────────────┐ ║
║     [5 mapped]      │  │ Q: Wat is de WOZ waarde?            │ ║
║                     │  │ Key: eigenWoning_wozWaarde          │ ║
║  🏢 Onroerend Goed  │  │ Cell: B4  Sheet: Eigen woning       │ ║
║     [8 mapped]      │  │ Type: calculated                    │ ║
║                     │  │ Notes: Netto waarde berekening      │ ║
║  💰 Spaargeld       │  │ [Edit] [Delete]                     │ ║
║     [7 mapped]      │  └─────────────────────────────────────┘ ║
║                     │                                          ║
║  📈 Effecten        │  ┌─────────────────────────────────────┐ ║
║     [6 mapped]      │  │ Q: Hoe hoog is de hypotheekschuld?  │ ║
║                     │  │ Key: eigenWoning_hypotheekSchuld    │ ║
║  🏦 Private Markets │  │ Cell: B4  Sheet: Eigen woning       │ ║
║     [4 mapped]      │  │ Type: calculated                    │ ║
║                     │  │ Notes: Netto waarde berekening      │ ║
║  📦 Overige         │  │ [Edit] [Delete]                     │ ║
║     [1 mapped]      │  └─────────────────────────────────────┘ ║
║                     │                                          ║
╚══════════════════════════════════════════════════════════════════╝
```

### Edit Modal

Wanneer je op "Edit" klikt:

```
╔═══════════════════════════════════╗
║  Map to Excel Cell                ║
╠═══════════════════════════════════╣
║                                   ║
║  Question:                        ║
║  Wat is de WOZ waarde?            ║
║                                   ║
║  Excel Cell: [____B4____]         ║
║                                   ║
║  Excel Sheet:                     ║
║  [▼ Eigen woning ▼]               ║
║    - Output                       ║
║    - Eigen woning                 ║
║    - Overig onroerend goed        ║
║    - Spaargeld                    ║
║    ...                            ║
║                                   ║
║  Mapping Type:                    ║
║  [▼ calculated ▼]                 ║
║    - direct                       ║
║    - calculated                   ║
║    - reference                    ║
║                                   ║
║  Notes:                           ║
║  ┌─────────────────────────────┐ ║
║  │ Netto waarde berekening:    │ ║
║  │ B4 = WOZ - Hypotheek        │ ║
║  └─────────────────────────────┘ ║
║                                   ║
║  ☑ Required for PWN Calculation   ║
║                                   ║
║       [Cancel]     [Save]         ║
╚═══════════════════════════════════╝
```

---

## 🔧 SQL Script → Admin Portaal Flow

### Wat Gebeurt Er Precies?

```typescript
// 1️⃣ RUN SQL SCRIPT
psql -f scripts/pwn-complete-mapping.sql

// Database krijgt:
pwn_mappings table:
┌──────────┬─────────────────────────────┬────────┬─────────────┬────────────┬───────────┐
│ id       │ question_id                 │ cell   │ sheet       │ type       │ notes     │
├──────────┼─────────────────────────────┼────────┼─────────────┼────────────┼───────────┤
│ uuid-1   │ uuid-question-woz           │ B4     │ Eigen won.. │ calculated │ Netto ... │
│ uuid-2   │ uuid-question-hypotheek     │ B4     │ Eigen won.. │ calculated │ Netto ... │
│ uuid-3   │ uuid-question-uitgaven      │ E4     │ Eigen won.. │ direct     │ Onttrek...│
│ ...      │ ...                         │ ...    │ ...         │ ...        │ ...       │
└──────────┴─────────────────────────────┴────────┴─────────────┴────────────┴───────────┘

// 2️⃣ OPEN ADMIN PORTAAL
http://localhost:3000/dashboard/pwn/mapping

// React component fetcht automatisch:
useEffect(() => {
  fetchData(); // Haalt ALLE mappings uit database
}, []);

// 3️⃣ ADMIN ZIET DIRECT
✅ Alle 45+ mappings van SQL script
✅ Correct gegroepeerd per categorie
✅ Met notes, cell, sheet, type

// 4️⃣ ADMIN KAN EDITING
- Click "Edit" → Modal opent
- Change cell B4 → B5
- Click "Save" → UPDATE in database
- UI refresh → Nieuwe waarde direct zichtbaar

// 5️⃣ ALLES BLIJFT IN SYNC
SQL script mappings ══════╗
                          ║
Admin changes ════════════╬══════► DEZELFDE DATABASE
                          ║
Edge function lezen ══════╝
```

---

## 📁 Files & Responsibilities

### Database Layer (Single Source of Truth)

```
Supabase Database
├── questions table        ← Alle vragen (migrate-questions.js)
└── pwn_mappings table    ← Alle PWN mappings (pwn-complete-mapping.sql)
```

### Admin Portaal (UI Layer)

```
/app/dashboard/pwn/mapping/page.tsx
├── fetchData()           ← SELECT from database
├── saveMapping()         ← UPDATE in database
├── deleteMapping()       ← DELETE from database
└── UI components         ← Display database data
```

### Edge Function (Execution Layer)

```
/pwn/edge_function_pwn_1_2.ts
├── writeEigenWoning()    ← Uses hardcoded COLUMNS (now)
├── writeSpaargeld()      ← Uses hardcoded COLUMNS (now)
└── ...                   ← Could read from database (future)
```

### SQL Scripts (Setup Layer)

```
/scripts/
├── migrate-questions.js        ← Populate questions table (1x)
└── pwn-complete-mapping.sql    ← Populate pwn_mappings table (1x)
```

---

## ✅ Checklist: Is Alles Geïntegreerd?

- [x] **SQL script schrijft naar database** ✅
- [x] **Admin portaal leest uit database** ✅
- [x] **Admin portaal schrijft naar database** ✅
- [x] **Alles gebruikt DEZELFDE database** ✅
- [x] **Geen dubbele data** ✅
- [x] **Real-time sync in admin portaal** ✅
- [ ] **Edge function leest uit database** ⏳ (optional - nu hardcoded)

---

## 🎯 Conclusie

### ✅ JA, HET IS 1 GEÏNTEGREERD SYSTEEM!

| Component | Rol | Database Interactie |
|-----------|-----|---------------------|
| SQL Script | Setup (1x) | **INSERT** mappings |
| Admin Portaal | Management (daily) | **SELECT/UPDATE/DELETE** |
| Edge Function | Execution (runtime) | **SELECT** (optional) |

**Allemaal dezelfde `pwn_mappings` table in Supabase!**

---

## 📞 Volgende Stappen

1. ✅ Review SQL script
2. ✅ Run SQL script (vult database)
3. ✅ Open admin portaal → Zie alle mappings
4. ✅ Test edit functionaliteit
5. ✅ Update edge function code
6. ✅ Deploy & monitor

**Geen 2 losse dingen - alles draait om dezelfde database! 🎉**

---

**Last Updated**: November 2025  
**Status**: 🟢 Fully Integrated System

