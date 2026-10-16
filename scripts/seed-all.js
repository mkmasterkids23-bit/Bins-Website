const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  // Menus
  const menuCount = await prisma.menuItem.count();
  if (menuCount === 0) {
    await prisma.menuItem.createMany({ data: [
      { label: 'Home', href: '#hero', external: false, order: 0 },
      { label: 'About', href: '#about', external: false, order: 1 },
      { label: 'Services', href: '#services', external: false, order: 2 },
      { label: 'AI Agents', href: '#agents', external: false, order: 3 },
      { label: 'BinsERP', href: 'https://bins-erp.vercel.app', external: true, order: 4 },
      { label: 'Bins Projects', href: 'https://www.project.binshub.com', external: true, order: 5 },
      { label: 'Process', href: '#process', external: false, order: 6 },
      { label: 'Contact', href: '#contact', external: false, order: 7 },
      { label: 'YOUTUBE', href: 'https://www.youtube.com/@binshub/videos', external: true, order: 8 },
      { label: 'Downloads', href: '#downloads', external: false, order: 9 },
    ]});
    console.log('Menus seeded');
  }

  // Sub-menus for About
  const aboutMenu = await prisma.menuItem.findFirst({ where: { label: 'About' } });
  if (aboutMenu) {
    const subCount = await prisma.subMenuItem.count({ where: { parentId: aboutMenu.id } });
    if (subCount === 0) {
      await prisma.subMenuItem.createMany({ data: [
        { parentId: aboutMenu.id, label: 'Our Story', href: '#about', external: false, order: 0 },
        { parentId: aboutMenu.id, label: 'Our Team', href: '#about', external: false, order: 1 },
        { parentId: aboutMenu.id, label: 'Careers', href: '#contact', external: false, order: 2 },
      ]});
      console.log('About sub-menus seeded');
    }
  }

  // Sub-menus for Services
  const servicesMenu = await prisma.menuItem.findFirst({ where: { label: 'Services' } });
  if (servicesMenu) {
    const subCount = await prisma.subMenuItem.count({ where: { parentId: servicesMenu.id } });
    if (subCount === 0) {
      await prisma.subMenuItem.createMany({ data: [
        { parentId: servicesMenu.id, label: 'AI Strategy', href: '#services', external: false, order: 0 },
        { parentId: servicesMenu.id, label: 'Cloud Solutions', href: '#services', external: false, order: 1 },
        { parentId: servicesMenu.id, label: 'Cyber Security', href: '#services', external: false, order: 2 },
      ]});
      console.log('Services sub-menus seeded');
    }
  }

  // Pricing
  const pricingCount = await prisma.pricingPlan.count();
  if (pricingCount === 0) {
    await prisma.pricingPlan.createMany({ data: [
      {
        name: 'Starter',
        price: '$2,500',
        period: 'project',
        description: 'Perfect for small businesses exploring AI for the first time.',
        features: JSON.stringify(['AI Readiness Assessment', '1 Pilot Agent', 'Basic Dashboard', 'Email Support']),
        highlighted: false,
        ctaText: 'Get Started',
        order: 0,
      },
      {
        name: 'Growth',
        price: '$8,000',
        period: 'project',
        description: 'For teams ready to deploy multiple AI agents and scale operations.',
        features: JSON.stringify(['Up to 5 AI Agents', 'Custom Workflows', 'Analytics Dashboard', 'Priority Support', 'API Access']),
        highlighted: true,
        ctaText: 'Start Building',
        order: 1,
      },
      {
        name: 'Enterprise',
        price: 'Custom',
        period: '',
        description: 'Full-scale AI transformation with dedicated teams and custom infrastructure.',
        features: JSON.stringify(['Unlimited Agents', 'Custom Infrastructure', 'Dedicated Team', 'SLA Guarantee', '24/7 Support', 'Custom Integrations']),
        highlighted: false,
        ctaText: 'Contact Sales',
        order: 2,
      },
    ]});
    console.log('Pricing seeded');
  }

  // Projects
  const projectCount = await prisma.project.count();
  if (projectCount === 0) {
    await prisma.project.createMany({ data: [
      {
        title: 'AI Student Helpdesk',
        description: '24/7 AI-powered student support system for Dhofar University.',
        imageUrl: '/images/card-education.jpg',
        tags: JSON.stringify(['Education', 'Chatbot', 'NLP']),
        order: 0,
        featured: true,
      },
      {
        title: 'Predictive Maintenance AI',
        description: 'Machine learning system for manufacturing equipment maintenance.',
        imageUrl: '/images/card-manufacturing.jpg',
        tags: JSON.stringify(['Manufacturing', 'ML', 'IoT']),
        order: 1,
        featured: true,
      },
      {
        title: 'Healthcare Triage Bot',
        description: 'AI-powered patient triage and appointment scheduling system.',
        imageUrl: '/images/card-healthcare.jpg',
        tags: JSON.stringify(['Healthcare', 'AI', 'Automation']),
        order: 2,
        featured: true,
      },
    ]});
    console.log('Projects seeded');
  }

  // Downloads
  const dlCount = await prisma.download.count();
  if (dlCount === 0) {
    console.log('No downloads to seed (upload via admin)');
  }

  console.log('All data seeded!');
}

main().catch(console.error).finally(() => prisma.$disconnect());
