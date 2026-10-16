import { db } from "@/lib/db";
import Website from "@/components/Website";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [siteSettings, stats, services, agentCategories, processSteps, trustedBy, offices, projects, footerLinks, menuItems, downloads] = await Promise.all([
    db.siteSettings.findUnique({ where: { id: "singleton" } }),
    db.stat.findMany({ orderBy: { order: "asc" } }),
    db.service.findMany({ orderBy: { order: "asc" } }),
    db.agentCategory.findMany({ include: { agents: { orderBy: { order: "asc" } } }, orderBy: { order: "asc" } }),
    db.processStep.findMany({ orderBy: { order: "asc" } }),
    db.trustedBy.findMany({ orderBy: { order: "asc" } }),
    db.office.findMany({ orderBy: { order: "asc" } }),
    db.project.findMany({ orderBy: { order: "asc" } }),
    db.footerLink.findMany({ orderBy: { order: "asc" } }),
    db.menuItem.findMany({ include: { children: { orderBy: { order: "asc" } } }, orderBy: { order: "asc" } }),
    db.download.findMany({ orderBy: { order: "asc" } }),
  ]);

  return (
    <Website
      siteSettings={siteSettings}
      stats={stats}
      services={services}
      agentCategories={agentCategories}
      processSteps={processSteps}
      trustedBy={trustedBy}
      offices={offices}
      footerLinks={footerLinks}
      menuItems={menuItems}
      downloads={downloads}
    />
  );
}
