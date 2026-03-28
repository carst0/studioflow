import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Cleaning existing data...");

  await prisma.workflowStep.deleteMany();
  await prisma.workflow.deleteMany();
  await prisma.membership.deleteMany();
  await prisma.membershipPlan.deleteMany();
  await prisma.review.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.appointment.deleteMany();
  await prisma.client.deleteMany();
  await prisma.service.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.user.deleteMany();
  await prisma.businessHours.deleteMany();
  await prisma.business.deleteMany();

  console.log("Seeding database...");

  const passwordHash = await bcrypt.hash("password123", 12);

  const business = await prisma.business.create({
    data: {
      name: "The Cutting Room",
      ownerName: "Alex Rivera",
      phone: "(555) 123-4567",
      email: "info@cuttingroom.com",
      address: "123 Main St, Brooklyn, NY 11201",
      bookingUrl: "https://book.cuttingroom.com",
      stylistType: "Barber & Stylist",
      timezone: "America/New_York",
      hours: {
        create: [
          { dayOfWeek: 0, isOpen: false, openTime: "09:00", closeTime: "18:00" },
          { dayOfWeek: 1, isOpen: true,  openTime: "09:00", closeTime: "18:00" },
          { dayOfWeek: 2, isOpen: true,  openTime: "09:00", closeTime: "18:00" },
          { dayOfWeek: 3, isOpen: true,  openTime: "09:00", closeTime: "18:00" },
          { dayOfWeek: 4, isOpen: true,  openTime: "09:00", closeTime: "20:00" },
          { dayOfWeek: 5, isOpen: true,  openTime: "08:00", closeTime: "18:00" },
          { dayOfWeek: 6, isOpen: true,  openTime: "08:00", closeTime: "16:00" },
        ],
      },
    },
  });

  const owner = await prisma.user.create({
    data: {
      email: "alex@cuttingroom.com",
      passwordHash,
      firstName: "Alex",
      lastName: "Rivera",
      role: "owner",
      businessId: business.id,
    },
  });

  console.log(`  Owner: ${owner.email} / password123`);

  // ── Services ────────────────────────────────────────────

  const [classic, fade, beardTrim, colorFull, blowout, hotTowel, theWorks] = await Promise.all([
    prisma.service.create({
      data: { businessId: business.id, name: "Classic Cut", category: "Cuts", durationMinutes: 30, price: 3500 },
    }),
    prisma.service.create({
      data: { businessId: business.id, name: "Skin Fade", category: "Cuts", durationMinutes: 45, price: 4500 },
    }),
    prisma.service.create({
      data: { businessId: business.id, name: "Beard Trim", category: "Grooming", durationMinutes: 20, price: 2000 },
    }),
    prisma.service.create({
      data: { businessId: business.id, name: "Full Color", category: "Color", durationMinutes: 90, price: 12000 },
    }),
    prisma.service.create({
      data: { businessId: business.id, name: "Blowout & Style", category: "Styling", durationMinutes: 40, price: 5500 },
    }),
    prisma.service.create({
      data: { businessId: business.id, name: "Hot Towel Shave", category: "Grooming", durationMinutes: 30, price: 3000 },
    }),
    prisma.service.create({
      data: { businessId: business.id, name: "The Works", category: "Packages", durationMinutes: 75, price: 8500 },
    }),
  ]);

  console.log(`  ${7} services created`);

  // ── Clients ─────────────────────────────────────────────

  const clients = await Promise.all([
    prisma.client.create({
      data: {
        businessId: business.id, firstName: "Marcus", lastName: "Johnson", phone: "(555) 234-0001",
        email: "marcus.j@email.com", tags: ["VIP", "Beard"], loyaltyPoints: 2450, totalSpent: 84500,
        visitCount: 24, lastVisitAt: daysAgo(3), notes: "Prefers skin fade #2 on sides.",
      },
    }),
    prisma.client.create({
      data: {
        businessId: business.id, firstName: "Sophia", lastName: "Chen", phone: "(555) 234-0002",
        email: "sophia.c@email.com", tags: ["Color Client", "VIP"], loyaltyPoints: 3100, totalSpent: 126000,
        visitCount: 18, lastVisitAt: daysAgo(7), favoriteService: "Full Color",
      },
    }),
    prisma.client.create({
      data: {
        businessId: business.id, firstName: "Tyler", lastName: "Brooks", phone: "(555) 234-0003",
        email: "tyler.b@email.com", tags: ["New Client", "Referral"], loyaltyPoints: 150, totalSpent: 4500,
        visitCount: 1, lastVisitAt: daysAgo(14),
      },
    }),
    prisma.client.create({
      data: {
        businessId: business.id, firstName: "Aaliyah", lastName: "Williams", phone: "(555) 234-0004",
        email: "aaliyah.w@email.com", tags: ["VIP"], loyaltyPoints: 1800, totalSpent: 67500,
        visitCount: 15, lastVisitAt: daysAgo(5), favoriteService: "Blowout & Style",
      },
    }),
    prisma.client.create({
      data: {
        businessId: business.id, firstName: "David", lastName: "Kim", phone: "(555) 234-0005",
        email: "david.k@email.com", tags: ["Lapsed"], loyaltyPoints: 800, totalSpent: 28000,
        visitCount: 8, lastVisitAt: daysAgo(60), notes: "Used to come every 2 weeks. Moved?",
      },
    }),
    prisma.client.create({
      data: {
        businessId: business.id, firstName: "Emma", lastName: "Martinez", phone: "(555) 234-0006",
        email: "emma.m@email.com", tags: ["Birthday"], loyaltyPoints: 550, totalSpent: 21000,
        visitCount: 6, lastVisitAt: daysAgo(10),
      },
    }),
  ]);

  console.log(`  ${clients.length} clients created`);

  // ── Appointments ────────────────────────────────────────

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  await Promise.all([
    prisma.appointment.create({
      data: {
        businessId: business.id, clientId: clients[0].id, serviceId: fade.id,
        startsAt: setTime(today, 9, 0), durationMinutes: 45, status: "confirmed",
      },
    }),
    prisma.appointment.create({
      data: {
        businessId: business.id, clientId: clients[1].id, serviceId: colorFull.id,
        startsAt: setTime(today, 10, 0), durationMinutes: 90, status: "confirmed",
      },
    }),
    prisma.appointment.create({
      data: {
        businessId: business.id, clientId: clients[3].id, serviceId: blowout.id,
        startsAt: setTime(today, 11, 30), durationMinutes: 40, status: "pending",
      },
    }),
    prisma.appointment.create({
      data: {
        businessId: business.id, clientId: clients[5].id, serviceId: classic.id,
        startsAt: setTime(today, 14, 0), durationMinutes: 30, status: "pending",
      },
    }),
    prisma.appointment.create({
      data: {
        businessId: business.id, clientId: clients[0].id, serviceId: beardTrim.id,
        startsAt: setTime(tomorrow(), 10, 0), durationMinutes: 20, status: "pending",
      },
    }),
  ]);

  console.log("  5 appointments created");

  // ── Payments ────────────────────────────────────────────

  await Promise.all([
    prisma.payment.create({
      data: {
        businessId: business.id, invoiceNumber: "INV-20260320-001", clientId: clients[0].id,
        serviceId: fade.id, amount: 4500, tip: 1000, method: "card", status: "paid",
        paidAt: daysAgo(3),
      },
    }),
    prisma.payment.create({
      data: {
        businessId: business.id, invoiceNumber: "INV-20260318-001", clientId: clients[1].id,
        serviceId: colorFull.id, amount: 12000, tip: 2000, method: "apple_pay", status: "paid",
        paidAt: daysAgo(7),
      },
    }),
    prisma.payment.create({
      data: {
        businessId: business.id, invoiceNumber: "INV-20260311-001", clientId: clients[2].id,
        serviceId: classic.id, amount: 3500, tip: 500, method: "cash", status: "paid",
        paidAt: daysAgo(14),
      },
    }),
  ]);

  console.log("  3 payments created");

  // ── Reviews ─────────────────────────────────────────────

  await Promise.all([
    prisma.review.create({
      data: {
        businessId: business.id, clientId: clients[0].id, rating: 5,
        text: "Best fade in Brooklyn. Marcus always leaves looking fresh.", platform: "google",
        reply: "Thanks Marcus! See you next time.",
      },
    }),
    prisma.review.create({
      data: {
        businessId: business.id, clientId: clients[1].id, rating: 5,
        text: "Amazing color work. Sophia's hair looks incredible every time.", platform: "yelp",
      },
    }),
    prisma.review.create({
      data: {
        businessId: business.id, clientId: clients[3].id, rating: 4,
        text: "Great blowout! Only wish they had longer weekend hours.", platform: "google",
      },
    }),
  ]);

  console.log("  3 reviews created");

  // ── Membership Plans ────────────────────────────────────

  const [basicPlan, premiumPlan] = await Promise.all([
    prisma.membershipPlan.create({
      data: {
        businessId: business.id, name: "Basic", price: 4900,
        perks: ["1 free cut/month", "10% off products", "Priority booking"],
      },
    }),
    prisma.membershipPlan.create({
      data: {
        businessId: business.id, name: "Premium", price: 8900,
        perks: ["2 free cuts/month", "1 free beard trim/month", "20% off products", "Priority booking", "Free hot towel add-on"],
      },
    }),
  ]);

  await Promise.all([
    prisma.membership.create({
      data: {
        businessId: business.id, clientId: clients[0].id, planId: premiumPlan.id,
        status: "active", startedAt: daysAgo(90), nextBillingAt: daysFromNow(5),
      },
    }),
    prisma.membership.create({
      data: {
        businessId: business.id, clientId: clients[3].id, planId: basicPlan.id,
        status: "active", startedAt: daysAgo(45), nextBillingAt: daysFromNow(15),
      },
    }),
  ]);

  console.log("  2 membership plans + 2 active memberships created");

  // ── Workflows ───────────────────────────────────────────

  const appointmentReminder = await prisma.workflow.create({
    data: {
      businessId: business.id,
      name: "Appointment Reminder",
      trigger: "appointment.upcoming",
      isEnabled: true,
      steps: {
        create: [
          { type: "wait", config: { duration: "24h", description: "Wait until 24h before" }, order: 0 },
          { type: "sms", config: { template: "Hi {{client.firstName}}, reminder: you have a {{service.name}} tomorrow at {{appointment.time}}." }, order: 1 },
        ],
      },
    },
  });

  const winBackFlow = await prisma.workflow.create({
    data: {
      businessId: business.id,
      name: "Win-Back Campaign",
      trigger: "client.lapsed",
      isEnabled: true,
      steps: {
        create: [
          { type: "condition", config: { field: "client.lastVisitDaysAgo", operator: "gte", value: 45 }, order: 0 },
          { type: "email", config: { subject: "We miss you!", template: "win_back_v1" }, order: 1 },
          { type: "wait", config: { duration: "7d", description: "Wait 7 days" }, order: 2 },
          { type: "sms", config: { template: "Hi {{client.firstName}}, enjoy 15% off your next visit! Use code COMEBACK." }, order: 3 },
        ],
      },
    },
  });

  console.log("  2 workflows created");
  console.log("\nSeed complete!");
}

function daysAgo(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}

function daysFromNow(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
}

function tomorrow(): Date {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 1);
  return d;
}

function setTime(base: Date, hours: number, minutes: number): Date {
  const d = new Date(base);
  d.setUTCHours(hours, minutes, 0, 0);
  return d;
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
