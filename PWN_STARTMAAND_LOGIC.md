# PWN Startmaand Berekening - Detailed Logic

## 📋 Overzicht

De **startmaand** (kolom D in PWN Excel) bestaat **ALLEEN in Excel**, NIET in de app.

### Data Flow

```
Flutter App                 Edge Function              PWN Excel
├─ periodeVanJaar (2025)   ├─ Krijgt: 2025           ├─ Kolom D: 11 (nov)
├─ periodeTotJaar (2028)   ├─ Berekent: startmaand   ├─ Kolom F: 2025
└─ (geen maand)            ├─ Schrijft: D, F, G       └─ Kolom G: 2028
                           └─ 
```

---

## 🧮 Berekening Logic

### JavaScript/TypeScript Code

```typescript
/**
 * Calculate start month for PWN Excel based on start year
 * 
 * Rules:
 * - If start year = current year → use current month (1-12)
 * - If start year > current year → use January (1)
 * - If start year < current year → use January (1)
 * 
 * @param startYear - The year from app data (periodeVanJaar)
 * @returns month number (1-12)
 */
function calculateStartMonth(startYear: number): number {
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1; // 0-based to 1-based
  
  if (startYear === currentYear) {
    return currentMonth; // Current month if starting this year
  }
  
  // Always January for future or past years
  return 1;
}
```

### Voorbeelden (Vandaag = November 2025)

| Scenario | Start Jaar (App) | Huidig Jaar | Huidig Maand | Berekende Startmaand | Excel Kolom D |
|----------|------------------|-------------|--------------|----------------------|---------------|
| Start dit jaar | 2025 | 2025 | 11 (nov) | **11** | 11 |
| Start volgend jaar | 2026 | 2025 | 11 (nov) | **1** (jan) | 1 |
| Start over 3 jaar | 2028 | 2025 | 11 (nov) | **1** (jan) | 1 |
| Start vorig jaar | 2024 | 2025 | 11 (nov) | **1** (jan) | 1 |

---

## 📅 Eindmaand (Kolom I & N)

### Belangrijk: Eindmaand is ALTIJD 12

**Kolommen**:
- **Kolom I**: Eindmaand voor **onttrekkingen** (uitgaven)
- **Kolom N**: Eindmaand voor **stortingen** (inkomsten)

**Waarde**: Altijd `12` (december)

```typescript
// Voor ALLE cashflows met een periode:
// Onttrekkingen
if (hasOnttrekkingen) {
  await writeCellToExcel(..., row, COLUMNS.ONTTREKKING_EINDMAAND, 12, sheet); // Kolom I
}

// Stortingen
if (hasStortingen) {
  await writeCellToExcel(..., row, COLUMNS.STORTING_EINDMAAND, 12, sheet); // Kolom N
}
```

### Volledige Periode Mapping

| Component | App Data | Excel Kolom | Waarde | Berekening |
|-----------|----------|-------------|--------|------------|
| **Startmaand** | - | **D** | 1-12 | `calculateStartMonth(startjaar)` |
| **Startjaar** | `periodeVanJaar` | **F/K** | 2025+ | Direct van app |
| **Eindjaar** | `periodeTotJaar` | **G/L** | 2025+ | Direct van app |
| **Eindmaand** | - | **I/N** | **12** | Altijd december |
| **Frequentie** | `frequency` | **H/M** | 1 of 12 | `convertFrequency()` |

### Voorbeeld: Volledig Cashflow

```typescript
// App data
const cashflow = {
  bedrag: 1000,
  periodeVanJaar: 2026,
  periodeTotJaar: 2030,
  frequency: 'monthly'
};

// Excel schrijft (Onttrekkingen: kolommen D-I)
await writeCellToExcel(..., row, 'D', calculateStartMonth(2026), sheet); // 1 (jan)
await writeCellToExcel(..., row, 'E', 1000, sheet);                      // Bedrag
await writeCellToExcel(..., row, 'F', 2026, sheet);                      // Startjaar
await writeCellToExcel(..., row, 'G', 2030, sheet);                      // Eindjaar
await writeCellToExcel(..., row, 'H', 12, sheet);                        // Frequentie (monthly)
await writeCellToExcel(..., row, 'I', 12, sheet);                        // ✅ Eindmaand (altijd!)
```

**Resultaat in Excel**:
| D | E | F | G | H | I |
|---|---|---|---|---|---|
| 1 | €1.000 | 2026 | 2030 | 12 | **12** |

Betekenis: "Vanaf januari 2026 tot december 2030, maandelijks €1.000"

### Edge Cases

```typescript
// Als startjaar = null of undefined
if (!startYear) {
  // Skip writing kolom D
  return null;
}

// Als startjaar = 0 of negatief
if (startYear <= 0) {
  // Skip writing kolom D
  return null;
}
```

---

## 📊 Kolom Mapping Per Cashflow Type

### Type 1: Onttrekkingen (Uitgaven, Aflossingen)
```
App Data:
├─ uitgaven (bedrag)
├─ uitgavenPeriodeVanJaar (2025)
└─ uitgavenPeriodeTotJaar (2028)

Excel Kolommen:
├─ D{row}: Startmaand (BEREKEND: 11)
├─ E{row}: Onttrekking bedrag (uitgaven)
├─ F{row}: Onttrekking startjaar (2025)
├─ G{row}: Onttrekking eindjaar (2028)
└─ H{row}: Onttrekking frequentie (12 of 1)
```

### Type 2: Stortingen (Inkomsten, Huur)
```
App Data:
├─ huuropbrengsten (bedrag)
├─ huurPeriodeVanJaar (2025)
└─ huurPeriodeTotJaar (2028)

Excel Kolommen:
├─ D{row}: Startmaand (BEREKEND: 11)
├─ J{row}: Storting bedrag (huuropbrengsten)
├─ K{row}: Storting startjaar (2025)
├─ L{row}: Storting eindjaar (2028)
└─ M{row}: Storting frequentie (12 of 1)
```

---

## 🔧 Implementatie Per Categorie

### 1. Eigen Woning

```typescript
// Uitgaven
if (ew.uitgaven && ew.periodeVanJaar) {
  const startMonth = calculateStartMonth(ew.periodeVanJaar);
  await writeCellToExcel(..., 'D4', startMonth, 'Eigen woning');
  await writeCellToExcel(..., 'E4', ew.uitgaven, 'Eigen woning');
  await writeCellToExcel(..., 'F4', ew.periodeVanJaar, 'Eigen woning');
  await writeCellToExcel(..., 'G4', ew.periodeTotJaar, 'Eigen woning');
  await writeCellToExcel(..., 'H4', convertFrequency(ew.uitgavenFrequency), 'Eigen woning');
}
```

### 2. Onroerend Goed (Huur + Uitgaven)

```typescript
for (let i = 0; i < list.length; i++) {
  const og = list[i];
  const row = BASE_ROW + 1 + i;
  
  // Huurinkomsten (Stortingen)
  if (og.huuropbrengsten && og.huurPeriodeVanJaar) {
    const startMonth = calculateStartMonth(og.huurPeriodeVanJaar);
    await writeCellToExcel(..., row, 'D', startMonth, 'Overig onroerend goed');
    await writeCellToExcel(..., row, 'J', og.huuropbrengsten, 'Overig onroerend goed');
    await writeCellToExcel(..., row, 'K', og.huurPeriodeVanJaar, 'Overig onroerend goed');
    await writeCellToExcel(..., row, 'L', og.huurPeriodeTotJaar, 'Overig onroerend goed');
    await writeCellToExcel(..., row, 'M', convertFrequency(og.huuropbrengstenFrequency), 'Overig onroerend goed');
  }
  
  // Uitgaven (Onttrekkingen)
  if (og.uitgaven && og.uitgavenPeriodeVanJaar) {
    const startMonth = calculateStartMonth(og.uitgavenPeriodeVanJaar);
    // Kolom D wordt al gebruikt voor huur, dus we schrijven over als uitgaven er ook is
    // OF: PWN template gebruikt DEZELFDE startmaand voor beide? → CHECK DIT!
    await writeCellToExcel(..., row, 'D', startMonth, 'Overig onroerend goed');
    await writeCellToExcel(..., row, 'E', og.uitgaven, 'Overig onroerend goed');
    await writeCellToExcel(..., row, 'F', og.uitgavenPeriodeVanJaar, 'Overig onroerend goed');
    await writeCellToExcel(..., row, 'G', og.uitgavenPeriodeTotJaar, 'Overig onroerend goed');
    await writeCellToExcel(..., row, 'H', convertFrequency(og.uitgavenFrequency), 'Overig onroerend goed');
  }
}
```

**⚠️ VRAAG**: Als een object ZOWEL huur ALS uitgaven heeft, welke startmaand gebruiken we voor kolom D?
- **Optie A**: Gebruik de vroegste van beide
- **Optie B**: Gebruik huur startmaand (storting is primary)
- **Optie C**: Kolom D is hetzelfde voor beide (PWN template regel)

### 3. Spaargeld (Inkomsten + Uitgaven)

```typescript
for (let i = 0; i < list.length; i++) {
  const sg = list[i];
  const row = BASE_ROW + 1 + i;
  
  // Inkomsten (Stortingen)
  if (sg.extraInkomsten && sg.inkomstenPeriodeVanJaar) {
    const startMonth = calculateStartMonth(sg.inkomstenPeriodeVanJaar);
    await writeCellToExcel(..., row, 'D', startMonth, 'Spaargeld');
    await writeCellToExcel(..., row, 'J', sg.extraInkomsten, 'Spaargeld');
    await writeCellToExcel(..., row, 'K', sg.inkomstenPeriodeVanJaar, 'Spaargeld');
    await writeCellToExcel(..., row, 'L', sg.inkomstenPeriodeTotJaar, 'Spaargeld');
  }
  
  // Uitgaven (Onttrekkingen)
  if (sg.uitgaven && sg.uitgavenPeriodeVanJaar) {
    const startMonth = calculateStartMonth(sg.uitgavenPeriodeVanJaar);
    await writeCellToExcel(..., row, 'D', startMonth, 'Spaargeld');
    await writeCellToExcel(..., row, 'E', sg.uitgaven, 'Spaargeld');
    await writeCellToExcel(..., row, 'F', sg.uitgavenPeriodeVanJaar, 'Spaargeld');
    await writeCellToExcel(..., row, 'G', sg.uitgavenPeriodeTotJaar, 'Spaargeld');
    await writeCellToExcel(..., row, 'H', convertFrequency(sg.uitgavenFrequency), 'Spaargeld');
  }
}
```

### 4. Effectenportefeuilles

```typescript
// Stortingen
if (ep.stortingen) {
  const startMonth = calculateStartMonth(currentYear); // Altijd huidig jaar?
  await writeCellToExcel(..., row, 'D', startMonth, 'Effectenportefeuilles');
  await writeCellToExcel(..., row, 'J', ep.stortingen, 'Effectenportefeuilles');
  await writeCellToExcel(..., row, 'M', convertFrequency(ep.stortingenFrequency), 'Effectenportefeuilles');
}

// Onttrekkingen
if (ep.onttrekkingen) {
  const startMonth = calculateStartMonth(currentYear);
  await writeCellToExcel(..., row, 'D', startMonth, 'Effectenportefeuilles');
  await writeCellToExcel(..., row, 'E', ep.onttrekkingen, 'Effectenportefeuilles');
  await writeCellToExcel(..., row, 'H', convertFrequency(ep.onttrekkingenFrequency), 'Effectenportefeuilles');
}

// Uitgaven (met periode)
if (ep.uitgaven && ep.uitgavenPeriodeVanJaar) {
  const startMonth = calculateStartMonth(ep.uitgavenPeriodeVanJaar);
  await writeCellToExcel(..., row, 'D', startMonth, 'Effectenportefeuilles');
  await writeCellToExcel(..., row, 'E', ep.uitgaven, 'Effectenportefeuilles');
  await writeCellToExcel(..., row, 'F', ep.uitgavenPeriodeVanJaar, 'Effectenportefeuilles');
  await writeCellToExcel(..., row, 'G', ep.uitgavenPeriodeTotJaar, 'Effectenportefeuilles');
}
```

### 5. Private Markets

```typescript
// Stortingen (geen periode in app?)
if (pm.stortingen) {
  const startMonth = calculateStartMonth(currentYear);
  await writeCellToExcel(..., row, 'D', startMonth, 'Private Equity');
  await writeCellToExcel(..., row, 'J', pm.stortingen, 'Private Equity');
  await writeCellToExcel(..., row, 'M', convertFrequency(pm.stortingenFrequency), 'Private Equity');
}

// Onttrekkingen (geen periode in app?)
if (pm.onttrekkingen) {
  const startMonth = calculateStartMonth(currentYear);
  await writeCellToExcel(..., row, 'D', startMonth, 'Private Equity');
  await writeCellToExcel(..., row, 'E', pm.onttrekkingen, 'Private Equity');
  await writeCellToExcel(..., row, 'H', convertFrequency(pm.onttrekkingenFrequency), 'Private Equity');
}
```

### 6. Schulden

```typescript
// Aflossingen (Uitgaven)
if (schuld.uitgaven && schuld.periodeVanJaar) {
  const startMonth = calculateStartMonth(schuld.periodeVanJaar);
  await writeCellToExcel(..., row, 'D', startMonth, 'Schulden');
  await writeCellToExcel(..., row, 'E', schuld.uitgaven, 'Schulden');
  await writeCellToExcel(..., row, 'F', schuld.periodeVanJaar, 'Schulden');
  await writeCellToExcel(..., row, 'G', schuld.periodeTotJaar, 'Schulden');
  await writeCellToExcel(..., row, 'H', convertFrequency(schuld.uitgavenFrequency), 'Schulden');
}
```

---

## ❓ Open Vragen

### 1. Multiple Cashflows per Object
**Vraag**: Als een object ZOWEL stortingen (kolom J-N) ALS onttrekkingen (kolom E-I) heeft:
- Welke startmaand schrijven we naar kolom D?
- Of gebruikt PWN één startmaand voor BEIDE flows?

**Voorbeelden**:
- Onroerend Goed: Huur (storting) + Uitgaven (onttrekking)
- Spaargeld: Inkomsten (storting) + Uitgaven (onttrekking)
- Effectenportefeuille: Stortingen + Onttrekkingen + Uitgaven

**Voorstel**: Gebruik de VROEGSTE startmaand (minimum van beide jaren)?

### 2. Stortingen/Onttrekkingen Zonder Periode
Sommige categorieën hebben stortingen/onttrekkingen ZONDER periode velden:
- Private Markets: stortingen/onttrekkingen (geen periode?)
- Effectenportefeuilles: stortingen/onttrekkingen (geen periode?)

**Vraag**: Wat doen we dan?
- **Optie A**: Gebruik huidige jaar → startmaand = huidige maand
- **Optie B**: Gebruik "vanaf nu tot oneindig" logica
- **Optie C**: Skip kolom D als er geen periode is

---

## 🧪 Test Cases

```typescript
describe('calculateStartMonth', () => {
  beforeEach(() => {
    // Mock current date: November 15, 2025
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2025, 10, 15)); // Month 10 = November (0-indexed)
  });

  it('should return current month for current year', () => {
    expect(calculateStartMonth(2025)).toBe(11);
  });

  it('should return January for future years', () => {
    expect(calculateStartMonth(2026)).toBe(1);
    expect(calculateStartMonth(2028)).toBe(1);
    expect(calculateStartMonth(2030)).toBe(1);
  });

  it('should return January for past years', () => {
    expect(calculateStartMonth(2024)).toBe(1);
    expect(calculateStartMonth(2020)).toBe(1);
  });

  it('should handle edge cases', () => {
    expect(calculateStartMonth(null)).toBe(null);
    expect(calculateStartMonth(undefined)).toBe(null);
    expect(calculateStartMonth(0)).toBe(null);
  });
});
```

---

## 📝 Summary

| Aspect | Details |
|--------|---------|
| **Kolom** | D (Startmaand jr 1) |
| **Source** | NIET in app - berekend in edge function |
| **Logic** | Huidige jaar → huidige maand, Anders → januari (1) |
| **Applies To** | Alle cashflow periodes (uitgaven, inkomsten, huur, aflossingen) |
| **Format** | Integer 1-12 |
| **Edge Cases** | Multiple flows per object, flows zonder periode |

---

**Last Updated**: November 2025  
**Status**: 🟡 Needs Review - Open vragen over multiple flows

