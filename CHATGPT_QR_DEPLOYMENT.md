s# QR Code Generator - ChatGPT Deployment Guide

Deze guide legt uit hoe je de QR Code Generator widget in ChatGPT kunt gebruiken.

## Prerequisites

1. Widget assets moeten gehost worden (bijv. op Vercel, Netlify, of GitHub Pages)
2. MCP server moet draaien en toegankelijk zijn voor ChatGPT
3. OpenAI Apps SDK account

## Stap 1: Assets Hosten

### Optie A: Vercel (Aanbevolen)

```bash
# 1. Installeer Vercel CLI
npm i -g vercel

# 2. Deploy assets folder
cd assets
vercel --prod

# Noteer de URL (bijv. https://jouw-project.vercel.app)
```

### Optie B: GitHub Pages

```bash
# 1. Commit assets naar GitHub
git add assets/
git commit -m "Add QR generator assets"
git push

# 2. Enable GitHub Pages in repo settings
# Settings > Pages > Source: main branch > /assets folder

# URL wordt: https://username.github.io/repo-name/
```

### Optie C: Lokaal testen met ngrok

```bash
# 1. Start asset server
npx http-server assets -p 4444 --cors

# 2. In nieuwe terminal: expose met ngrok
npx ngrok http 4444

# Noteer de HTTPS URL (bijv. https://abc123.ngrok.io)
```

## Stap 2: MCP Server Configuratie

### Voor OpenAI Apps SDK

1. **Upload MCP server naar hosting** (bijv. Railway, Render, Fly.io)

Voorbeeld voor Railway:

```yaml
# railway.toml
[build]
  builder = "NIXPACKS"

[deploy]
  startCommand = "npx tsx qr_server_node/index.ts"
```

2. **Of gebruik lokale MCP server** (alleen voor development)

In je Claude Desktop config:

```json
{
  "mcpServers": {
    "qr-generator": {
      "command": "npx",
      "args": ["tsx", "/absolute/path/to/qr_server_node/index.ts"]
    }
  }
}
```

## Stap 3: Widget Registreren in ChatGPT

### Manifest bestand

Maak `qr-generator-manifest.json`:

```json
{
  "schema_version": "v1",
  "name_for_human": "QR Code Generator",
  "name_for_model": "qr_generator",
  "description_for_human": "Generate QR codes with 8 different design styles",
  "description_for_model": "Generate customizable QR codes with different designs (Classic, High Contrast, Minimal, Inverted, Grayscale, Professional, Light, Compact). Supports custom colors and error correction levels.",
  "auth": {
    "type": "none"
  },
  "api": {
    "type": "openapi",
    "url": "https://jouw-mcp-server.com/openapi.json"
  },
  "logo_url": "https://jouw-assets.com/qr-icon.png",
  "contact_email": "jouw@email.com",
  "legal_info_url": "https://jouw-site.com/legal"
}
```

## Stap 4: ChatGPT Gebruiken

### Voorbeeld Prompts

**Basis QR Code:**
```
Genereer een QR code voor https://openai.com
```

**Met specifiek design:**
```
Maak een QR code voor mijn LinkedIn profil https://linkedin.com/in/username
met het Professional design
```

**Custom colors:**
```
Genereer een QR code voor https://github.com/myrepo met:
- Design: Grayscale
- Error correctie: High (H)
- Voorgrond: #1A1A1A
- Achtergrond: #F5F5F5
```

**Lijst designs:**
```
Welke QR code designs zijn er beschikbaar?
```

### Verwachte Response

ChatGPT zal de MCP server aanroepen en een response tonen zoals:

```
QR Code Generated Successfully!

**Configuration:**
- Text/URL: https://openai.com
- Design: Classic (Standard black and white)
- Error Correction: M (15%)
- Colors: #000000 on #FFFFFF
- Margin: Yes

The widget will display all 8 design variations in a carousel for easy comparison.
```

Plus een widget embed met de carousel.

## Widget HTML Embed

Als je de widget handmatig wilt embedden:

```html
<!DOCTYPE html>
<html>
<head>
  <link rel="stylesheet" href="https://jouw-cdn.com/qr-generator-2d2b.css">
</head>
<body>
  <div id="qr-generator-root"></div>

  <script>
    window.WIDGET_PROPS = {
      text: "https://openai.com",
      selectedDesign: "classic"
    };
  </script>

  <script type="module" src="https://jouw-cdn.com/qr-generator-2d2b.js"></script>
</body>
</html>
```

## Lokaal Testen (Snelle Setup)

Voor snelle lokale test zonder deployment:

1. **Start asset server:**
```bash
npx http-server assets -p 4444 --cors
```

2. **Start MCP server in andere terminal:**
```bash
cd qr_server_node
npx tsx index.ts
```

3. **Test met curl:**
```bash
# List tools
echo '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' | npx tsx qr_server_node/index.ts

# Generate QR
echo '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"generate_qr_code","arguments":{"text":"https://openai.com","design":"classic"}}}' | npx tsx qr_server_node/index.ts
```

4. **Open test pagina:**
```bash
open test-qr-generator.html
```

## Deployment Checklist

- [ ] Assets gebuild (`pnpm run build`)
- [ ] Assets gehost op CDN/hosting platform
- [ ] CSS en JS URLs genoteerd
- [ ] MCP server gehost (of lokaal configured)
- [ ] MCP server URL/command genoteerd
- [ ] Widget manifest gemaakt
- [ ] Test met `test-qr-mcp.mjs`
- [ ] Test widget in browser
- [ ] Widget geregistreerd in ChatGPT/OpenAI Apps
- [ ] End-to-end test in ChatGPT

## Troubleshooting

### Widget laadt niet in ChatGPT

1. Check CORS headers op je hosting
2. Verifieer dat CSS/JS URLs toegankelijk zijn (test in browser)
3. Check browser console voor errors

### MCP Server errors

1. Test lokaal eerst met `node test-qr-mcp.mjs`
2. Check server logs
3. Verifieer JSON-RPC format

### QR Codes scannen niet

1. Check error correction level (verhoog naar H als QR beschadigd is)
2. Verifieer contrast tussen fg/bg kleuren
3. Test met verschillende QR scanners

## Productie Tips

1. **Cache assets**: Gebruik CDN caching voor snelle laadtijden
2. **Error logging**: Add error tracking (Sentry, LogRocket)
3. **Rate limiting**: Implementeer rate limits op MCP server
4. **Analytics**: Track QR code generaties
5. **Backup**: Keep backup van alle widget versies

## Support

Voor vragen of issues:
- Check README.md in qr_server_node/
- Test met test-qr-mcp.mjs
- Review browser console logs
- Check MCP server logs

## Volgende Stappen

Na successful deployment:

1. **Custom branding**: Add je logo aan QR codes (imageSettings parameter)
2. **More designs**: Voeg meer design presets toe in index.tsx
3. **Analytics**: Track welke designs het meest gebruikt worden
4. **Export formats**: Add SVG export naast PNG
5. **Bulk generation**: Tool voor meerdere QR codes tegelijk

Happy QR coding! 🎉
