#!/usr/bin/env tsx
/**
 * Build multiple widget entry points with hashed filenames for production
 * Usage: tsx build-widgets.ts
 */

import { build } from 'vite';
import { resolve, join } from 'path';
import { readdirSync, statSync, writeFileSync, readFileSync, existsSync } from 'fs';
import { createHash } from 'crypto';

interface WidgetEntry {
  name: string;
  path: string;
  htmlPath?: string;
}

interface ManifestEntry {
  html: string;
  js: string;
  css?: string;
  hash: string;
}

// Find all widget directories
function findWidgetEntries(srcDir: string): WidgetEntry[] {
  const entries: WidgetEntry[] = [];
  
  try {
    const items = readdirSync(srcDir);
    
    for (const item of items) {
      const itemPath = join(srcDir, item);
      const stat = statSync(itemPath);
      
      if (stat.isDirectory()) {
        // Check for index.html or main.tsx
        const htmlPath = join(itemPath, 'index.html');
        const mainPath = join(itemPath, 'main.tsx');
        
        if (existsSync(htmlPath)) {
          entries.push({
            name: item,
            path: mainPath,
            htmlPath
          });
        }
      }
    }
  } catch (error) {
    console.warn(`Could not scan directory: ${srcDir}`);
  }
  
  return entries;
}

async function buildWidgets() {
  console.log('🔨 Building widgets for production...\n');
  
  const srcDir = resolve(process.cwd(), 'src');
  const widgets = findWidgetEntries(srcDir);
  
  if (widgets.length === 0) {
    console.log('No widgets found in src/ directory');
    console.log('Create directories with index.html files to define widgets');
    return;
  }
  
  console.log(`Found ${widgets.length} widget(s):`);
  widgets.forEach(w => console.log(`  - ${w.name}`));
  console.log('');
  
  const manifest: Record<string, ManifestEntry> = {};
  
  for (const widget of widgets) {
    console.log(`Building ${widget.name}...`);
    
    try {
      // Generate hash for cache busting
      const content = readFileSync(widget.htmlPath!, 'utf-8');
      const hash = createHash('md5').update(content).digest('hex').slice(0, 8);
      
      // Build with Vite
      await build({
        root: process.cwd(),
        base: '/',
        mode: 'production',
        build: {
          outDir: 'assets',
          emptyOutDir: false,
          rollupOptions: {
            input: {
              [widget.name]: widget.htmlPath!
            },
            output: {
              entryFileNames: `${widget.name}-${hash}.js`,
              assetFileNames: (assetInfo) => {
                if (assetInfo.name?.endsWith('.css')) {
                  return `${widget.name}-${hash}.css`;
                }
                return '[name]-[hash].[ext]';
              }
            }
          },
          minify: true,
          cssMinify: true
        },
        logLevel: 'silent'
      });
      
      // Update manifest
      manifest[widget.name] = {
        html: `${widget.name}-${hash}.html`,
        js: `${widget.name}-${hash}.js`,
        css: `${widget.name}-${hash}.css`,
        hash
      };
      
      console.log(`  ✅ Built with hash: ${hash}`);
    } catch (error) {
      console.error(`  ❌ Failed to build ${widget.name}:`, error);
    }
  }
  
  // Write manifest
  const manifestPath = resolve(process.cwd(), 'assets/manifest.json');
  writeFileSync(manifestPath, JSON.stringify({ widgets: manifest }, null, 2));
  
  console.log('\n✅ All widgets built successfully!');
  console.log(`📄 Manifest written to: ${manifestPath}`);
  console.log('\n🚀 Widget URLs will be:');
  
  Object.entries(manifest).forEach(([name, entry]) => {
    console.log(`   ${name}: /assets/${entry.html}`);
  });
}

// Run if called directly
if (require.main === module) {
  buildWidgets().catch(console.error);
}

export { buildWidgets, findWidgetEntries };
