import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const fixes = [
  {
    file: 'src/app/(dashboard)/dashboard/settings/categories/page.tsx',
    replacements: [
      { from: /\(LucideIcons as any\)/g, to: "(LucideIcons as Record<string, React.ElementType>)" }
    ]
  },
  {
    file: 'src/app/(dashboard)/dashboard/stocks/page.tsx',
    replacements: [
      { from: /portfolio's/g, to: "portfolio&apos;s" },
      { from: /alerts=\{userAlerts as any\}/g, to: "alerts={userAlerts as unknown[]}" }
    ]
  },
  {
    file: 'src/app/(dashboard)/dashboard/subscriptions/page.tsx',
    replacements: [
      { from: /You don't have/g, to: "You don&apos;t have" }
    ]
  },
  {
    file: 'src/auth.ts',
    replacements: [
      { from: /as any/g, to: "as unknown" },
      { from: /:\s*any/g, to: ": unknown" },
      { from: /<any>/g, to: "<unknown>" }
    ]
  },
  {
    file: 'src/components/dashboard/CategoryBudgetList.tsx',
    replacements: [
      { from: /\(LucideIcons as any\)/g, to: "(LucideIcons as Record<string, React.ElementType>)" }
    ]
  },
  {
    file: 'src/components/dashboard/CsvImportModal.tsx',
    replacements: [
      { from: /bank's/g, to: "bank&apos;s" },
      { from: /We've/g, to: "We&apos;ve" }
    ]
  },
  {
    file: 'src/components/dashboard/SubscriptionList.tsx',
    replacements: [
      { from: /setFrequencyInput\(e.target.value as any\)/g, to: "setFrequencyInput(e.target.value as 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY')" },
      { from: /where you're/g, to: "where you&apos;re" }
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

console.log(`Phase 3 complete. Updated ${changedCount} files.`);
