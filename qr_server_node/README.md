# QR Code Generator - MCP Server

MCP server for generating QR codes with 8 customizable design styles.

## Features

- 8 design presets (Classic, High Contrast, Minimal, Inverted, Grayscale, Professional, Light, Compact)
- Custom color support (background & foreground)
- Configurable error correction levels (L, M, Q, H)
- Widget displays all designs in a carousel
- Copy to clipboard and PNG download

## Run the server

```bash
cd qr_server_node
pnpm start
```

The server runs on HTTP with SSE (Server-Sent Events) on port 8000 by default.

## MCP Server Gebruik

### Tool 1: `generate_qr_code`

Genereer een QR code met custom opties.

**Parameters:**
- `text` (string, verplicht) - Tekst of URL om te encoderen
- `design` (string, optioneel) - Design preset: `classic`, `high-contrast`, `minimal`, `inverted`, `grayscale`, `professional`, `light`, `compact`
- `errorCorrection` (string, optioneel) - Error level: `L`, `M`, `Q`, `H`
- `bgColor` (string, optioneel) - Achtergrondkleur in hex (bijv. `#FFFFFF`)
- `fgColor` (string, optioneel) - Voorgrondkleur in hex (bijv. `#000000`)
- `includeMargin` (boolean, optioneel) - Margin rondom QR code

**Voorbeeld:**

```json
{
  "text": "https://openai.com",
  "design": "professional",
  "errorCorrection": "H"
}
```

### Tool 2: `list_qr_designs`

Lijst alle beschikbare design presets.

**Voorbeeld response:**

```json
{
  "designs": [
    {
      "id": "classic",
      "name": "Classic",
      "description": "Standard black and white",
      "level": "M",
      "bgColor": "#FFFFFF",
      "fgColor": "#000000",
      "includeMargin": true
    },
    // ... 7 meer designs
  ],
  "count": 8
}
```

## Configuratie voor Claude Desktop

Voeg toe aan je `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "qr-generator": {
      "command": "npx",
      "args": ["tsx", "/pad/naar/qr_server_node/index.ts"]
    }
  }
}
```

Vervang `/pad/naar/` met het absolute pad naar deze directory.

## Design Presets

| Design | Beschrijving | Error Level | Kleuren | Margin |
|--------|--------------|-------------|---------|--------|
| Classic | Standaard zwart-wit | M (15%) | #000 op #FFF | Ja |
| High Contrast | Maximale error correctie | H (30%) | #000 op #FFF | Ja |
| Minimal | Clean zonder margin | M (15%) | #000 op #FFF | Nee |
| Inverted | Wit op zwart | M (15%) | #FFF op #000 | Ja |
| Grayscale | Zachte grijstinten | M (15%) | #333 op #F5F5F5 | Ja |
| Professional | Business-ready | H (30%) | #1A1A1A op #FFF | Ja |
| Light | Subtiel grijs | M (15%) | #4A4A4A op #FAFAFA | Ja |
| Compact | Hoge dichtheid | H (30%) | #000 op #FFF | Nee |

## Error Correction Levels

- **L (Low)**: 7% - Geschikt voor clean omgevingen
- **M (Medium)**: 15% - Standaard voor de meeste gebruik
- **Q (Quartile)**: 25% - Voor QR codes met logo's
- **H (High)**: 30% - Maximale robuustheid

## Widget API

De QR generator widget accepteert de volgende props via `window.WIDGET_PROPS`:

```javascript
window.WIDGET_PROPS = {
  text: "https://openai.com",        // Tekst om te encoderen
  selectedDesign: "classic"          // Initieel geselecteerd design
};
```

## Development

### Server starten voor development

```bash
cd qr_server_node
pnpm run dev
```

### Widget rebuilden

```bash
# Vanuit project root
pnpm run build
```

Dit build alleen de widgets in `build-all.mts` targets lijst.

## Troubleshooting

### Widget toont niet

1. Check of asset server draait op port 4444
2. Verifieer dat build succesvol was: `ls assets/qr-generator-*.js`
3. Open browser console voor errors

### MCP Server start niet

1. Check of dependencies geïnstalleerd zijn: `pnpm install`
2. Verifieer Node.js versie: `node --version` (vereist v18+)
3. Test met `node test-qr-mcp.mjs`

### QR Code download werkt niet

- Dit is een browser beperking - de download functie werkt alleen in moderne browsers
- Probeer Chrome/Firefox/Safari (nieuwste versies)

## License

ISC
