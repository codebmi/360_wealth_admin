# PWN Mapping - Final Summary ✅

## 🎯 Alle Vragen Beantwoord!

### ✅ Geverifieerd met PWN_1.2 Excel

| Vraag | Antwoord | Status |
|-------|----------|--------|
| Headers op row 3? | ✅ JA | Verified |
| Data start op row 4? | ✅ JA | Verified |
| Wat zijn kolom I & N? | ✅ **EINDMAAND (altijd 12)** | Verified |
| Effectenportefeuille waarde? | ✅ **Som van alles** (aandelen + obligaties + liquiditeiten) | Verified |

---

## 📊 Excel Structuur (Compleet)

### Universal Kolommen (A-N) - ALLE Sheets

```typescript
const COLUMNS = {
  // Basis
  OBJECT: 'A',                 // Object nummer (1, 2, 3...)
  HUIDIGE_WAARDE: 'B',         // Huidige waarde / saldo
  RENDEMENT: 'C',              // Percentage (as decimal: 5% = 0.05)
  
  // Periode
  STARTMAAND: 'D',             // 1-12 (berekend obv startjaar)
  
  // Onttrekkingen (E-I)
  ONTTREKKING_BEDRAG: 'E',     // Bedrag
  ONTTREKKING_START: 'F',      // Startjaar
  ONTTREKKING_EIND: 'G',       // Eindjaar
  ONTTREKKING_FREQ: 'H',       // Frequentie (12=maand, 1=jaar)
  ONTTREKKING_EINDMAAND: 'I',  // ✅ ALTIJD 12 (december)
  
  // Stortingen (J-N)
  STORTING_BEDRAG: 'J',        // Bedrag
  STORTING_START: 'K',         // Startjaar
  STORTING_EIND: 'L',          // Eindjaar
  STORTING_FREQ: 'M',          // Frequentie
  STORTING_EINDMAAND: 'N',     // ✅ ALTIJD 12 (december)
};

const BASE_ROW = 3;  // Headers
// Data: row 4, 5, 6... (BASE_ROW + 1 + objectIndex)
```

---

## 🔑 Belangrijke Mappings

### 1. Maand Berekening (Kolom D)

```typescript
// Startmaand (ALLEEN in Excel, niet in app!)
function calculateStartMonth(startYear: number): number {
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1; // 1-12
  
  if (startYear === currentYear) {
    return currentMonth; // Gebruik huidige maand
  }
  return 1; // Altijd januari voor andere jaren
}
```

**Voorbeelden (nu = november 2025)**:
- Start 2025 → Startmaand = **11** (november)
- Start 2026 → Startmaand = **1** (januari)
- Start 2028 → Startmaand = **1** (januari)

### 2. Eindmaand (Kolom I & N)

```typescript
// Eindmaand is ALTIJD 12 (december)
await writeCellToExcel(..., row, 'I', 12, sheet); // Voor onttrekkingen
await writeCellToExcel(..., row, 'N', 12, sheet); // Voor stortingen
```

**Geen berekening nodig - altijd dezelfde waarde!**

### 3. Effectenportefeuille Waarde (Kolom B)

```typescript
// Totale waarde = som van ALLES
const totaleWaarde = (ep.waardeAandelen || 0) + 
                     (ep.waardeObligaties || 0) + 
                     (ep.waardeLiquiditeiten || 0);

await writeCellToExcel(..., row, 'B', totaleWaarde, sheet);
```

**Niet gesplitst - alles bij elkaar optellen!**

### 4. Netto Waarde Eigen Woning & Onroerend Goed (Kolom B)

```typescript
// Netto waarde = WOZ - Hypotheek
const nettoWaarde = (obj.wozWaarde || 0) - (obj.hypotheekSchuld || 0);

await writeCellToExcel(..., row, 'B', nettoWaarde, sheet);
```

**Berekening in edge function, niet in Excel!**

### 5. Frequentie Conversie (Kolom H & M)

```typescript
// App: 'monthly' of 'yearly'
// Excel: 12 (maand) of 1 (jaar)
function convertFrequency(frequency: string): number {
  if (frequency === 'monthly') return 12;
  if (frequency === 'yearly') return 1;
  return 1; // Default: yearly
}
```

---

## 📁 Complete Documentatie

### Bestanden Gemaakt

```
/Repos/360_wealth_admin/
├── PWN_COMPLETE_MAPPING_PROPOSAL.md       ← 📝 Hoofd voorstel (45+ mappings)
├── PWN_MAPPING_SUMMARY.md                 ← 📄 Korte samenvatting
├── PWN_INTEGRATION_FLOW.md                ← 🔄 Database integratie uitleg
├── PWN_STARTMAAND_LOGIC.md                ← 📅 Maand berekening (start + eind)
├── PWN_EXCEL_STRUCTURE_KOLOMMEN.md        ← 📊 Excel kolommen A-N (verified!)
├── PWN_EIGEN_WONING_MAPPING.md            ← 🏠 Netto waarde berekening
├── PWN_FINAL_SUMMARY.md                   ← ✅ Dit document (overzicht)
└── scripts/
    └── pwn-complete-mapping.sql           ← 💾 Database setup script
```

### Wat Te Doen Nu

1. ✅ **Review alle documenten** - Alles klaar!
2. ⏳ **SQL script runnen** - Vult database met mappings
3. ⏳ **Admin portaal checken** - Zie mappings in UI
4. ⏳ **Edge function updaten** - Implementeer:
   - ✅ Netto waarde berekening (al done)
   - ⏳ Startmaand berekening (kolom D)
   - ⏳ Eindmaand schrijven (kolom I & N) - **ALTIJD 12**
   - ⏳ Effectenportefeuille som (aandelen + obligaties + liquiditeiten)
   - ⏳ Frequentie conversie (monthly → 12, yearly → 1)

---

## 🔧 Edge Function Changes Needed

### Helper Functions

```typescript
// 1. Calculate start month
function calculateStartMonth(startYear: number): number {
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;
  return (startYear === currentYear) ? currentMonth : 1;
}

// 2. Convert frequency
function convertFrequency(frequency: string | null | undefined): number {
  if (frequency === 'monthly') return 12;
  if (frequency === 'yearly') return 1;
  return 1; // Default
}

// 3. Percentage to decimal
function percentageToDecimal(percentage: number): number {
  return percentage / 100;
}
```

### Update Each Write Function

```typescript
// Example: writeEigenWoning
async function writeEigenWoning(analysis: any, accessToken: string, sessionId: string, filePath: string) {
  const ew = analysis.eigenWoning;
  const row = 4;
  const sheet = 'Eigen woning';
  
  // Netto waarde (✅ already done)
  const nettoWaarde = (ew.wozWaarde || 0) - (ew.hypotheekSchuld || 0);
  await writeCellToExcel(..., row, 'B', nettoWaarde, sheet);
  
  // Rendement
  if (ew.waardestijging) {
    await writeCellToExcel(..., row, 'C', percentageToDecimal(ew.waardestijging), sheet);
  }
  
  // Uitgaven cashflow
  if (ew.uitgaven) {
    // ✅ NEW: Startmaand (kolom D)
    const startMonth = calculateStartMonth(ew.periodeVanJaar);
    await writeCellToExcel(..., row, 'D', startMonth, sheet);
    
    // Bedrag
    await writeCellToExcel(..., row, 'E', ew.uitgaven, sheet);
    
    // Periode
    await writeCellToExcel(..., row, 'F', ew.periodeVanJaar, sheet);
    await writeCellToExcel(..., row, 'G', ew.periodeTotJaar, sheet);
    
    // Frequentie
    const freq = convertFrequency(ew.uitgavenFrequency);
    await writeCellToExcel(..., row, 'H', freq, sheet);
    
    // ✅ NEW: Eindmaand (kolom I) - ALTIJD 12
    await writeCellToExcel(..., row, 'I', 12, sheet);
  }
}
```

### Effectenportefeuille Special Case

```typescript
async function writeEffectenportefeuilles(analysis: any, accessToken: string, sessionId: string, filePath: string) {
  const list = analysis.effectenportefeuilles || [];
  const sheet = 'Effectenportefeuilles';
  
  for (let i = 0; i < list.length; i++) {
    const ep = list[i];
    const row = 4 + i;
    
    // ✅ NEW: Totale waarde = SOM van alles
    const totaleWaarde = (ep.waardeAandelen || 0) + 
                         (ep.waardeObligaties || 0) + 
                         (ep.waardeLiquiditeiten || 0);
    await writeCellToExcel(..., row, 'B', totaleWaarde, sheet);
    
    // Rendement
    await writeCellToExcel(..., row, 'C', percentageToDecimal(ep.verwachtRendement), sheet);
    
    // Stortingen
    if (ep.stortingen) {
      const startMonth = calculateStartMonth(ep.stortingenPeriodeVanJaar || currentYear);
      await writeCellToExcel(..., row, 'D', startMonth, sheet);
      await writeCellToExcel(..., row, 'J', ep.stortingen, sheet);
      
      if (ep.stortingenPeriodeVanJaar) {
        await writeCellToExcel(..., row, 'K', ep.stortingenPeriodeVanJaar, sheet);
        await writeCellToExcel(..., row, 'L', ep.stortingenPeriodeTotJaar, sheet);
      }
      
      await writeCellToExcel(..., row, 'M', convertFrequency(ep.stortingenFrequency), sheet);
      await writeCellToExcel(..., row, 'N', 12, sheet); // ✅ Eindmaand altijd 12
    }
    
    // Onttrekkingen
    if (ep.onttrekkingen || ep.uitgaven) {
      const bedrag = ep.onttrekkingen || ep.uitgaven;
      const startYear = ep.uitgavenPeriodeVanJaar || currentYear;
      const startMonth = calculateStartMonth(startYear);
      
      await writeCellToExcel(..., row, 'D', startMonth, sheet);
      await writeCellToExcel(..., row, 'E', bedrag, sheet);
      
      if (ep.uitgavenPeriodeVanJaar) {
        await writeCellToExcel(..., row, 'F', ep.uitgavenPeriodeVanJaar, sheet);
        await writeCellToExcel(..., row, 'G', ep.uitgavenPeriodeTotJaar, sheet);
      }
      
      const freq = ep.onttrekkingenFrequency || ep.uitgavenFrequency;
      await writeCellToExcel(..., row, 'H', convertFrequency(freq), sheet);
      await writeCellToExcel(..., row, 'I', 12, sheet); // ✅ Eindmaand altijd 12
    }
  }
}
```

---

## ✅ Checklist voor Implementatie

### Database (SQL Script)

- [ ] Run `scripts/pwn-complete-mapping.sql`
- [ ] Verify in Supabase dat alle 45+ mappings in `pwn_mappings` staan
- [ ] Check dat alle `question_id` foreign keys correct zijn

### Admin Portaal

- [ ] Open `/dashboard/pwn/mapping`
- [ ] Zie alle mappings per categorie
- [ ] Test edit functionaliteit
- [ ] Verify dat alle Excel cells en sheets correct zijn

### Edge Function

- [ ] Add helper functions:
  - `calculateStartMonth(year)`
  - `convertFrequency(frequency)`
  - `percentageToDecimal(percentage)`
- [ ] Update `writeEigenWoning`:
  - ✅ Netto waarde (done)
  - ⏳ Kolom D (startmaand)
  - ⏳ Kolom I (eindmaand 12)
- [ ] Update `writeOnroerendGoed`:
  - ✅ Netto waarde (done)
  - ⏳ Kolom D (startmaand)
  - ⏳ Kolom I & N (eindmaand 12)
- [ ] Update `writeSpaargeld`:
  - ⏳ Kolom D (startmaand)
  - ⏳ Kolom I & N (eindmaand 12)
  - ⏳ Frequentie conversie
- [ ] Update `writeEffectenportefeuilles`:
  - ⏳ **Totale waarde som** (aandelen + obligaties + liquiditeiten)
  - ⏳ Kolom D (startmaand)
  - ⏳ Kolom I & N (eindmaand 12)
  - ⏳ Frequentie conversie
- [ ] Update `writePrivateMarkets`:
  - ⏳ Kolom D (startmaand)
  - ⏳ Kolom I & N (eindmaand 12)
  - ⏳ Frequentie conversie
- [ ] Update `writeOverigeBezittingen`:
  - ⏳ Kolom D (startmaand)
  - ⏳ Kolom I & N (eindmaand 12)
- [ ] Update `writeOndernemingen`:
  - ⏳ Kolom D (startmaand)
  - ⏳ Kolom I & N (eindmaand 12)
- [ ] Update `writeSchulden`:
  - ⏳ Kolom D (startmaand)
  - ⏳ Kolom I & N (eindmaand 12)
  - ⏳ Frequentie conversie

### Testing

- [ ] Test met dummy analysis data
- [ ] Verify Excel output heeft:
  - ✅ Correcte netto waarde (WOZ - hypotheek)
  - ✅ Correcte totale waarde effecten (som van alles)
  - ✅ Kolom D met startmaand (1-12)
  - ✅ Kolom I & N met eindmaand (12)
  - ✅ Kolom H & M met frequentie (12 of 1)
- [ ] Compare met handmatige PWN template invulling
- [ ] Edge cases testen:
  - Object met alleen stortingen
  - Object met alleen onttrekkingen
  - Object met BEIDE
  - Object zonder periodes

---

## 📞 Contact / Vragen

### Open Vragen (Minor)

1. **Startmaand bij multiple cashflows**: Als een object ZOWEL stortingen (periode 2025-2028) ALS onttrekkingen (periode 2026-2030) heeft, kolom D kan maar 1 waarde hebben. Welke nemen we?
   - Optie A: Vroegste (2025 → startmaand berekenen)
   - Optie B: Gebruik altijd de storting periode (primary)
   - **Voorlopig**: Gebruik vroegste / laatste write wint

2. **Sheet "Output"**: Wat staat daar in? Summary gegevens?
   - **Voorlopig**: Laten we leeg, focus op asset sheets

---

## 🎉 Status

| Component | Status | Notes |
|-----------|--------|-------|
| **Documentatie** | ✅ **Complete** | 7 documents, SQL script |
| **Excel Structuur** | ✅ **Verified** | Kolommen A-N, rows 3-4+ |
| **Database Schema** | ✅ **Ready** | SQL script klaar |
| **Admin Portaal** | ✅ **Ready** | Already implemented |
| **Edge Function** | ⏳ **Needs Update** | Helper functions + 8 write functions |

---

**Last Updated**: November 2025  
**Ready for Implementation**: ✅ YES - All info complete!

