# PWN Eigen Woning Mapping - Netto Waarde Berekening

## Overzicht

Voor de eigen woning categorie in PWN wordt de **netto waarde** berekend en naar cel **B4** geschreven in het "Eigen woning" sheet.

## Berekening

```
Netto Waarde = WOZ Waarde - Hypotheekschuld
```

## Mapping Details

### Vraag 2: Wat is de WOZ waarde?
- **Question Key**: `eigenWoning_wozWaarde`
- **Input Type**: `currency`
- **PWN Cell**: Gebruikt in berekening voor B4
- **Role**: Onderdeel van netto waarde berekening

### Vraag 3: Hoe hoog is de hypotheekschuld?
- **Question Key**: `eigenWoning_hypotheekSchuld`
- **Input Type**: `currency`
- **PWN Cell**: Gebruikt in berekening voor B4
- **Role**: Wordt afgetrokken van WOZ waarde

### Resultaat
- **PWN Sheet**: `Eigen woning`
- **PWN Cell**: **B4** (row 4, column B = HUIDIGE_WAARDE)
- **Value**: WOZ Waarde - Hypotheekschuld
- **Mapping Type**: `calculated`

## Implementatie

De berekening wordt uitgevoerd in de PWN edge functions:
- `/pwn/edge_function_pwn_1_2.ts`
- `/pwn/edge_function_pwn_1_2_fixed.ts`

In de `writeEigenWoning` functie:

```typescript
// Calculate netto waarde (WOZ waarde - hypotheekschuld)
const wozWaarde = ew.wozWaarde || 0;
const hypotheekSchuld = ew.hypotheekSchuld || 0;
const nettoWaarde = wozWaarde - hypotheekSchuld;

// Write netto waarde to B4
if (nettoWaarde !== 0) {
  await writeCellToExcel(
    accessToken, 
    sessionId, 
    filePath, 
    row, 
    COLUMNS.HUIDIGE_WAARDE, 
    nettoWaarde, 
    sheet
  );
}
```

## Dezelfde Logica voor Onroerend Goed

Deze berekening geldt ook voor **Overig onroerend goed** objecten:
- WOZ waarde - hypotheekschuld = netto waarde
- Wordt geschreven naar kolom B in het "Overig onroerend goed" sheet

## Admin Portaal Documentatie

In het PWN Mapping admin portaal:
- Bij **eigenWoning_wozWaarde**: Notes moet aangeven "Gebruikt voor netto waarde berekening (B4 = WOZ - Hypotheek)"
- Bij **eigenWoning_hypotheekSchuld**: Notes moet aangeven "Gebruikt voor netto waarde berekening (B4 = WOZ - Hypotheek)"
- Mapping Type: `calculated` (in plaats van `direct`)

## Voorbeeld

| WOZ Waarde | Hypotheekschuld | Netto Waarde (B4) |
|------------|-----------------|-------------------|
| €500.000   | €200.000        | €300.000          |
| €750.000   | €0              | €750.000          |
| €400.000   | €350.000        | €50.000           |

---

**Last Updated**: November 2025  
**Version**: PWN 1.2

