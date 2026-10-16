const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const count = await prisma.menuItem.count();
  if (count > 0) { console.log('Menus already seeded'); return; }
  await prisma.menuItem.createMany({ data: [
    { label: 'Home', href: '#hero', external: false, order: 0 },
    { label: 'About', href: '#about', external: false, order: 1 },
    { label: 'Services', href: '#services', external: false, order: 2 },
    { label: 'AI Agents', href: '#agents', external: false, order: 3 },
    { label: 'BinsERP', href: 'https://bins-erp.vercel.app', external: true, order: 4 },
    { label: 'Bins Projects', href: 'https://www.project.binshub.com', external: true, order: 5 },
    { label: 'Process', href: '#process', external: false, order: 6 },
    { label: 'Contact', href: '#contact', external: false, order: 7 },
  ]});
  console.log('Menus seeded!');
}

main().catch(console.error).finally(() => prisma.$disconnect());
