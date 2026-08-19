import { execSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, rmSync, readFileSync, writeFileSync, renameSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "out");
const distDir = join(root, "dist");
const zipName = "binshub-ai-deploy.zip";

console.log("=== Step 1: Building static export ===");
execSync("npx next build", { cwd: root, stdio: "inherit" });

if (!existsSync(join(outDir, "index.html"))) {
  console.error("ERROR: out/index.html not found — build failed.");
  process.exit(1);
}

console.log("\n=== Step 2: Preparing dist/ ===");
rmSync(distDir, { recursive: true, force: true });
mkdirSync(distDir, { recursive: true });
cpSync(outDir, distDir, { recursive: true });

renameSync(join(distDir, "_next"), join(distDir, "assets"));
console.log("Renamed _next/ -> assets/ (avoids cPanel underscore-folder extraction issues)");

function rewriteFiles(dir, from, to) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) rewriteFiles(p, from, to);
    else {
      try {
        const c = readFileSync(p, "utf8");
        if (c.includes(from)) writeFileSync(p, c.replaceAll(from, to));
      } catch {}
    }
  }
}
rewriteFiles(distDir, "_next/", "assets/");
console.log("Rewrote all _next/ references to assets/ in HTML/JS/CSS");

const indexHtml = join(distDir, "index.html");
let html = readFileSync(indexHtml, "utf8");
html = html.replaceAll('"/images/', '"./images/');
html = html.replaceAll('"/favicon.png', '"./favicon.png');
const noJsFallback =
  '<noscript><style>[style*="opacity:0"]{opacity:1 !important;transform:none !important}</style></noscript>';
html = html.replace("</head>", noJsFallback + "</head>");
writeFileSync(indexHtml, html, "utf8");
console.log("Relativized image paths and added no-JS visibility fallback");

const htaccess = `# BinS AI - static Next.js export
DirectoryIndex index.html

# Cache static assets aggressively
<IfModule mod_expires.c>
  ExpiresActive On
  ExpiresByType text/css "access plus 1 year"
  ExpiresByType application/javascript "access plus 1 year"
  ExpiresByType image/png "access plus 1 year"
  ExpiresByType image/svg+xml "access plus 1 year"
  ExpiresByType image/webp "access plus 1 year"
  ExpiresByType image/jpeg "access plus 1 year"
</IfModule>

# Serve gzip if available
<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/css application/javascript image/svg+xml
</IfModule>

# SPA/404 fallback
ErrorDocument 404 /index.html
`;
writeFileSync(join(distDir, ".htaccess"), htaccess, "utf8");

console.log(`=== Step 3: Zipping ${zipName} ===`);
const psCmd = `Compress-Archive -Path '${distDir.replaceAll("'", "''")}\\*' -DestinationPath '${join(root, zipName).replaceAll("'", "''")}' -Force`;
execSync(`powershell -NoProfile -Command "${psCmd}"`, { stdio: "inherit" });

console.log(`\n=== DONE ===`);
console.log(`Deploy package: ${join(root, zipName)}`);
console.log(`Staging folder: ${distDir}`);