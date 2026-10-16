import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const [stats, services, agentCategories, agents, processSteps, trustedBy, offices, projects, pricing, footerLinks, menuItems, subMenuItems, downloads] = await Promise.all([
      db.stat.findMany({ where: { deletedAt: { not: null } }, orderBy: { deletedAt: "desc" } }),
      db.service.findMany({ where: { deletedAt: { not: null } }, orderBy: { deletedAt: "desc" } }),
      db.agentCategory.findMany({ where: { deletedAt: { not: null } }, orderBy: { deletedAt: "desc" } }),
      db.agent.findMany({ where: { deletedAt: { not: null } }, orderBy: { deletedAt: "desc" } }),
      db.processStep.findMany({ where: { deletedAt: { not: null } }, orderBy: { deletedAt: "desc" } }),
      db.trustedBy.findMany({ where: { deletedAt: { not: null } }, orderBy: { deletedAt: "desc" } }),
      db.office.findMany({ where: { deletedAt: { not: null } }, orderBy: { deletedAt: "desc" } }),
      db.project.findMany({ where: { deletedAt: { not: null } }, orderBy: { deletedAt: "desc" } }),
      db.pricingPlan.findMany({ where: { deletedAt: { not: null } }, orderBy: { deletedAt: "desc" } }),
      db.footerLink.findMany({ where: { deletedAt: { not: null } }, orderBy: { deletedAt: "desc" } }),
      db.menuItem.findMany({ where: { deletedAt: { not: null } }, orderBy: { deletedAt: "desc" } }),
      db.subMenuItem.findMany({ where: { deletedAt: { not: null } }, orderBy: { deletedAt: "desc" } }),
      db.download.findMany({ where: { deletedAt: { not: null } }, orderBy: { deletedAt: "desc" } }),
    ]);

    const items = [
      ...stats.map((i) => ({ ...i, type: "Stat", label: i.label })),
      ...services.map((i) => ({ ...i, type: "Service", label: i.title })),
      ...agentCategories.map((i) => ({ ...i, type: "Agent Category", label: i.title })),
      ...agents.map((i) => ({ ...i, type: "Agent", label: i.name })),
      ...processSteps.map((i) => ({ ...i, type: "Process Step", label: i.title })),
      ...trustedBy.map((i) => ({ ...i, type: "Trusted By", label: i.name })),
      ...offices.map((i) => ({ ...i, type: "Office", label: i.city })),
      ...projects.map((i) => ({ ...i, type: "Project", label: i.title })),
      ...pricing.map((i) => ({ ...i, type: "Pricing Plan", label: i.name })),
      ...footerLinks.map((i) => ({ ...i, type: "Footer Link", label: `${i.group} > ${i.label}` })),
      ...menuItems.map((i) => ({ ...i, type: "Menu Item", label: i.label })),
      ...subMenuItems.map((i) => ({ ...i, type: "Sub Menu", label: i.label })),
      ...downloads.map((i) => ({ ...i, type: "Download", label: i.title })),
    ];

    items.sort((a, b) => new Date(b.deletedAt!).getTime() - new Date(a.deletedAt!).getTime());

    return NextResponse.json(items);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to fetch trash" }, { status: 500 });
  }
}
