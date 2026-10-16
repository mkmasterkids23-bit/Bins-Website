import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const counts = {
    admins: await prisma.admin.count(),
    siteSettings: await prisma.siteSettings.count(),
    stats: await prisma.stat.count(),
    services: await prisma.service.count(),
    agentCategories: await prisma.agentCategory.count(),
    agents: await prisma.agent.count(),
    processSteps: await prisma.processStep.count(),
    trustedBy: await prisma.trustedBy.count(),
    offices: await prisma.office.count(),
    projects: await prisma.project.count(),
    pricingPlans: await prisma.pricingPlan.count(),
    footerLinks: await prisma.footerLink.count(),
    menuItems: await prisma.menuItem.count(),
    subMenuItems: await prisma.subMenuItem.count(),
    downloads: await prisma.download.count(),
  };
  console.log("InsForge DB row counts:", JSON.stringify(counts, null, 2));

  const settings = await prisma.siteSettings.findUnique({ where: { id: "singleton" } });
  console.log("SiteSettings siteName:", settings?.siteName);
  const sampleService = await prisma.service.findFirst();
  console.log("Sample service:", sampleService?.title);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
