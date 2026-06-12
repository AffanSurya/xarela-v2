import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Helper to recursively get files
function getFiles(dir, files = []) {
  const fileList = fs.readdirSync(dir);
  for (const file of fileList) {
    const name = `${dir}/${file}`;
    if (fs.statSync(name).isDirectory()) {
      if (!name.includes('node_modules') && !name.includes('.next') && !name.includes('.git')) {
        getFiles(name, files);
      }
    } else {
      if (name.endsWith('.ts') || name.endsWith('.tsx')) {
        files.push(name);
      }
    }
  }
  return files;
}

const allFiles = getFiles(path.join(__dirname, 'src'));
let changedFiles = 0;

for (const file of allFiles) {
  let content = fs.readFileSync(file, 'utf-8');
  let changed = false;

  // Replace explicit 'any' with 'unknown' (whole word match)
  if (/\bany\b/.test(content)) {
    // Avoid replacing 'any' in strings or specific next js types if possible, but for xarela it's mostly safe
    content = content.replace(/:\s*any\b/g, ': unknown');
    content = content.replace(/<\s*any\s*>/g, '<unknown>');
    content = content.replace(/\bany\s*\[/g, 'unknown[');
    changed = true;
  }

  // Common unused catch variables
  if (content.includes('catch (err)')) {
    content = content.replace(/catch\s*\(\s*err\s*\)/g, 'catch (_err)');
    changed = true;
  }
  if (content.includes('catch (e)')) {
    content = content.replace(/catch\s*\(\s*e\s*\)/g, 'catch (_e)');
    changed = true;
  }

  if (changed) {
    fs.writeFileSync(file, content, 'utf-8');
    changedFiles++;
  }
}

console.log(`Script finished. Updated ${changedFiles} files with basic lint fixes.`);
