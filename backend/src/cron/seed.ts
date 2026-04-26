import { db } from "../db";
import { AUTOMATION_REGISTRY, AGENT_LOOP_REGISTRY } from "./registry";
import { runScoreOpportunities } from "./jobs/score-opportunities";
import { runGeneratePipelines } from "./jobs/generate-pipelines";

const MOCK_OPPORTUNITIES = [
  {
    externalId: "SEED-001",
    title: "Enterprise Cloud Modernization Services",
    agency: "Department of Defense",
    naicsCode: "541511",
    setAside: "Small Business",
    location: "Arlington, VA",
    ceilingValue: 12500000,
    daysAhead: 45,
  },
  {
    externalId: "SEED-002",
    title: "Cybersecurity Monitoring and Incident Response",
    agency: "Department of Homeland Security",
    naicsCode: "541512",
    setAside: "SDVOSB",
    location: "Washington, DC",
    ceilingValue: 8750000,
    daysAhead: 60,
  },
  {
    externalId: "SEED-003",
    title: "Healthcare IT Systems Integration",
    agency: "Department of Veterans Affairs",
    naicsCode: "541519",
    setAside: "Total Small Business",
    location: "Washington, DC",
    ceilingValue: 5200000,
    daysAhead: 30,
  },
  {
    externalId: "SEED-004",
    title: "AI/ML Analytics Platform for Federal Finance",
    agency: "Department of Treasury",
    naicsCode: "518210",
    setAside: null,
    location: "Washington, DC",
    ceilingValue: 22000000,
    daysAhead: 90,
  },
  {
    externalId: "SEED-005",
    title: "DevSecOps Engineering and Platform Services",
    agency: "General Services Administration",
    naicsCode: "541511",
    setAside: "8(a)",
    location: "Washington, DC",
    ceilingValue: 7800000,
    daysAhead: 21,
  },
  {
    externalId: "SEED-006",
    title: "Supply Chain Risk Management Consulting",
    agency: "Department of Defense",
    naicsCode: "541614",
    setAside: "HUBZone",
    location: "Fort Belvoir, VA",
    ceilingValue: 3500000,
    daysAhead: 55,
  },
  {
    externalId: "SEED-007",
    title: "Network Infrastructure Modernization",
    agency: "Department of Energy",
    naicsCode: "541519",
    setAside: null,
    location: "Denver, CO",
    ceilingValue: 18000000,
    daysAhead: 75,
  },
  {
    externalId: "SEED-008",
    title: "Identity and Access Management Platform",
    agency: "Department of Justice",
    naicsCode: "541512",
    setAside: "WOSB",
    location: "Washington, DC",
    ceilingValue: 6200000,
    daysAhead: 40,
  },
  {
    externalId: "SEED-009",
    title: "Program Management Office Support Services",
    agency: "NASA",
    naicsCode: "541614",
    setAside: "Small Business",
    location: "Houston, TX",
    ceilingValue: 4100000,
    daysAhead: 5,
  },
  {
    externalId: "SEED-010",
    title: "Environmental Compliance Monitoring System",
    agency: "Environmental Protection Agency",
    naicsCode: "562910",
    setAside: "Total Small Business",
    location: "Washington, DC",
    ceilingValue: 2800000,
    daysAhead: 14,
  },
  {
    externalId: "SEED-011",
    title: "Financial Audit and Compliance Automation",
    agency: "Department of Treasury",
    naicsCode: "541611",
    setAside: null,
    location: "Washington, DC",
    ceilingValue: 15000000,
    daysAhead: 80,
  },
  {
    externalId: "SEED-012",
    title: "Training and Workforce Development Program",
    agency: "Department of Labor",
    naicsCode: "611430",
    setAside: "8(a)",
    location: "Washington, DC",
    ceilingValue: 1900000,
    daysAhead: 35,
  },
  {
    externalId: "SEED-013",
    title: "Digital Transformation Advisory and Consulting",
    agency: "Department of State",
    naicsCode: "541614",
    setAside: "SDVOSB",
    location: "Washington, DC",
    ceilingValue: 9500000,
    daysAhead: 65,
  },
  {
    externalId: "SEED-014",
    title: "Software Development for Benefits Administration",
    agency: "Social Security Administration",
    naicsCode: "541511",
    setAside: "Small Business",
    location: "Baltimore, MD",
    ceilingValue: 11200000,
    daysAhead: 50,
  },
  {
    externalId: "SEED-015",
    title: "Transportation Safety Data Analytics",
    agency: "Department of Transportation",
    naicsCode: "541512",
    setAside: "WOSB",
    location: "Washington, DC",
    ceilingValue: 4700000,
    daysAhead: 28,
  },
];

export async function seedDatabase(): Promise<void> {
  // Check if already seeded
  const automationCount = await db.automation.count();
  if (automationCount > 0) {
    console.log("[seed] Database already seeded, skipping.");
    return;
  }

  console.log("[seed] Starting database seed...");

  // 1. Seed automations
  for (const def of AUTOMATION_REGISTRY) {
    await db.automation.upsert({
      where: { slug: def.slug },
      update: {},
      create: {
        name: def.name,
        slug: def.slug,
        description: def.description,
        schedule: def.schedule,
        status: "idle",
        enabled: true,
      },
    });
  }
  console.log(`[seed] Seeded ${AUTOMATION_REGISTRY.length} automations`);

  // 2. Seed agent loops
  for (const def of AGENT_LOOP_REGISTRY) {
    await db.agentLoop.upsert({
      where: { agentName: def.agentName },
      update: {},
      create: {
        agentName: def.agentName,
        loopType: def.loopType,
        intervalMinutes: def.intervalMinutes,
        status: "stopped",
        config: JSON.stringify({ description: def.description }),
      },
    });
  }
  console.log(`[seed] Seeded ${AGENT_LOOP_REGISTRY.length} agent loops`);

  // 3. Seed 15 mock opportunities
  const now = new Date();
  for (const opp of MOCK_OPPORTUNITIES) {
    const existing = await db.opportunity.findUnique({ where: { externalId: opp.externalId } });
    if (existing) continue;
    await db.opportunity.create({
      data: {
        source: "mock",
        externalId: opp.externalId,
        title: opp.title,
        agency: opp.agency,
        naicsCode: opp.naicsCode,
        setAside: opp.setAside,
        location: opp.location,
        ceilingValue: opp.ceilingValue,
        deadline: new Date(now.getTime() + opp.daysAhead * 24 * 60 * 60 * 1000),
        status: "open",
        rawData: JSON.stringify({ source: "mock-seed", seededAt: now.toISOString() }),
      },
    });
  }
  console.log(`[seed] Seeded ${MOCK_OPPORTUNITIES.length} mock opportunities`);

  // 4. Score all opportunities
  const scoreResult = await runScoreOpportunities();
  console.log(`[seed] Scored ${scoreResult.scored} opportunities`);

  // 5. Generate pipelines for high-score opportunities
  const pipelineResult = await runGeneratePipelines();
  console.log(`[seed] Created ${pipelineResult.created} proposal pipelines`);

  // 6. Create sample notifications
  await db.notification.createMany({
    data: [
      {
        title: "Welcome to Sentinel Command",
        message:
          "Your automation engine is live. 15 mock opportunities have been seeded and scored. High-scoring opportunities have proposal pipelines ready.",
        type: "system",
        priority: "normal",
      },
      {
        title: "SAM.gov Scanner Ready",
        message:
          "The daily SAM.gov scanner is configured and ready to pull live opportunities. Trigger it manually or wait for the scheduled run at 6:00 AM.",
        type: "agent",
        priority: "low",
      },
      {
        title: "Action Required: Review High-Score Opportunities",
        message:
          "Several opportunities scored 80+ and have had proposal pipelines auto-created. Review them in the Proposal Pipeline section.",
        type: "proposal",
        priority: "high",
      },
    ],
  });
  console.log("[seed] Created sample notifications");

  // 7. Seed SystemHealth records for each automation
  for (const def of AUTOMATION_REGISTRY) {
    await db.systemHealth.upsert({
      where: { serviceName: def.slug },
      update: {},
      create: {
        serviceName: def.slug,
        status: "unknown",
        lastCheckedAt: now,
        details: JSON.stringify({ reason: "Not yet run", expectedIntervalMinutes: def.intervalMinutes }),
      },
    });
  }
  console.log(`[seed] Seeded ${AUTOMATION_REGISTRY.length} system health records`);

  console.log("[seed] Database seed complete.");
}
