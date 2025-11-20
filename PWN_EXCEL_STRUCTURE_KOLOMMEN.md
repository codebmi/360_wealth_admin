# PWN 1.2 Excel Template - Kolom Structuur

## 📊 Excel Kolommen Overzicht

Gebaseerd op PWN 1.2 template en edge function analyse.

---

## 🏢 Sheet 1: "Eigen woning"

### Row 3: Headers
| Kolom | Letter | Header | Betekenis |
|-------|--------|--------|-----------|
| 1 | A | Object | Object nummer |
| 2 | B | HUIDIGE_WAARDE | Netto waarde (WOZ - Hypotheek) |
| 3 | C | RENDEMENT | Waardestijging % (as decimal) |
| 4 | D | STARTMAAND | Startmaand jr 1 (1-12) |
| 5 | E | ONTTREKKING_BEDRAG | Uitgaven bedrag |
| 6 | F | ONTTREKKING_START | Uitgaven startjaar |
| 7 | G | ONTTREKKING_EIND | Uitgaven eindjaar |
| 8 | H | ONTTREKKING_FREQ | Uitgaven frequentie (12=maand, 1=jaar) |
| 9 | I | ONTTREKKING_EINDMAAND | **Eindmaand (altijd 12 = december)** |
| 10 | J | STORTING_BEDRAG | Stortingen bedrag |
| 11 | K | STORTING_START | Stortingen startjaar |
| 12 | L | STORTING_EIND | Stortingen eindjaar |
| 13 | M | STORTING_FREQ | Stortingen frequentie |
| 14 | N | STORTING_EINDMAAND | **Eindmaand (altijd 12 = december)** |

### Row 4: Data
- **Object 1** data voor Eigen woning

**Mapping**:
```typescript
const row = 4; // BASE_ROW + 1
await writeCellToExcel(..., row, 'B', nettoWaarde); // WOZ - Hypotheek
await writeCellToExcel(..., row, 'C', waardestijging / 100);
await writeCellToExcel(..., row, 'D', calculateStartMonth(periodeVanJaar));
await writeCellToExcel(..., row, 'E', uitgaven);
await writeCellToExcel(..., row, 'F', periodeVanJaar);
await writeCellToExcel(..., row, 'G', periodeTotJaar);
await writeCellToExcel(..., row, 'H', convertFrequency(frequency));
await writeCellToExcel(..., row, 'I', 12); // Eindmaand altijd december
```

---

## 🏢 Sheet 2: "Overig onroerend goed"

### Row 3: Headers
| Kolom | Letter | Header | Betekenis |
|-------|--------|--------|-----------|
| 1 | A | Object | Object nummer (1, 2, 3...) |
| 2 | B | HUIDIGE_WAARDE | Netto waarde (WOZ - Hypotheek) |
| 3 | C | RENDEMENT | Waardestijging % |
| 4 | D | STARTMAAND | Startmaand jr 1 |
| 5 | E | ONTTREKKING_BEDRAG | Uitgaven bedrag |
| 6 | F | ONTTREKKING_START | Uitgaven startjaar |
| 7 | G | ONTTREKKING_EIND | Uitgaven eindjaar |
| 8 | H | ONTTREKKING_FREQ | Uitgaven frequentie |
| 9 | I | ONTTREKKING_EINDMAAND | **Eindmaand (altijd 12)** |
| 10 | J | STORTING_BEDRAG | Huur opbrengsten |
| 11 | K | STORTING_START | Huur startjaar |
| 12 | L | STORTING_EIND | Huur eindjaar |
| 13 | M | STORTING_FREQ | Huur frequentie |
| 14 | N | STORTING_EINDMAAND | **Eindmaand (altijd 12)** |

### Rows 4+: Data
- **Object 1**: Row 4
- **Object 2**: Row 5
- **Object 3**: Row 6
- ...

**Mapping**:
```typescript
for (let i = 0; i < onroerendGoedList.length; i++) {
  const row = 4 + i; // BASE_ROW + 1 + i
  const og = onroerendGoedList[i];
  
  // Netto waarde
  const nettoWaarde = (og.wozWaarde || 0) - (og.hypotheekSchuld || 0);
  await writeCellToExcel(..., row, 'B', nettoWaarde);
  
  // Huur (stortingen)
  if (og.huuropbrengsten) {
    await writeCellToExcel(..., row, 'D', calculateStartMonth(og.huurPeriodeVanJaar));
    await writeCellToExcel(..., row, 'J', og.huuropbrengsten);
    await writeCellToExcel(..., row, 'K', og.huurPeriodeVanJaar);
    await writeCellToExcel(..., row, 'L', og.huurPeriodeTotJaar);
    await writeCellToExcel(..., row, 'M', convertFrequency(og.huurFrequency));
    await writeCellToExcel(..., row, 'N', 12); // Eindmaand altijd december
  }
  
  // Uitgaven (onttrekkingen)
  if (og.uitgaven) {
    await writeCellToExcel(..., row, 'D', calculateStartMonth(og.uitgavenPeriodeVanJaar));
    await writeCellToExcel(..., row, 'E', og.uitgaven);
    await writeCellToExcel(..., row, 'F', og.uitgavenPeriodeVanJaar);
    await writeCellToExcel(..., row, 'G', og.uitgavenPeriodeTotJaar);
    await writeCellToExcel(..., row, 'H', convertFrequency(og.uitgavenFrequency));
    await writeCellToExcel(..., row, 'I', 12); // Eindmaand altijd december
  }
}
```

---

## 💰 Sheet 3: "Spaargeld"

### Row 3: Headers
| Kolom | Letter | Header | Betekenis |
|-------|--------|--------|-----------|
| 1 | A | Object | Object nummer |
| 2 | B | HUIDIGE_WAARDE | Huidig saldo |
| 3 | C | RENDEMENT | Rente % |
| 4 | D | STARTMAAND | Startmaand jr 1 |
| 5 | E | ONTTREKKING_BEDRAG | Uitgaven bedrag |
| 6 | F | ONTTREKKING_START | Uitgaven startjaar |
| 7 | G | ONTTREKKING_EIND | Uitgaven eindjaar |
| 8 | H | ONTTREKKING_FREQ | Uitgaven frequentie |
| 9 | I | ONTTREKKING_EINDMAAND | **Eindmaand (altijd 12)** |
| 10 | J | STORTING_BEDRAG | Extra inkomsten |
| 11 | K | STORTING_START | Inkomsten startjaar |
| 12 | L | STORTING_EIND | Inkomsten eindjaar |
| 13 | M | STORTING_FREQ | Inkomsten frequentie |
| 14 | N | STORTING_EINDMAAND | **Eindmaand (altijd 12)** |

### Rows 4+: Data
- **Object 1**: Row 4
- **Object 2**: Row 5
- ...

**Mapping**:
```typescript
for (let i = 0; i < spaargeldList.length; i++) {
  const row = 4 + i;
  const sg = spaargeldList[i];
  
  await writeCellToExcel(..., row, 'B', sg.huidigSaldo);
  await writeCellToExcel(..., row, 'C', sg.rente / 100);
  
  // Inkomsten (stortingen)
  if (sg.extraInkomsten) {
    await writeCellToExcel(..., row, 'D', calculateStartMonth(sg.inkomstenPeriodeVanJaar));
    await writeCellToExcel(..., row, 'J', sg.extraInkomsten);
    await writeCellToExcel(..., row, 'K', sg.inkomstenPeriodeVanJaar);
    await writeCellToExcel(..., row, 'L', sg.inkomstenPeriodeTotJaar);
    await writeCellToExcel(..., row, 'M', convertFrequency(sg.inkomstenFrequency));
    await writeCellToExcel(..., row, 'N', 12); // Eindmaand altijd december
  }
  
  // Uitgaven (onttrekkingen)
  if (sg.uitgaven) {
    await writeCellToExcel(..., row, 'D', calculateStartMonth(sg.uitgavenPeriodeVanJaar));
    await writeCellToExcel(..., row, 'E', sg.uitgaven);
    await writeCellToExcel(..., row, 'F', sg.uitgavenPeriodeVanJaar);
    await writeCellToExcel(..., row, 'G', sg.uitgavenPeriodeTotJaar);
    await writeCellToExcel(..., row, 'H', convertFrequency(sg.uitgavenFrequency));
    await writeCellToExcel(..., row, 'I', 12); // Eindmaand altijd december
  }
}
```

---

## 📈 Sheet 4: "Effectenportefeuilles"

### Row 3: Headers
| Kolom | Letter | Header | Betekenis |
|-------|--------|--------|-----------|
| 1 | A | Object | Object nummer |
| 2 | B | HUIDIGE_WAARDE | **Totale waarde (aandelen + obligaties + liquiditeiten)** |
| 3 | C | RENDEMENT | Verwacht rendement % (totaal) |
| 4 | D | STARTMAAND | Startmaand jr 1 |
| 5 | E | ONTTREKKING_BEDRAG | Onttrekkingen bedrag |
| 6 | F | ONTTREKKING_START | Onttrekkingen startjaar |
| 7 | G | ONTTREKKING_EIND | Onttrekkingen eindjaar |
| 8 | H | ONTTREKKING_FREQ | Onttrekkingen frequentie |
| 9 | I | ONTTREKKING_EINDMAAND | **Eindmaand (altijd 12)** |
| 10 | J | STORTING_BEDRAG | Stortingen bedrag |
| 11 | K | STORTING_START | Stortingen startjaar |
| 12 | L | STORTING_EIND | Stortingen eindjaar |
| 13 | M | STORTING_FREQ | Stortingen frequentie |
| 14 | N | STORTING_EINDMAAND | **Eindmaand (altijd 12)** |

### Rows 4+: Data
- **Object 1**: Row 4
- **Object 2**: Row 5
- ...

**Mapping**:
```typescript
for (let i = 0; i < effectenList.length; i++) {
  const row = 4 + i;
  const ep = effectenList[i];
  
  // ✅ BELANGRIJK: Totale waarde = aandelen + obligaties + liquiditeiten (alles opgeteld!)
  const totaleWaarde = (ep.waardeAandelen || 0) + 
                       (ep.waardeObligaties || 0) + 
                       (ep.waardeLiquiditeiten || 0);
  
  await writeCellToExcel(..., row, 'B', totaleWaarde);
  await writeCellToExcel(..., row, 'C', ep.verwachtRendement / 100);
  
  // Stortingen
  if (ep.stortingen) {
    const startMonth = calculateStartMonth(ep.stortingenPeriodeVanJaar || currentYear);
    await writeCellToExcel(..., row, 'D', startMonth);
    await writeCellToExcel(..., row, 'J', ep.stortingen);
    if (ep.stortingenPeriodeVanJaar) {
      await writeCellToExcel(..., row, 'K', ep.stortingenPeriodeVanJaar);
      await writeCellToExcel(..., row, 'L', ep.stortingenPeriodeTotJaar);
    }
    await writeCellToExcel(..., row, 'M', convertFrequency(ep.stortingenFrequency));
    await writeCellToExcel(..., row, 'N', 12); // Eindmaand altijd december
  }
  
  // Onttrekkingen/Uitgaven
  if (ep.onttrekkingen || ep.uitgaven) {
    const bedrag = ep.onttrekkingen || ep.uitgaven;
    const startYear = ep.uitgavenPeriodeVanJaar || currentYear;
    const startMonth = calculateStartMonth(startYear);
    
    await writeCellToExcel(..., row, 'D', startMonth);
    await writeCellToExcel(..., row, 'E', bedrag);
    
    if (ep.uitgavenPeriodeVanJaar) {
      await writeCellToExcel(..., row, 'F', ep.uitgavenPeriodeVanJaar);
      await writeCellToExcel(..., row, 'G', ep.uitgavenPeriodeTotJaar);
    }
    
    const freq = ep.onttrekkingenFrequency || ep.uitgavenFrequency;
    await writeCellToExcel(..., row, 'H', convertFrequency(freq));
    await writeCellToExcel(..., row, 'I', 12); // Eindmaand altijd december
  }
}
```

---

## 🏦 Sheet 5: "Private Equity"

### Row 3: Headers
| Kolom | Letter | Header | Betekenis |
|-------|--------|--------|-----------|
| 1 | A | Object | Object nummer |
| 2 | B | HUIDIGE_WAARDE | Huidige waarde |
| 3 | C | RENDEMENT | Verwacht rendement % |
| 4 | D | STARTMAAND | Startmaand jr 1 |
| 5 | E | ONTTREKKING_BEDRAG | Onttrekkingen bedrag |
| 6 | F | ONTTREKKING_START | Onttrekkingen startjaar |
| 7 | G | ONTTREKKING_EIND | Onttrekkingen eindjaar |
| 8 | H | ONTTREKKING_FREQ | Onttrekkingen frequentie |
| 9 | I | ONTTREKKING_EINDMAAND | **Eindmaand (altijd 12)** |
| 10 | J | STORTING_BEDRAG | Stortingen bedrag |
| 11 | K | STORTING_START | Stortingen startjaar |
| 12 | L | STORTING_EIND | Stortingen eindjaar |
| 13 | M | STORTING_FREQ | Stortingen frequentie |
| 14 | N | STORTING_EINDMAAND | **Eindmaand (altijd 12)** |

---

## 📦 Sheet 6: "Overige bezittingen"

### Row 3: Headers
| Kolom | Letter | Header | Betekenis |
|-------|--------|--------|-----------|
| 1 | A | Object | Object nummer |
| 2 | B | HUIDIGE_WAARDE | Huidige waarde |
| 3 | C | RENDEMENT | Waardestijging % |
| 4 | D | STARTMAAND | Startmaand jr 1 |
| 5 | E | ONTTREKKING_BEDRAG | Uitgaven bedrag |
| 6 | F | ONTTREKKING_START | Uitgaven startjaar |
| 7 | G | ONTTREKKING_EIND | Uitgaven eindjaar |
| 8 | H | ONTTREKKING_FREQ | Uitgaven frequentie |
| 9 | I | ONTTREKKING_EINDMAAND | **Eindmaand (altijd 12)** |
| 10 | J | STORTING_BEDRAG | Stortingen bedrag |
| 11 | K | STORTING_START | Stortingen startjaar |
| 12 | L | STORTING_EIND | Stortingen eindjaar |
| 13 | M | STORTING_FREQ | Stortingen frequentie |
| 14 | N | STORTING_EINDMAAND | **Eindmaand (altijd 12)** |

---

## 🏢 Sheet 7: "Ondernemingen"

### Row 3: Headers
| Kolom | Letter | Header | Betekenis |
|-------|--------|--------|-----------|
| 1 | A | Object | Object nummer |
| 2 | B | HUIDIGE_WAARDE | Waarde onderneming |
| 3 | C | RENDEMENT | Groei % |
| 4 | D | STARTMAAND | Startmaand jr 1 |
| 5 | E | ONTTREKKING_BEDRAG | Dividend/onttrekkingen |
| 6 | F | ONTTREKKING_START | Onttrekkingen startjaar |
| 7 | G | ONTTREKKING_EIND | Onttrekkingen eindjaar |
| 8 | H | ONTTREKKING_FREQ | Onttrekkingen frequentie |
| 9 | I | ONTTREKKING_EINDMAAND | **Eindmaand (altijd 12)** |
| 10 | J | STORTING_BEDRAG | Investeringen |
| 11 | K | STORTING_START | Investeringen startjaar |
| 12 | L | STORTING_EIND | Investeringen eindjaar |
| 13 | M | STORTING_FREQ | Investeringen frequentie |
| 14 | N | STORTING_EINDMAAND | **Eindmaand (altijd 12)** |

---

## 🏦 Sheet 8: "Schulden"

### Row 3: Headers
| Kolom | Letter | Header | Betekenis |
|-------|--------|--------|-----------|
| 1 | A | Object | Object nummer |
| 2 | B | HUIDIGE_WAARDE | Schuld bedrag (positief getal) |
| 3 | C | RENDEMENT | Rente % |
| 4 | D | STARTMAAND | Startmaand jr 1 |
| 5 | E | ONTTREKKING_BEDRAG | Aflossing bedrag |
| 6 | F | ONTTREKKING_START | Aflossing startjaar |
| 7 | G | ONTTREKKING_EIND | Aflossing eindjaar |
| 8 | H | ONTTREKKING_FREQ | Aflossing frequentie |
| 9 | I | ONTTREKKING_EINDMAAND | **Eindmaand (altijd 12)** |
| 10 | J | STORTING_BEDRAG | Extra lening bedrag |
| 11 | K | STORTING_START | Extra lening startjaar |
| 12 | L | STORTING_EIND | Extra lening eindjaar |
| 13 | M | STORTING_FREQ | Extra lening frequentie |
| 14 | N | STORTING_EINDMAAND | **Eindmaand (altijd 12)** |

---

## 🎯 Universal Kolom Mapping

### Voor ALLE Asset Sheets

```typescript
const COLUMNS = {
  // A-kolom
  OBJECT: 'A',                 // Object nummer (1, 2, 3...)
  
  // B-C kolommen: Basis waarde
  HUIDIGE_WAARDE: 'B',         // Huidige waarde / saldo
  RENDEMENT: 'C',              // Percentage (as decimal: 5% = 0.05)
  
  // D-kolom: Startmaand
  STARTMAAND: 'D',             // 1-12 (berekend obv jaar)
  
  // E-I kolommen: Onttrekkingen (uitgaven, aflossingen)
  ONTTREKKING_BEDRAG: 'E',     // Bedrag
  ONTTREKKING_START: 'F',      // Startjaar
  ONTTREKKING_EIND: 'G',       // Eindjaar
  ONTTREKKING_FREQ: 'H',       // Frequentie (12=maand, 1=jaar)
  ONTTREKKING_EINDMAAND: 'I',  // ✅ Eindmaand (altijd 12 = december)
  
  // J-N kolommen: Stortingen (inkomsten, huur)
  STORTING_BEDRAG: 'J',        // Bedrag
  STORTING_START: 'K',         // Startjaar
  STORTING_EIND: 'L',          // Eindjaar
  STORTING_FREQ: 'M',          // Frequentie
  STORTING_EINDMAAND: 'N',     // ✅ Eindmaand (altijd 12 = december)
};

const BASE_ROW = 3;  // Headers op row 3
// Data start at row 4 (BASE_ROW + 1)
```

---

## ✅ Geverifieerd met PWN Sheet

1. ✅ **Kolom I & N**: Eindmaand (altijd 12 = december)
2. ✅ **Headers op row 3**: Correct
3. ✅ **Data start op row 4**: Correct (BASE_ROW + 1)
4. ✅ **Effectenportefeuilles**: Totale waarde = aandelen + obligaties + liquiditeiten (alles opgeteld)

## ❓ Nog Te Verifiëren

1. **Startmaand (Kolom D)**:
   - Als er ZOWEL stortingen ALS onttrekkingen zijn met verschillende periodes?
   - Welke startmaand gebruiken we? (Vroegste? Of is kolom D voor BEIDE hetzelfde?)
2. **Sheet "Output"**: Wat staat hier in? Summary?
3. **Rijen limiet**: Hoeveel objecten max per sheet?

---

## 📋 Volgende Stappen

1. ✅ Open PWN_1.2_11_11-2025.xlsx - DONE
2. ✅ Verify exact kolom headers - DONE
3. ✅ Check kolom I & N gebruik - DONE (eindmaand 12)
4. ✅ Verify row numbers (is BASE_ROW = 3?) - DONE
5. ⏳ Document "Output" sheet structure
6. ⏳ Update edge function met correcte kolommen (met eindmaand!)

---

**Status**: 🟢 Verified - Bevestigd door gebruiker  
**Next**: Implement in edge function

