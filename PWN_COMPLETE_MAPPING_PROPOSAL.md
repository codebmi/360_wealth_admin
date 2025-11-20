# PWN 1.2 Complete Mapping Proposal

## 📋 Overzicht

Dit document bevat het volledige voorstel voor het mappen van alle vragen naar PWN 1.2 Excel cellen.

**BELANGRIJK**: Dit is een voorstel - niets is nog uitgevoerd. Alles moet eerst gecontroleerd worden!

---

## 🏗️ Structuur

### Database Schema
```sql
-- pwn_mappings table (bestaand)
CREATE TABLE pwn_mappings (
  id UUID PRIMARY KEY,
  question_id UUID REFERENCES questions(id),
  excel_cell TEXT NOT NULL,          -- Bijvoorbeeld: 'B4', 'C5'
  excel_sheet TEXT NOT NULL,         -- Bijvoorbeeld: 'Eigen woning'
  mapping_type TEXT NOT NULL,        -- 'direct', 'calculated', 'reference'
  notes TEXT,                        -- Extra uitleg
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### Mapping Types
- **`direct`**: Directe waarde (1-op-1 mapping)
- **`calculated`**: Berekende waarde (meerdere velden, zoals WOZ - Hypotheek)
- **`reference`**: Referentie/lookup waarde

---

## 🏠 1. EIGEN WONING (Sheet: "Eigen woning")

### Basisvragen

| Vraag Key | Vraag Tekst | Excel Cell | Sheet | Type | Notes |
|-----------|-------------|------------|-------|------|-------|
| `eigenWoning_omschrijving` | Wat is de omschrijving? | - | - | - | **Geen PWN mapping** (descriptief) |
| `eigenWoning_wozWaarde` | Wat is de WOZ waarde? | **B4** | Eigen woning | `calculated` | **Deel van netto berekening** (WOZ - Hypotheek) |
| `eigenWoning_hypotheekSchuld` | Hoe hoog is de hypotheekschuld? | **B4** | Eigen woning | `calculated` | **Deel van netto berekening** (WOZ - Hypotheek) |

### Cashflow vragen (Extra)

| Vraag Key | Vraag Tekst | Excel Cell | Sheet | Type | Notes |
|-----------|-------------|------------|-------|------|-------|
| `eigenWoning_uitgaven` | Wat zijn de verwachte uitgaven? | **E4** | Eigen woning | `direct` | Onttrekking bedrag |
| `eigenWoning_uitgaven_periodeVanJaar` | Gedurende welke periode (van)? | **F4** | Eigen woning | `direct` | Onttrekking startjaar |
| `eigenWoning_uitgaven_periodeTotJaar` | Gedurende welke periode (tot)? | **G4** | Eigen woning | `direct` | Onttrekking eindjaar |
| `eigenWoning_uitgavenFrequency` | Frequentie uitgaven | **H4** | Eigen woning | `direct` | Monthly=12, Yearly=1 |

### Berekening Logic
```typescript
// In edge function:
const nettoWaarde = wozWaarde - hypotheekSchuld;
// Write to B4
```

---

## 🏢 2. ONROEREND GOED (Sheet: "Overig onroerend goed")

### Basisvragen (per object, rows 4-33)

| Vraag Key | Vraag Tekst | Excel Cell | Sheet | Type | Notes |
|-----------|-------------|------------|-------|------|-------|
| `onroerendGoed_omschrijving` | Wat is de omschrijving? | - | - | - | **Geen PWN mapping** |
| `onroerendGoed_wozWaarde` | Wat is de WOZ waarde? | **B{row}** | Overig onroerend goed | `calculated` | **Netto: WOZ - Hypotheek** |
| `onroerendGoed_hypotheekSchuld` | Hoe hoog is de hypotheekschuld? | **B{row}** | Overig onroerend goed | `calculated` | **Netto: WOZ - Hypotheek** |

### Cashflow vragen (Extra)

| Vraag Key | Vraag Tekst | Excel Cell | Sheet | Type | Notes |
|-----------|-------------|------------|-------|------|-------|
| `onroerendGoed_huuropbrengsten` | Wat zijn de huuropbrengsten? | **J{row}** | Overig onroerend goed | `direct` | Storting bedrag |
| `onroerendGoed_huurPeriodeVanJaar` | Gedurende welke periode (van)? | **K{row}** | Overig onroerend goed | `direct` | Storting startjaar |
| `onroerendGoed_huurPeriodeTotJaar` | Gedurende welke periode (tot)? | **L{row}** | Overig onroerend goed | `direct` | Storting eindjaar |
| `onroerendGoed_huuropbrengstenFrequency` | Frequentie huur | **M{row}** | Overig onroerend goed | `direct` | Monthly=12, Yearly=1 |
| `onroerendGoed_uitgaven` | Wat zijn de verwachte uitgaven? | **E{row}** | Overig onroerend goed | `direct` | Onttrekking bedrag |
| `onroerendGoed_uitgavenPeriodeVanJaar` | Gedurende welke periode (van)? | **F{row}** | Overig onroerend goed | `direct` | Onttrekking startjaar |
| `onroerendGoed_uitgavenPeriodeTotJaar` | Gedurende welke periode (tot)? | **G{row}** | Overig onroerend goed | `direct` | Onttrekking eindjaar |
| `onroerendGoed_uitgavenFrequency` | Frequentie uitgaven | **H{row}** | Overig onroerend goed | `direct` | Monthly=12, Yearly=1 |

---

## 💰 3. SPAARGELD (Sheet: "Spaargeld")

### Basisvragen (per object, rows 4-33)

| Vraag Key | Vraag Tekst | Excel Cell | Sheet | Type | Notes |
|-----------|-------------|------------|-------|------|-------|
| `spaargeld_omschrijving` | Geef een omschrijving | - | - | - | **Geen PWN mapping** |
| `spaargeld_bedrag` | Wat is het bedrag? | **B{row}** | Spaargeld | `direct` | Hoofdwaarde |

### Cashflow vragen (Extra)

| Vraag Key | Vraag Tekst | Excel Cell | Sheet | Type | Notes |
|-----------|-------------|------------|-------|------|-------|
| `spaargeld_verwacht_rendement` | Welk rendement verwacht u? | **C{row}** | Spaargeld | `direct` | Percentage (delen door 100) |
| `spaargeld_extraInkomsten` | Wat zijn de verwachte inkomsten? | **J{row}** | Spaargeld | `direct` | Storting bedrag |
| `spaargeld_extraInkomsten_inkomstenPeriodeVanJaar` | Gedurende welke periode (van)? | **K{row}** | Spaargeld | `direct` | Storting startjaar |
| `spaargeld_extraInkomsten_inkomstenPeriodeTotJaar` | Gedurende welke periode (tot)? | **L{row}** | Spaargeld | `direct` | Storting eindjaar |
| `spaargeld_uitgaven` | Zijn er uitgaven? | **E{row}** | Spaargeld | `direct` | Onttrekking bedrag |
| `spaargeld_uitgaven_uitgavenPeriodeVanJaar` | Gedurende welke periode (van)? | **F{row}** | Spaargeld | `direct` | Onttrekking startjaar |
| `spaargeld_uitgaven_uitgavenPeriodeTotJaar` | Gedurende welke periode (tot)? | **G{row}** | Spaargeld | `direct` | Onttrekking eindjaar |
| `spaargeld_uitgavenFrequency` | Frequentie uitgaven | **H{row}** | Spaargeld | `direct` | Monthly=12, Yearly=1 |

---

## 📈 4. EFFECTENPORTEFEUILLES (Sheet: "Effectenportefeuilles")

### Basisvragen (per object, rows 4-33)

| Vraag Key | Vraag Tekst | Excel Cell | Sheet | Type | Notes |
|-----------|-------------|------------|-------|------|-------|
| `effectenportefeuilles_omschrijving` | Geef een omschrijving | - | - | - | **Geen PWN mapping** |
| `effectenportefeuilles_aandelen` | Hoeveel aandelen? | **B{row}** | Effectenportefeuilles | `direct` | Aandelen waarde |
| `effectenportefeuilles_obligaties` | Hoeveel obligaties? | **TBD** | Effectenportefeuilles | `direct` | **Nog bepalen** |
| `effectenportefeuilles_liquiditeiten` | Hoeveel liquiditeiten? | **TBD** | Effectenportefeuilles | `direct` | **Nog bepalen** |

### Cashflow vragen (Extra)

| Vraag Key | Vraag Tekst | Excel Cell | Sheet | Type | Notes |
|-----------|-------------|------------|-------|------|-------|
| `effectenportefeuilles_extraInkomsten` | Wat is het verwachte netto rendement? | **C{row}** | Effectenportefeuilles | `direct` | Percentage (delen door 100) |
| `effectenportefeuilles_stortingen` | Welke stortingen verwacht u? | **J{row}** | Effectenportefeuilles | `direct` | Storting bedrag |
| `effectenportefeuilles_stortingenFrequency` | Frequentie stortingen | **M{row}** | Effectenportefeuilles | `direct` | Monthly=12, Yearly=1 |
| `effectenportefeuilles_onttrekkingen` | Welke onttrekkingen verwacht u? | **E{row}** | Effectenportefeuilles | `direct` | Onttrekking bedrag |
| `effectenportefeuilles_onttrekkingenFrequency` | Frequentie onttrekkingen | **H{row}** | Effectenportefeuilles | `direct` | Monthly=12, Yearly=1 |
| `effectenportefeuilles_uitgaven` | Zijn er uitgaven? | **E{row}** | Effectenportefeuilles | `direct` | Extra uitgaven |
| `effectenportefeuilles_uitgaven_uitgavenPeriodeVanJaar` | Gedurende welke periode (van)? | **F{row}** | Effectenportefeuilles | `direct` | Uitgaven startjaar |
| `effectenportefeuilles_uitgaven_uitgavenPeriodeTotJaar` | Gedurende welke periode (tot)? | **G{row}** | Effectenportefeuilles | `direct` | Uitgaven eindjaar |

---

## 🏦 5. PRIVATE MARKETS (Sheet: "Private Equity")

### Basisvragen (per object, rows 4-33)

| Vraag Key | Vraag Tekst | Excel Cell | Sheet | Type | Notes |
|-----------|-------------|------------|-------|------|-------|
| `privateMarkets_omschrijving` | Geef de omschrijving | - | - | - | **Geen PWN mapping** |
| `privateMarkets_waarde` | Wat is de waarde? | **B{row}** | Private Equity | `direct` | Hoofdwaarde |

### Cashflow vragen (Extra)

| Vraag Key | Vraag Tekst | Excel Cell | Sheet | Type | Notes |
|-----------|-------------|------------|-------|------|-------|
| `privateMarkets_verwacht_rendement` | Welk rendement verwacht u? | **C{row}** | Private Equity | `direct` | Percentage (delen door 100) |
| `privateMarkets_stortingen` | Welke stortingen verwacht u? | **J{row}** | Private Equity | `direct` | Storting bedrag |
| `privateMarkets_stortingenFrequency` | Frequentie stortingen | **M{row}** | Private Equity | `direct` | Monthly=12, Yearly=1 |
| `privateMarkets_onttrekkingen` | Welke onttrekkingen verwacht u? | **E{row}** | Private Equity | `direct` | Onttrekking bedrag |
| `privateMarkets_onttrekkingenFrequency` | Frequentie onttrekkingen | **H{row}** | Private Equity | `direct` | Monthly=12, Yearly=1 |

---

## 📦 6. OVERIGE BEZITTINGEN (Sheet: "Overige bezittingen")

### Basisvragen (per object, rows 4-33)

| Vraag Key | Vraag Tekst | Excel Cell | Sheet | Type | Notes |
|-----------|-------------|------------|-------|------|-------|
| `overigeBezittingen_omschrijving` | Geef een omschrijving | - | - | - | **Geen PWN mapping** |
| `overigeBezittingen_waarde` | Wat is de waarde? | **B{row}** | Overige bezittingen | `direct` | Hoofdwaarde |

---

## 🏢 7. ONDERNEMINGEN (Sheet: "Ondernemingen")

### Basisvragen (per object, rows 4-33)

| Vraag Key | Vraag Tekst | Excel Cell | Sheet | Type | Notes |
|-----------|-------------|------------|-------|------|-------|
| `ondernemingen_naam` | Wat is de naam? | - | - | - | **Geen PWN mapping** |
| `ondernemingen_eigenVermogen` | Wat is het eigen vermogen? | **B{row}** | Ondernemingen | `direct` | Hoofdwaarde |

### Cashflow vragen (Extra)

| Vraag Key | Vraag Tekst | Excel Cell | Sheet | Type | Notes |
|-----------|-------------|------------|-------|------|-------|
| `ondernemingen_groei_percentage` | Met welk percentage stijgt de onderneming? | **C{row}** | Ondernemingen | `direct` | Percentage (delen door 100) |

---

## 💳 8. SCHULDEN (Sheet: "Schulden")

### Basisvragen (per object, rows 4-33)

| Vraag Key | Vraag Tekst | Excel Cell | Sheet | Type | Notes |
|-----------|-------------|------------|-------|------|-------|
| `schulden_omschrijving` | Wat is de omschrijving? | - | - | - | **Geen PWN mapping** |
| `schulden_schuldWaarde` | Wat is de schuld waarde? | **B{row}** | Schulden | `direct` | Hoofdwaarde (negatief) |

### Cashflow vragen (Extra)

| Vraag Key | Vraag Tekst | Excel Cell | Sheet | Type | Notes |
|-----------|-------------|------------|-------|------|-------|
| `schulden_rente_percentage` | Wat is het rente percentage? | **C{row}** | Schulden | `direct` | Percentage (delen door 100) |
| `schulden_uitgaven` | Welke aflossingen verwacht u? | **E{row}** | Schulden | `direct` | Onttrekking bedrag |
| `schulden_uitgaven_periodeVanJaar` | Gedurende welke periode (van)? | **F{row}** | Schulden | `direct` | Onttrekking startjaar |
| `schulden_uitgaven_periodeTotJaar` | Gedurende welke periode (tot)? | **G{row}** | Schulden | `direct` | Onttrekking eindjaar |
| `schulden_uitgavenFrequency` | Frequentie aflossingen | **H{row}** | Schulden | `direct` | Monthly=12, Yearly=1 |

---

## 📅 PERIODE & MAAND MAPPING LOGICA

### Belangrijk: Startmaand Berekening

**BELANGRIJK**: De maand component bestaat **ALLEEN in de PWN Excel sheets**, NIET in de app!

- ✅ **App vraagt**: `periodeVanJaar` (2025), `periodeTotJaar` (2028)
- ✅ **Excel krijgt**: Startjaar (F/K), Eindjaar (G/L), **EN Startmaand (D)** ← Edge function berekent dit!

Voor cashflow periodes moet de **startmaand** worden berekend en ingevuld in **kolom D**:

```typescript
// Kolom D: Startmaand jr 1
const huidigeJaar = new Date().getFullYear();
const huidigeMaand = new Date().getMonth() + 1; // 1-12

let startmaand;
if (startjaar === huidigeJaar) {
  // Als startjaar = huidig jaar → gebruik huidige maand
  startmaand = huidigeMaand;  // Bijvoorbeeld: november = 11
} else if (startjaar > huidigeJaar) {
  // Als startjaar = toekomst → altijd januari
  startmaand = 1;
} else {
  // Als startjaar = verleden → gebruik januari
  startmaand = 1;
}

// Kolom D krijgt deze waarde
await writeCellToExcel(..., 'D{row}', startmaand, sheet);
```

### Voorbeelden

| Scenario | Huidig Jaar | Huidig Maand | Start Jaar | Kolom D (Startmaand) |
|----------|-------------|--------------|------------|----------------------|
| Start nu | 2025 | 11 (nov) | 2025 | **11** |
| Start volgend jaar | 2025 | 11 (nov) | 2026 | **1** (jan) |
| Start 2028 | 2025 | 11 (nov) | 2028 | **1** (jan) |
| Start vorig jaar | 2025 | 11 (nov) | 2024 | **1** (jan) |

### Eindmaand
- **Eindmaand is ALTIJD 12 (december)** voor het eindjaar
- Dit wordt niet expliciet in Excel gezet (impliciete regel in PWN template)

### Impacteerd Mappings

Dit geldt voor ALLE cashflow periode vragen:

| Categorie | Vraag Type | App Data | Excel Kolommen | Edge Function Actie |
|-----------|-----------|----------|----------------|---------------------|
| Eigen Woning | Uitgaven periode | `periodeVanJaar`, `periodeTotJaar` | **D4** (maand), F4 (van), G4 (tot) | Berekent startmaand |
| Onroerend Goed | Huur periode | `huurPeriodeVanJaar`, `huurPeriodeTotJaar` | **D{row}** (maand), K{row} (van), L{row} (tot) | Berekent startmaand |
| Onroerend Goed | Uitgaven periode | `uitgavenPeriodeVanJaar`, `uitgavenPeriodeTotJaar` | **D{row}** (maand), F{row} (van), G{row} (tot) | Berekent startmaand |
| Spaargeld | Inkomsten periode | `inkomstenPeriodeVanJaar`, `inkomstenPeriodeTotJaar` | **D{row}** (maand), K{row} (van), L{row} (tot) | Berekent startmaand |
| Spaargeld | Uitgaven periode | `uitgavenPeriodeVanJaar`, `uitgavenPeriodeTotJaar` | **D{row}** (maand), F{row} (van), G{row} (tot) | Berekent startmaand |
| Effectenportefeuilles | Uitgaven periode | `uitgavenPeriodeVanJaar`, `uitgavenPeriodeTotJaar` | **D{row}** (maand), F{row} (van), G{row} (tot) | Berekent startmaand |
| Schulden | Aflossing periode | `periodeVanJaar`, `periodeTotJaar` | **D{row}** (maand), F{row} (van), G{row} (tot) | Berekent startmaand |

**KEY POINT**: 
- 🔵 **App Data**: Alleen JAREN (2025, 2028, etc.)
- 🟢 **Excel Needs**: MAAND (kolom D) + JAREN (kolom F/G of K/L)
- 🔴 **Edge Function**: Berekent maand obv jaar + huidige datum

---

## 🔧 IMPLEMENTATIE PLAN

### Fase 1: Database Setup (SQL Script)

**Bestand**: `/360_wealth_admin/scripts/pwn-complete-mapping.sql`

```sql
-- Dit script voegt ALLE mappings toe aan de database
-- BELANGRIJK: Eerst controleren voordat uitvoeren!

-- Eerst alle bestaande mappings verwijderen (optioneel)
-- DELETE FROM pwn_mappings;

-- Helper function om question_id te vinden
CREATE OR REPLACE FUNCTION get_question_id(key TEXT) 
RETURNS UUID AS $$
  SELECT id FROM questions WHERE question_key = key LIMIT 1;
$$ LANGUAGE SQL;

-- ============================================================================
-- 1. EIGEN WONING MAPPINGS
-- ============================================================================

-- WOZ Waarde (calculated - deel van netto)
INSERT INTO pwn_mappings (question_id, excel_cell, excel_sheet, mapping_type, notes)
VALUES (
  get_question_id('eigenWoning_wozWaarde'),
  'B4',
  'Eigen woning',
  'calculated',
  'Netto waarde berekening: B4 = WOZ Waarde - Hypotheekschuld'
);

-- Hypotheekschuld (calculated - deel van netto)
INSERT INTO pwn_mappings (question_id, excel_cell, excel_sheet, mapping_type, notes)
VALUES (
  get_question_id('eigenWoning_hypotheekSchuld'),
  'B4',
  'Eigen woning',
  'calculated',
  'Netto waarde berekening: B4 = WOZ Waarde - Hypotheekschuld'
);

-- Uitgaven
INSERT INTO pwn_mappings (question_id, excel_cell, excel_sheet, mapping_type, notes)
VALUES (
  get_question_id('eigenWoning_uitgaven'),
  'E4',
  'Eigen woning',
  'direct',
  'Onttrekking bedrag (uitgaven)'
);

-- Uitgaven periode van
INSERT INTO pwn_mappings (question_id, excel_cell, excel_sheet, mapping_type, notes)
VALUES (
  get_question_id('eigenWoning_uitgaven_periodeVanJaar'),
  'F4',
  'Eigen woning',
  'direct',
  'Onttrekking startjaar'
);

-- Uitgaven periode tot
INSERT INTO pwn_mappings (question_id, excel_cell, excel_sheet, mapping_type, notes)
VALUES (
  get_question_id('eigenWoning_uitgaven_periodeTotJaar'),
  'G4',
  'Eigen woning',
  'direct',
  'Onttrekking eindjaar'
);

-- ... (etc voor alle andere categorieën)

-- Drop helper function
DROP FUNCTION IF EXISTS get_question_id(TEXT);
```

### Fase 2: Edge Function Update

**Bestand**: `/360_wealth_a/pwn/edge_function_pwn_1_2.ts`

#### A. Voeg Helper Functie Toe

```typescript
// Helper function: Calculate start month based on year
function calculateStartMonth(startYear: number): number {
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1; // 1-12
  
  if (startYear === currentYear) {
    return currentMonth; // Use current month if starting this year
  }
  // Always January for future or past years
  return 1;
}

// Helper function: Convert frequency to Excel format
function convertFrequency(frequency: string | null | undefined): number {
  if (frequency === 'monthly') return 12;
  if (frequency === 'yearly') return 1;
  return 1; // Default to yearly
}

// Helper function: Convert percentage to decimal
function percentageToDecimal(percentage: number | null | undefined): number {
  if (percentage == null) return 0;
  return percentage / 100;
}
```

#### B. Update Alle Write Functies

Functie updates needed:
- ✅ `writeEigenWoning` - DONE (netto berekening) + ⚠️ NEEDS startmaand
- ✅ `writeOnroerendGoed` - DONE (netto berekening) + ⚠️ NEEDS startmaand
- ⚠️  `writeSpaargeld` - Needs frequency + startmaand mapping
- ⚠️  `writeEffectenportefeuilles` - Needs aandelen/obligaties split + frequency + startmaand
- ⚠️  `writePrivateMarkets` - Needs frequency + startmaand mapping
- ⚠️  `writeSchulden` - Needs frequency + startmaand mapping

#### C. Voorbeeld Update: writeEigenWoning

```typescript
async function writeEigenWoning(analysis: any, accessToken: string, sessionId: string, filePath: string) {
  if (!analysis.eigenWoning) return;
  
  const ew = analysis.eigenWoning;
  const sheet = SHEETS.EIGEN_WONING;
  const row = BASE_ROW + 1; // Row 4
  
  console.log(`📝 Writing Eigen Woning to sheet: "${sheet}"`);
  
  // Calculate netto waarde (WOZ - Hypotheek)
  const wozWaarde = ew.wozWaarde || 0;
  const hypotheekSchuld = ew.hypotheekSchuld || 0;
  const nettoWaarde = wozWaarde - hypotheekSchuld;
  
  console.log(`   💰 WOZ: €${wozWaarde}, Hypotheek: €${hypotheekSchuld}, Netto: €${nettoWaarde}`);
  
  // Write netto waarde to B4
  if (nettoWaarde !== 0) {
    await writeCellToExcel(accessToken, sessionId, filePath, row, COLUMNS.HUIDIGE_WAARDE, nettoWaarde, sheet);
  }
  
  // Waardestijging percentage
  if (ew.waardestijging !== undefined) {
    await writeCellToExcel(accessToken, sessionId, filePath, row, COLUMNS.RENDEMENT, percentageToDecimal(ew.waardestijging), sheet);
  }
  
  // Cashflow: Uitgaven
  if (ew.uitgaven) {
    await writeCellToExcel(accessToken, sessionId, filePath, row, COLUMNS.ONTTREKKING_BEDRAG, ew.uitgaven, sheet);
    
    // 🆕 STARTMAAND (kolom D)
    if (ew.uitgaven_periodeVanJaar || ew.periodeVanJaar) {
      const startYear = ew.uitgaven_periodeVanJaar || ew.periodeVanJaar;
      const startMonth = calculateStartMonth(startYear);
      await writeCellToExcel(accessToken, sessionId, filePath, row, COLUMNS.STARTMAAND, startMonth, sheet);
      console.log(`   📅 Startmaand: ${startMonth} (jaar: ${startYear})`);
    }
    
    // Startjaar onttrekking (kolom F)
    if (ew.uitgaven_periodeVanJaar || ew.periodeVanJaar) {
      await writeCellToExcel(accessToken, sessionId, filePath, row, COLUMNS.ONTTREKKING_START, ew.uitgaven_periodeVanJaar || ew.periodeVanJaar, sheet);
    }
    
    // Eindjaar onttrekking (kolom G)
    if (ew.uitgaven_periodeTotJaar || ew.periodeTotJaar) {
      await writeCellToExcel(accessToken, sessionId, filePath, row, COLUMNS.ONTTREKKING_EIND, ew.uitgaven_periodeTotJaar || ew.periodeTotJaar, sheet);
    }
    
    // 🆕 Frequentie onttrekking (kolom H)
    if (ew.uitgavenFrequency) {
      const frequency = convertFrequency(ew.uitgavenFrequency);
      await writeCellToExcel(accessToken, sessionId, filePath, row, COLUMNS.ONTTREKKING_FREQ, frequency, sheet);
      console.log(`   🔄 Frequentie: ${ew.uitgavenFrequency} → ${frequency}`);
    }
  }
  
  console.log('✅ Eigen Woning written successfully');
}
```

### Fase 3: Admin Portaal Verificatie

**URL**: `/dashboard/pwn/mapping`

Functionaliteit:
1. Toon alle mappings per categorie
2. Indicator voor `calculated` vs `direct`
3. Notes zichtbaar maken
4. Bulk edit mogelijkheid
5. Export naar CSV voor controle

### Fase 4: Testing & Validatie

1. **Unit Tests** - Test elke mapping functie
2. **Integration Test** - Volledige analyse → Excel
3. **Manual Verification** - Check Excel output
4. **Admin Check** - Verify in admin portaal

---

## 📊 STATISTIEKEN

### Totaal per Mapping Type

| Type | Aantal | Percentage |
|------|--------|------------|
| `direct` | ~45 | 75% |
| `calculated` | ~4 | 7% |
| Geen PWN mapping | ~11 | 18% |

### Totaal per Categorie

| Categorie | Basis | Cashflow | Totaal |
|-----------|-------|----------|--------|
| Eigen Woning | 3 | 4 | 7 |
| Onroerend Goed | 3 | 8 | 11 |
| Spaargeld | 2 | 7 | 9 |
| Effectenportefeuilles | 4 | 7 | 11 |
| Private Markets | 2 | 5 | 7 |
| Overige Bezittingen | 2 | 0 | 2 |
| Ondernemingen | 2 | 1 | 3 |
| Schulden | 2 | 5 | 7 |

**TOTAAL**: ~60 vragen

---

## ⚠️ AANDACHTSPUNTEN

### 1. Berekende Waarden
- Eigen woning: WOZ - Hypotheek → B4
- Onroerend goed: WOZ - Hypotheek → B{row}
- Deze berekening gebeurt in edge function, NIET in Excel

### 2. Frequency Conversie
- App: `monthly` | `yearly`
- Excel: `12` voor monthly, `1` voor yearly

### 3. Percentage Conversie
- App: `5` (betekent 5%)
- Excel: `0.05` (delen door 100)

### 4. Multiple Objects
- Rows 4-33 (max 30 objecten per categorie)
- Row = BASE_ROW (3) + object_index + 1

### 5. Effectenportefeuille Specifiek
- **VRAAG**: Hoe splitsen we Aandelen/Obligaties/Liquiditeiten?
- **OPTIE 1**: 3 aparte kolommen (B, C, D?)
- **OPTIE 2**: Som in B, verhoudingen in notes
- **VOORSTEL**: Nog te bepalen na Excel template check

---

## ✅ VOLGENDE STAPPEN

### 1. Review & Approve
- [ ] Controleer alle mappings
- [ ] Verify Excel cel nummers
- [ ] Check calculated logic
- [ ] Approve effectenportefeuille oplossing

### 2. Implement
- [ ] Run SQL script voor mappings
- [ ] Update edge function
- [ ] Test in admin portaal
- [ ] Update documentatie

### 3. Deploy
- [ ] Deploy edge function
- [ ] Verify in production
- [ ] Monitor PWN logs
- [ ] Update users

---

**Last Updated**: November 2025  
**Version**: PWN 1.2  
**Status**: 🟡 PROPOSAL - Wacht op goedkeuring

