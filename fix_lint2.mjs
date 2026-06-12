import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const fixes = [
  {
    file: 'src/app/(dashboard)/dashboard/subscriptions/page.tsx',
    replacements: [
      { from: /You're/g, to: "You&apos;re" },
      { from: /:\s*any/g, to: ": unknown" },
    ]
  },
  {
    file: 'src/app/api/chat/route.ts',
    replacements: [
      { from: /@ts-expect-error\n/g, to: "@ts-expect-error: SDK mismatch\n" },
      { from: /@ts-expect-error$/gm, to: "@ts-expect-error: SDK mismatch" }
    ]
  },
  {
    file: 'src/app/invite/[token]/page.tsx',
    replacements: [
      { from: /You're/g, to: "You&apos;re" }
    ]
  },
  {
    file: 'src/auth.ts',
    replacements: [
      { from: /:\s*any/g, to: ": unknown" },
      { from: /<\s*any\s*>/g, to: "<unknown>" }
    ]
  },
  {
    file: 'src/components/dashboard/CategoryBudgetList.tsx',
    replacements: [
      { from: /:\s*any/g, to: ": unknown" }
    ]
  },
  {
    file: 'src/components/dashboard/CsvImportModal.tsx',
    replacements: [
      { from: /don't/g, to: "don&apos;t" },
      { from: /Don't/g, to: "Don&apos;t" },
      { from: /It's/g, to: "It&apos;s" },
      { from: /We've/g, to: "We&apos;ve" }
    ]
  },
  {
    file: 'src/components/dashboard/SubscriptionList.tsx',
    replacements: [
      { from: /You're/g, to: "You&apos;re" },
      { from: /:\s*any/g, to: ": unknown" }
    ]
  },
  {
    file: 'src/components/onboarding/WizardClient.tsx',
    replacements: [
      { from: /Let's/g, to: "Let&apos;s" }
    ]
  },
  {
    file: 'src/components/providers/I18nProvider.tsx',
    replacements: [
      { from: /:\s*any/g, to: ": unknown" }
    ]
  },
  {
    file: 'src/components/wealth/AddPassiveIncomeModal.tsx',
    replacements: [
      { from: /:\s*any/g, to: ": unknown" }
    ]
  },
  {
    file: 'src/components/wealth/PassiveIncomeList.tsx',
    replacements: [
      { from: /:\s*any/g, to: ": unknown" }
    ]
  },
  {
    file: 'src/lib/stock-api/index.ts',
    replacements: [
      { from: /:\s*any/g, to: ": unknown" }
    ]
  }
];

let changedCount = 0;

for (const fix of fixes) {
  const filePath = path.join(__dirname, fix.file);
  if (fs.existsSync(filePath)) {
    let content = fs.readFileSync(filePath, 'utf-8');
    let original = content;
    for (const rule of fix.replacements) {
      content = content.replace(rule.from, rule.to);
    }
    if (content !== original) {
      fs.writeFileSync(filePath, content, 'utf-8');
      changedCount++;
    }
  }
}

console.log(`Phase 2 complete. Updated ${changedCount} files.`);
