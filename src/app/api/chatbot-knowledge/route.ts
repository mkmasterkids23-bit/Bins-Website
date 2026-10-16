import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

function parseList(value: string | null | undefined) {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function list(values: unknown[]) {
  return values.length ? values.join(", ") : "None listed";
}

export async function GET() {
  const [settings, stats, services, categories, processSteps, trustedBy, offices, projects, footerLinks, menus, downloads] = await Promise.all([
    db.siteSettings.findUnique({ where: { id: "singleton" } }),
    db.stat.findMany({ where: { deletedAt: null }, orderBy: { order: "asc" } }),
    db.service.findMany({ where: { deletedAt: null }, orderBy: { order: "asc" } }),
    db.agentCategory.findMany({
      where: { deletedAt: null },
      include: { agents: { where: { deletedAt: null }, orderBy: { order: "asc" } } },
      orderBy: { order: "asc" },
    }),
    db.processStep.findMany({ where: { deletedAt: null }, orderBy: { order: "asc" } }),
    db.trustedBy.findMany({ where: { deletedAt: null }, orderBy: { order: "asc" } }),
    db.office.findMany({ where: { deletedAt: null }, orderBy: { order: "asc" } }),
    db.project.findMany({ where: { deletedAt: null }, orderBy: { order: "asc" } }),
    db.footerLink.findMany({ where: { deletedAt: null }, orderBy: { order: "asc" } }),
    db.menuItem.findMany({ where: { deletedAt: null }, include: { children: { where: { deletedAt: null }, orderBy: { order: "asc" } } }, orderBy: { order: "asc" } }),
    db.download.findMany({ where: { deletedAt: null }, orderBy: { order: "asc" } }),
  ]);

  const sections = [
    "# BinS AI company knowledge base",
    "Use this document as the authoritative source for questions about BinS AI, BinS Hub, services, solutions, projects, navigation, locations, and contact details. Do not invent prices, clients, capabilities, or project details that are not listed here. If information is missing, say so and offer the contact details below.",
    "",
    "## Company and contact",
    `Name: ${settings?.siteName || "BinS AI"}`,
    `Tagline: ${settings?.siteTagline || ""}`,
    `Positioning: ${settings?.heroSubtitle || ""}`,
    `Primary message: ${settings?.heroCta || ""}`,
    `Email: ${settings?.email || ""}`,
    `Phone: ${settings?.phone || ""}`,
    `WhatsApp: https://wa.me/${settings?.whatsappNumber || "96895371076"}`,
    `LinkedIn: ${settings?.linkedinUrl || ""}`,
    `Instagram: ${settings?.instagramUrl || ""}`,
    "",
    "## Website navigation and menu",
    ...menus.flatMap((menu) => [
      `- ${menu.label}: ${menu.href}${menu.external ? " (external)" : ""}`,
      ...menu.children.map((child) => `  - ${child.label}: ${child.href}${child.external ? " (external)" : ""}`),
    ]),
    "",
    "## Services",
    ...services.flatMap((service) => [
      `### ${service.title}`,
      service.description,
      service.fullDesc,
      `Features: ${list(parseList(service.features))}`,
      `Deliverables: ${list(parseList(service.deliverables))}`,
      "",
    ]),
    "## AI solution categories and agents",
    ...categories.flatMap((category) => [
      `### ${category.title} (${category.tag})`,
      category.description,
      ...category.agents.flatMap((agent) => [
        `- ${agent.name}${agent.isBuilt ? " [built and running]" : " [available to build]"}: ${agent.shortDesc}`,
        `  Details: ${agent.fullDesc}`,
        `  Features: ${list(parseList(agent.features))}`,
        `  Technology: ${list(parseList(agent.tech))}`,
      ]),
      "",
    ]),
    "## Projects",
    ...projects.flatMap((project) => [
      `### ${project.title}${project.featured ? " [featured]" : ""}`,
      project.description,
      `Tags: ${list(parseList(project.tags))}`,
      `Project link: ${project.link || "Not listed"}`,
      "",
    ]),
    "## How BinS AI works",
    ...processSteps.map((step) => `- Phase ${step.num}: ${step.title} - ${step.description}`),
    "",
    "## Company statistics",
    ...stats.map((stat) => `- ${stat.value}${stat.suffix} ${stat.label}: ${stat.sub}`),
    "",
    "## Trusted by",
    `Organizations listed: ${list(trustedBy.map((item) => item.name))}`,
    "",
    "## Offices",
    ...offices.map((office) => `- ${office.city}: ${office.address}. Phone: ${office.phone}`),
    "",
    "## Resources and downloads",
    ...downloads.map((download) => `- ${download.title}: ${download.description}. File: ${download.fileName} (${download.fileType}, ${download.fileSize})`),
    "",
    "## Footer links",
    ...footerLinks.map((link) => `- ${link.group}: ${link.label} - ${link.href}`),
  ];

  return new NextResponse(sections.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}