# 📊 PWN Mapping Plan - Korte Samenvatting

## ✅ Wat Heb Ik Gemaakt?

### 1. **Complete Mapping Documentatie**
**Bestand**: `PWN_COMPLETE_MAPPING_PROPOSAL.md`

**Inhoud**:
- Alle 60+ vragen gemapt naar Excel cellen
- Per categorie georganiseerd
- Mapping types gedefineerd (direct/calculated/reference)
- Notities bij elke mapping
- Implementatie plan
- Statistieken

### 2. **SQL Script (Klaar om te runnen)**
**Bestand**: `scripts/pwn-complete-mapping.sql`

**Inhoud**:
- Insert statements voor ALLE mappings
- Helper functions voor question_id lookup
- Veiligheid checks (rollback by default)
- Summary output
- ~45 directe mappings
- ~4 berekende mappings

### 3. **Admin Portaal Support**
**Locatie**: `/dashboard/pwn/mapping`

**Huidige Features**:
- ✅ Toon alle mappings per categorie
- ✅ Edit mapping per vraag
- ✅ Delete mapping
- ✅ Filter per categorie
- ✅ Search functionaliteit

**Wat het al doet**:
- Mapping CRUD operations
- Excel cell + sheet selectie
- Mapping type selectie
- Notes veld

---

## 🎯 Belangrijkste Bevindingen

### A. Netto Waarde Berekening ✅ (AL GEÏMPLEMENTEERD)
```typescript
// Eigen Woning & Onroerend Goed
Netto Waarde = WOZ Waarde - Hypotheekschuld

// Mapping:
eigenWoning_wozWaarde      → B4 (calculated)
eigenWoning_hypotheekSchuld → B4 (calculated)

// Edge function doet de berekening
const nettoWaarde = wozWaarde - hypotheekSchuld;
await writeCellToExcel(..., 'B4', nettoWaarde);
```

### B. Frequency Conversie
```typescript
// App → Excel
"monthly" → 12
"yearly"  → 1
```

### C. Percentage Conversie
```typescript
// App → Excel
5 (betekent 5%) → 0.05 (delen door 100)
```

### D. Dynamic Rows
```typescript
// Object N → Row (3 + N)
Object 1 → Row 4
Object 2 → Row 5
...
Object 30 → Row 33
```

---

## 📋 Mapping Overzicht Per Categorie

### 1. Eigen Woning (1 object max)
| Veld | Cell | Type |
|------|------|------|
| WOZ - Hypotheek (netto) | B4 | calculated |
| Uitgaven | E4 | direct |
| Uitgaven periode (van-tot) | F4, G4 | direct |

### 2. Onroerend Goed (max 30)
| Veld | Cell | Type |
|------|------|------|
| WOZ - Hypotheek (netto) | B{row} | calculated |
| Huurinkomsten | J{row} | direct |
| Huur periode | K{row}, L{row} | direct |
| Uitgaven | E{row} | direct |
| Uitgaven periode | F{row}, G{row} | direct |

### 3. Spaargeld (max 30)
| Veld | Cell | Type |
|------|------|------|
| Bedrag | B{row} | direct |
| Rendement % | C{row} | direct |
| Inkomsten | J{row} | direct |
| Inkomsten periode | K{row}, L{row} | direct |
| Uitgaven | E{row} | direct |
| Uitgaven periode | F{row}, G{row} | direct |

### 4. Effectenportefeuilles (max 30)
| Veld | Cell | Type |
|------|------|------|
| Aandelen | B{row} | direct |
| Rendement % | C{row} | direct |
| Stortingen | J{row} | direct |
| Onttrekkingen | E{row} | direct |
| Uitgaven | E{row} | direct |
| Uitgaven periode | F{row}, G{row} | direct |

**⚠️ AANDACHTSPUNT**: Aandelen/Obligaties/Liquiditeiten split nog te bepalen!

### 5. Private Markets (max 30)
| Veld | Cell | Type |
|------|------|------|
| Waarde | B{row} | direct |
| Rendement % | C{row} | direct |
| Stortingen | J{row} | direct |
| Onttrekkingen | E{row} | direct |

### 6. Overige Bezittingen (max 30)
| Veld | Cell | Type |
|------|------|------|
| Waarde | B{row} | direct |

### 7. Ondernemingen (max 30)
| Veld | Cell | Type |
|------|------|------|
| Eigen Vermogen | B{row} | direct |
| Groei % | C{row} | direct |

### 8. Schulden (max 30)
| Veld | Cell | Type |
|------|------|------|
| Schuld Waarde | B{row} | direct |
| Rente % | C{row} | direct |
| Aflossingen | E{row} | direct |
| Aflossing periode | F{row}, G{row} | direct |

---

## ⚠️ Vragen Voor Goedkeuring

### 1. Effectenportefeuilles Split
**Vraag**: Hoe verdelen we Aandelen/Obligaties/Liquiditeiten over Excel kolommen?

**Opties**:
- A) Som van alle 3 in kolom B
- B) Aandelen in B, Obligaties in ?, Liquiditeiten in ?
- C) Andere oplossing?

**Huidige Mapping**: Alleen Aandelen naar B{row}

### 2. Frequency Velden
**Vraag**: Moeten we frequentie velden ook mappen?

**Huidige Situatie**: 
- `uitgavenFrequency`, `stortingenFrequency`, etc.
- Niet expliciet gemapt in SQL script

**Voorstel**: Map naar kolom H (onttrekkingen) en M (stortingen)

### 3. Omschrijving/Naam Velden
**Huidige Situatie**: Niet gemapt (pwn_required = false)

**Voorstel**: Blijft zo - zijn descriptief, niet voor berekeningen

---

## 🚀 Implementatie Stappen

### Stap 1: Controleer SQL Script
```bash
# Review het script
cat scripts/pwn-complete-mapping.sql

# Check of alle question_keys kloppen
# Controleer mapping cells
# Verify notes
```

### Stap 2: Test in Development
```sql
-- Run op development database
psql -h dev-db -U user -d database -f pwn-complete-mapping.sql
```

### Stap 3: Verify in Admin Portaal
```bash
# Open admin portaal
http://localhost:3000/dashboard/pwn/mapping

# Check:
- Alle categorieën hebben mappings
- Calculated vs direct types kloppen
- Notes zijn correct
- Excel cells zijn juist
```

### Stap 4: Update Edge Function
```typescript
// Voeg frequency conversie toe
// Voeg percentage conversie toe
// Test met echte data
```

### Stap 5: Testing
```bash
# Create test analysis
# Run PWN calculation
# Check Excel output
# Verify all values
```

### Stap 6: Deploy
```bash
# Deploy edge function
# Deploy admin updates
# Monitor PWN logs
```

---

## 📊 Statistieken

### Mappings
- **Totaal**: ~60 vragen
- **Direct**: ~45 (75%)
- **Calculated**: ~4 (7%)
- **Geen mapping**: ~11 (18% - descriptief)

### Per Categorie
| Categorie | Mappings |
|-----------|----------|
| Eigen Woning | 5 |
| Onroerend Goed | 8 |
| Spaargeld | 8 |
| Effectenportefeuilles | 7 |
| Private Markets | 5 |
| Overige Bezittingen | 1 |
| Ondernemingen | 2 |
| Schulden | 5 |

---

## ✅ Checklist Voor Goedkeuring

- [ ] Review alle Excel cell mappings
- [ ] Check calculated vs direct types
- [ ] Verify netto waarde berekening
- [ ] Besluit over Effectenportefeuilles split
- [ ] Besluit over frequency mappings
- [ ] Approve SQL script
- [ ] Test edge function updates
- [ ] Check admin portaal display

---

## 📞 Volgende Stap

**JE MOET NU**:
1. ✅ Review het volledige voorstel document
2. ✅ Check de SQL script
3. ✅ Geef feedback/goedkeuring
4. ⏸️ Dan implementeren we het

**BELANGRIJK**: Niets is nog uitgevoerd! Het is allemaal voorstel.

---

**Contact**: AI Assistant  
**Datum**: November 2025  
**Status**: 🟡 WACHT OP GOEDKEURING

