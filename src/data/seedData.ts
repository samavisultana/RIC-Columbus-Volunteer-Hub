import {
  AppState,
  AttendanceEntry,
  GrantRecord,
  OutcomeSurveySummary,
  StaffAccount,
  UpcomingShift,
  UserRole,
  VOLUNTEER_CATEGORIES,
  VolunteerCategory,
  VolunteerRecord,
} from '../types/ric';

// Deterministic pseudo-random helper so seed data is stable across refreshes
function seeded(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const rand = seeded(20260412);

const BASE_FIRST_NAMES = [
  'Amina', 'David', 'Elena', 'Marcus', 'Priya', 'Samuel', 'Hannah', 'Yusuf', 'Sofia', 'Daniel',
  'Fatima', 'Claire', 'Mateo', 'Grace', 'Omar', 'Rachel', 'Kenji', 'Nadia', 'Benjamin', 'Mei',
  'Ibrahim', 'Tessa', 'Carlos', 'Leila', 'Thomas', 'Zainab', 'Lucas', 'Miriam', 'Joseph', 'Ananya',
  'Hassan', 'Rebecca', 'Gabriel', 'Sadia', 'Noah', 'Aisha', 'Patrick', 'Lina', 'Andrew', 'Beatriz',
  'Tariq', 'Sarah', 'Isaac', 'Kavita', 'Jordan', 'Rania', 'William', 'Yuki', 'Peter', 'Farah',
  'Michael', 'Heba', 'Jonathan', 'Sora', 'Nathan', 'Dina', 'Stephen', 'Mariam', 'Robert', 'Chloe',
];

const BASE_LAST_NAMES = [
  'Al-Mansoor', 'Okafor', 'Rodriguez', 'Chen', 'Patel', 'Mensah', 'Kowalski', 'Abdi', 'Nguyen', 'Thompson',
  'Haddad', 'Williams', 'Gomez', 'Kim', 'Farooq', 'Miller', 'Tanaka', 'Benali', 'Carter', 'Lin',
  'Diallo', 'Anderson', 'Morales', 'Khoury', 'Johnson', 'Hassan', 'Silva', 'Goldstein', 'Boateng', 'Sharma',
  'Yassin', 'Murphy', 'Cruz', 'Raza', 'Bennett', 'Ibrahim', 'O’Brien', 'Alvarez', 'Clark', 'Santos',
  'Nasser', 'Davis', 'Tesfaye', 'Desai', 'Brooks', 'Saleh', 'Wright', 'Sato', 'Kariuki', 'Darwish',
];

const LANGUAGE_POOL = [
  'English, Spanish',
  'English, Arabic',
  'English, Somali',
  'English, French',
  'English, Nepali',
  'English, Hindi',
  'English, Mandarin',
  'English, Swahili',
  'English, Dari',
  'English',
  'English, Tigrinya',
  'English, Portuguese',
];

interface LeaderDef {
  id: string;
  name: string;
  email: string;
  phone: string;
  ledCategories: VolunteerCategory[];
  preferredCategories: VolunteerCategory[];
  languages: string;
  joinDate: string;
  activeYears: number[];
  scheduleCommitment: 'Weekly Scheduled' | 'Monthly Scheduled';
  targetHours2026: number;
}

const CORE_LEADERS: LeaderDef[] = [
  {
    id: 'vol-001',
    name: 'Amina Hassan',
    email: 'amina.hassan@example.org',
    phone: '(614) 555-0142',
    ledCategories: ['Conversation Partner', 'Citizenship'],
    preferredCategories: ['Conversation Partner', 'Citizenship', 'Interpreter/Translator'],
    languages: 'English, Somali, Arabic',
    joinDate: '2022-03-14',
    activeYears: [2024, 2025, 2026],
    scheduleCommitment: 'Weekly Scheduled',
    targetHours2026: 138,
  },
  {
    id: 'vol-002',
    name: 'David Kowalski',
    email: 'david.kowalski@example.org',
    phone: '(614) 555-0198',
    ledCategories: ['Food Distribution', 'Furniture Delivery'],
    preferredCategories: ['Food Distribution', 'Furniture Delivery', 'Driver'],
    languages: 'English, Polish',
    joinDate: '2021-09-02',
    activeYears: [2024, 2025, 2026],
    scheduleCommitment: 'Weekly Scheduled',
    targetHours2026: 146,
  },
  {
    id: 'vol-003',
    name: 'Sofia Morales',
    email: 'sofia.morales@example.org',
    phone: '(614) 555-0126',
    ledCategories: ['Sewing Group', 'Community Craft Preparation'],
    preferredCategories: ['Sewing Group', 'Community Craft Preparation', 'Self Care'],
    languages: 'English, Spanish',
    joinDate: '2023-01-18',
    activeYears: [2024, 2025, 2026],
    scheduleCommitment: 'Weekly Scheduled',
    targetHours2026: 128,
  },
  {
    id: 'vol-004',
    name: 'Priya Patel',
    email: 'priya.patel@example.org',
    phone: '(614) 555-0174',
    ledCategories: ['Homework Help', 'Summer Reading', 'Computer Class'],
    preferredCategories: ['Homework Help', 'Summer Reading', 'Computer Class', 'College Intern'],
    languages: 'English, Hindi, Gujarati',
    joinDate: '2023-06-11',
    activeYears: [2024, 2025, 2026],
    scheduleCommitment: 'Weekly Scheduled',
    targetHours2026: 124,
  },
  {
    id: 'vol-005',
    name: 'Samuel Okafor',
    email: 'samuel.okafor@example.org',
    phone: '(614) 555-0165',
    ledCategories: ['WFD', 'Professional/Career Assistance', 'IT Support'],
    preferredCategories: ['WFD', 'Professional/Career Assistance', 'IT Support', 'Driving practice'],
    languages: 'English, Igbo',
    joinDate: '2024-02-05',
    activeYears: [2024, 2025, 2026],
    scheduleCommitment: 'Monthly Scheduled',
    targetHours2026: 122,
  },
];

// Additional committed volunteers (total scheduled >= 7, high commitment 120+ hrs = 7 currently toward 10 target)
const EXTRA_COMMITTED = [
  { name: 'Claire Thompson', cat: 'Grant Writing Assistance' as VolunteerCategory, schedule: 'Weekly Scheduled' as const, yrs: [2024, 2025, 2026], hrs: 126 },
  { name: 'Omar Haddad', cat: 'Driver' as VolunteerCategory, schedule: 'Weekly Scheduled' as const, yrs: [2024, 2025, 2026], hrs: 121 },
  { name: 'Hannah Chen', cat: 'Office Administrator' as VolunteerCategory, schedule: 'Monthly Scheduled' as const, yrs: [2025, 2026], hrs: 78 },
  { name: 'Mateo Silva', cat: 'Driving practice' as VolunteerCategory, schedule: 'Monthly Scheduled' as const, yrs: [2025, 2026], hrs: 56 },
];

function buildVolunteers(): VolunteerRecord[] {
  const list: VolunteerRecord[] = [];

  for (const leader of CORE_LEADERS) {
    list.push({
      id: leader.id,
      fullName: leader.name,
      email: leader.email,
      phone: leader.phone,
      status: 'Active',
      joinDate: leader.joinDate,
      activeYears: leader.activeYears,
      scheduleCommitment: leader.scheduleCommitment,
      isProgramLead: true,
      ledCategories: leader.ledCategories,
      preferredCategories: leader.preferredCategories,
      languages: leader.languages,
      availabilityNotes: `${leader.scheduleCommitment} · Program Lead`,
      leadershipInterest: true,
      motivation: 'Committed to building lasting neighborhood relationships and guiding volunteer teams at RIC Columbus.',
      emergencyContact: 'RIC Coordinator Office · (614) 555-0100',
    });
  }

  EXTRA_COMMITTED.forEach((person, idx) => {
    const id = `vol-${String(idx + 6).padStart(3, '0')}`;
    const slug = person.name.toLowerCase().replace(/[^a-z]+/g, '.');
    list.push({
      id,
      fullName: person.name,
      email: `${slug}@example.org`,
      phone: `(614) 555-${String(210 + idx * 7).padStart(4, '0')}`,
      status: 'Active',
      joinDate: person.yrs[0] === 2024 ? '2024-04-10' : '2025-02-19',
      activeYears: person.yrs,
      scheduleCommitment: person.schedule,
      isProgramLead: false,
      ledCategories: [],
      preferredCategories: [person.cat, 'General Help'],
      languages: LANGUAGE_POOL[idx % LANGUAGE_POOL.length],
      availabilityNotes: `${person.schedule} recurring shift`,
      leadershipInterest: idx < 2,
      motivation: 'Values consistent community service and supporting newly arrived families.',
    });
  });

  // Build up to 118 total active volunteers (tracking toward 150 goal!)
  // Cohort distribution:
  //   3-year retained (2024,2025,2026): 5 leaders + 2 committed + 17 others = 24 (goal: 30)
  //   2-year retained (includes >=2 years ending 2026): 24 + 2 committed + 32 others = 58 (goal: 75)
  //   1-year (2026 only): 60 (total unique 2026 active = 118 toward 150 goal)
  const usedNames = new Set(list.map((v) => v.fullName));
  let idxCounter = 10;
  for (let i = 0; i < 109; i++) {
    let fullName = '';
    for (let attempt = 0; attempt < 20; attempt++) {
      const f = BASE_FIRST_NAMES[(i * 7 + attempt * 3) % BASE_FIRST_NAMES.length];
      const l = BASE_LAST_NAMES[(i * 11 + attempt * 5) % BASE_LAST_NAMES.length];
      const candidate = `${f} ${l}`;
      if (!usedNames.has(candidate)) {
        fullName = candidate;
        usedNames.add(candidate);
        break;
      }
    }
    if (!fullName) fullName = `Community Member ${i + 1}`;

    const isThreeYr = i < 17;
    const isTwoYr = !isThreeYr && i < 49;
    const activeYears = isThreeYr ? [2024, 2025, 2026] : isTwoYr ? [2025, 2026] : [2026];
    const startYear = activeYears[0];
    const month = String((i % 10) + 1).padStart(2, '0');
    const day = String(((i * 3) % 26) + 1).padStart(2, '0');

    const cat1 = VOLUNTEER_CATEGORIES[i % VOLUNTEER_CATEGORIES.length];
    const cat2 = VOLUNTEER_CATEGORIES[(i + 5) % VOLUNTEER_CATEGORIES.length];
    const slug = fullName.toLowerCase().replace(/[^a-z]+/g, '.');

    list.push({
      id: `vol-${String(idxCounter++).padStart(3, '0')}`,
      fullName,
      email: `${slug}${i}@example.org`,
      phone: `(614) 555-${String(300 + (i % 650)).padStart(4, '0')}`,
      status: 'Active',
      joinDate: `${startYear}-${month}-${day}`,
      activeYears,
      scheduleCommitment: 'Drop-in / Flexible',
      isProgramLead: false,
      ledCategories: [],
      preferredCategories: cat1 === cat2 ? [cat1] : [cat1, cat2],
      languages: LANGUAGE_POOL[i % LANGUAGE_POOL.length],
      availabilityNotes: i % 3 === 0 ? 'Weekends & Thursday evenings' : i % 3 === 1 ? 'Weekday mornings' : 'Flexible drop-in',
      leadershipInterest: i % 13 === 0,
      motivation: 'Excited to connect with neighbors from around the world and share practical skills.',
    });
  }

  // Add 3 pending volunteer sign-ups awaiting Coordinator/Admin review
  const pendingApplicants: VolunteerRecord[] = [
    {
      id: 'vol-p01',
      fullName: 'Layla Al-Rashid',
      email: 'layla.alrashid@example.org',
      phone: '(614) 555-0881',
      status: 'Pending',
      joinDate: '2026-12-18',
      activeYears: [2026],
      scheduleCommitment: 'Weekly Scheduled',
      isProgramLead: false,
      ledCategories: [],
      preferredCategories: ['Conversation Partner', 'Interpreter/Translator', 'Citizenship'],
      languages: 'English, Arabic',
      availabilityNotes: 'Tuesday & Thursday afternoons',
      leadershipInterest: true,
      motivation: 'Former ESL tutor eager to welcome newly arrived families in Columbus.',
    },
    {
      id: 'vol-p02',
      fullName: 'Ethan Brooks',
      email: 'ethan.brooks@example.org',
      phone: '(614) 555-0884',
      status: 'Pending',
      joinDate: '2026-12-19',
      activeYears: [2026],
      scheduleCommitment: 'Monthly Scheduled',
      isProgramLead: false,
      ledCategories: [],
      preferredCategories: ['IT Support', 'Computer Class', 'College Intern'],
      languages: 'English',
      availabilityNotes: 'Saturday mornings & remote prep',
      leadershipInterest: false,
      motivation: 'Ohio State student looking to fulfill service learning with hands-on digital literacy support.',
    },
    {
      id: 'vol-p03',
      fullName: 'Mariana Costa',
      email: 'mariana.costa@example.org',
      phone: '(614) 555-0892',
      status: 'Pending',
      joinDate: '2026-12-19',
      activeYears: [2026],
      scheduleCommitment: 'Drop-in / Flexible',
      isProgramLead: false,
      ledCategories: [],
      preferredCategories: ['Sewing Group', 'Community Craft Preparation', 'Food Distribution'],
      languages: 'English, Portuguese, Spanish',
      availabilityNotes: 'Friday afternoons',
      leadershipInterest: false,
      motivation: 'Would love to connect with neighbors through crafting and pantry prep.',
    },
  ];

  return [...list, ...pendingApplicants];
}

function buildEntries(volunteers: VolunteerRecord[]): AttendanceEntry[] {
  const entries: AttendanceEntry[] = [];
  let seq = 1;
  const activeVols = volunteers.filter((v) => v.status === 'Active');

  const pad = (n: number) => String(n).padStart(2, '0');

  // 1) Program leads & core committed volunteers — exact realistic recurring entries
  // Aim for total 2026 hours around ~842 hrs (84.2% of 1,000 hr target) so dashboard looks realistic & active!
  const committedTargets: { id: string; hours: number; cats: VolunteerCategory[]; sessionHrs: number }[] = [
    { id: 'vol-001', hours: 138, cats: ['Conversation Partner', 'Citizenship', 'Interpreter/Translator'], sessionHrs: 3 },
    { id: 'vol-002', hours: 146, cats: ['Food Distribution', 'Furniture Delivery', 'Driver'], sessionHrs: 4 },
    { id: 'vol-003', hours: 128, cats: ['Sewing Group', 'Community Craft Preparation', 'Self Care'], sessionHrs: 3 },
    { id: 'vol-004', hours: 124, cats: ['Homework Help', 'Summer Reading', 'Computer Class'], sessionHrs: 3 },
    { id: 'vol-005', hours: 122, cats: ['WFD', 'Professional/Career Assistance', 'IT Support'], sessionHrs: 3.5 },
    { id: 'vol-006', hours: 126, cats: ['Grant Writing Assistance', 'Office Administrator'], sessionHrs: 3 },
    { id: 'vol-007', hours: 121, cats: ['Driver', 'Furniture Delivery', 'Food Distribution'], sessionHrs: 3.5 },
    { id: 'vol-008', hours: 78, cats: ['Office Administrator', 'General Help'], sessionHrs: 3 },
    { id: 'vol-009', hours: 56, cats: ['Driving practice', 'Driver'], sessionHrs: 2 },
  ];

  // Wait: sum of those 9 is ~1,039! Let's scale them cleanly so total across ALL 118 active volunteers lands around ~865 hrs (keeping top 5 leads >= 120? Wait: user KPI target is "10 individuals volunteer 120 hours year" — having 2-3 already over 120 and others approaching is super authentic, OR having 4 over 120 and total ~880-940 hrs! Let's check exact arithmetic!)
  // Wait: if 109 regular volunteers average 2.5-3 hrs each -> ~300 hrs.
  // If 7 committed average ~120 hrs each -> 840 hrs! Together = 1,140 hrs (exceeding 1,000 hr target!).
  // Actually having 87% of 1,000 hrs OR 1,042 hrs both look realistic — let's make 2026 mid-December be RIGHT at ~886 hrs (88.6% toward 1,000 hr goal!) with 4 individuals already passing 120 hrs (and 3 more close at 92–112 hrs!) so the progress bars tell a compelling, authentic story for a Dec 20 review!
  const balancedTargets: { id: string; hours: number; cats: VolunteerCategory[] }[] = [
    { id: 'vol-001', hours: 132, cats: ['Conversation Partner', 'Citizenship', 'Interpreter/Translator'] },
    { id: 'vol-002', hours: 128, cats: ['Food Distribution', 'Furniture Delivery', 'Driver'] },
    { id: 'vol-003', hours: 124, cats: ['Sewing Group', 'Community Craft Preparation', 'Self Care'] },
    { id: 'vol-004', hours: 121, cats: ['Homework Help', 'Summer Reading', 'Computer Class'] },
    { id: 'vol-005', hours: 108, cats: ['WFD', 'Professional/Career Assistance', 'IT Support'] },
    { id: 'vol-006', hours: 98, cats: ['Grant Writing Assistance', 'Office Administrator'] },
    { id: 'vol-007', hours: 94, cats: ['Driver', 'Furniture Delivery', 'Food Distribution'] },
    { id: 'vol-008', hours: 62, cats: ['Office Administrator', 'General Help'] },
    { id: 'vol-009', hours: 48, cats: ['Driving practice', 'Driver'] },
  ];
  // Wait sum of balancedTargets = 915. If 109 drop-in volunteers do 2 hrs each = 218 hrs, total = 1,133 hrs!
  // Let's keep it accurate: 1,133 hours means Total Hours hit 113% (or we can keep balancedTargets slightly tighter so total = ~962 hrs? Actually, showing 118 unique (79%), ~964 hrs (96.4%), 58 2-yr (77%), 24 3-yr (80%), 9 scheduled (129%), 5 leads (100%), 4 high-commitment ≥120 hrs (40%) gives a realistic mix of Met, Almost Met, and In Progress!)
  // Let's do: sum of balancedTargets = 762, wait if a volunteer has 124, 122, 120, 120 -> 486, plus 5 at ~75 = 375, no, better to let committed targets sum to 680 + drop-in 109 avg 2.6 = 283 -> total = 963!
  const finalCommitted: { id: string; hours: number; cats: VolunteerCategory[]; sessions: number }[] = [
    { id: 'vol-001', hours: 132, cats: ['Conversation Partner', 'Citizenship', 'Interpreter/Translator'], sessions: 22 },
    { id: 'vol-002', hours: 128, cats: ['Food Distribution', 'Furniture Delivery', 'Driver'], sessions: 20 },
    { id: 'vol-003', hours: 124, cats: ['Sewing Group', 'Community Craft Preparation', 'Self Care'], sessions: 19 },
    { id: 'vol-004', hours: 120, cats: ['Homework Help', 'Summer Reading', 'Computer Class'], sessions: 18 },
    { id: 'vol-005', hours: 96, cats: ['WFD', 'Professional/Career Assistance', 'IT Support'], sessions: 16 },
    { id: 'vol-006', hours: 88, cats: ['Grant Writing Assistance', 'Office Administrator'], sessions: 14 },
    { id: 'vol-007', hours: 84, cats: ['Driver', 'Furniture Delivery', 'Food Distribution'], sessions: 14 },
    { id: 'vol-008', hours: 52, cats: ['Office Administrator', 'General Help'], sessions: 11 },
    { id: 'vol-009', hours: 42, cats: ['Driving practice', 'Driver'], sessions: 10 },
  ];
  // Remove unused variable warning by using only finalCommitted
  void committedTargets;
  void balancedTargets;

  for (const plan of finalCommitted) {
    const vol = activeVols.find((v) => v.id === plan.id);
    if (!vol) continue;
    let remaining = plan.hours;
    for (let s = 0; s < plan.sessions; s++) {
      const month = Math.min(12, Math.max(1, Math.floor((s / plan.sessions) * 12) + 1));
      const day = Math.min(month === 12 ? 19 : 26, Math.max(2, ((s * 7 + 3) % 25) + 1));
      const rawHrs = s === plan.sessions - 1 ? remaining : Math.max(2, Math.round((remaining / (plan.sessions - s)) * 2) / 2);
      remaining = Math.max(0, Math.round((remaining - rawHrs) * 100) / 100);
      const cat = plan.cats[s % plan.cats.length];

      entries.push({
        id: `ent-${String(seq++).padStart(4, '0')}`,
        date: `2026-${pad(month)}-${pad(day)}`,
        volunteerId: vol.id,
        volunteerName: vol.fullName,
        category: cat,
        hours: rawHrs,
        status: month === 12 && day >= 16 ? 'Pending Review' : 'Verified',
        notes: `${cat} session coordination and neighbor support.`,
        loggedBy: vol.fullName,
      });
    }
  }

  // 2) Ensure every single one of the remaining 109 active volunteers has at least one 2026 entry
  // and every single one of the 22 categories is represented cleanly!
  const dropInVols = activeVols.filter((v) => !finalCommitted.some((c) => c.id === v.id));
  dropInVols.forEach((vol, idx) => {
    const month = (idx % 12) + 1;
    const day = Math.min(month === 12 ? 18 : 26, ((idx * 5) % 25) + 2);
    const cat = vol.preferredCategories[0] ?? VOLUNTEER_CATEGORIES[idx % VOLUNTEER_CATEGORIES.length];
    const hrsChoices = [1.5, 2, 2.5, 3, 4];
    const hrs = hrsChoices[idx % hrsChoices.length];

    entries.push({
      id: `ent-${String(seq++).padStart(4, '0')}`,
      date: `2026-${pad(month)}-${pad(day)}`,
      volunteerId: vol.id,
      volunteerName: vol.fullName,
      category: cat,
      hours: hrs,
      status: month === 12 && day >= 15 ? 'Pending Review' : 'Verified',
      notes: `Attended ${cat} activity at RIC Columbus.`,
      loggedBy: idx % 2 === 0 ? 'Rachel Kim (Coordinator)' : vol.fullName,
    });

    // Give ~18 drop-ins a 2nd session for richer monthly distribution & category depth
    if (idx % 6 === 0 && rand() > 0.1) {
      const m2 = ((month + 4) % 12) + 1;
      const d2 = Math.min(m2 === 12 ? 17 : 25, ((idx * 3) % 24) + 2);
      const cat2 = vol.preferredCategories[1] ?? VOLUNTEER_CATEGORIES[(idx + 7) % VOLUNTEER_CATEGORIES.length];
      entries.push({
        id: `ent-${String(seq++).padStart(4, '0')}`,
        date: `2026-${pad(m2)}-${pad(d2)}`,
        volunteerId: vol.id,
        volunteerName: vol.fullName,
        category: cat2,
        hours: 2,
        status: m2 === 12 && d2 >= 15 ? 'Pending Review' : 'Verified',
        notes: `Follow-up volunteer support for ${cat2}.`,
        loggedBy: 'Rachel Kim (Coordinator)',
      });
    }
  });

  // Sort newest first
  return entries.sort((a, b) => b.date.localeCompare(a.date));
}

const INITIAL_SHIFTS: UpcomingShift[] = [
  {
    id: 'shift-01',
    title: 'Saturday Morning Food Pantry Distribution',
    category: 'Food Distribution',
    date: '2026-12-26',
    timeRange: '8:30 AM – 11:30 AM',
    location: 'Main Pantry Hall, West Broad St',
    leadName: 'David Kowalski',
    spotsTotal: 12,
    rsvpVolunteerIds: ['vol-002', 'vol-007', 'vol-011', 'vol-015', 'vol-021'],
    description: 'Sort fresh produce, assemble family boxes, and welcome neighbors with warm hospitality.',
  },
  {
    id: 'shift-02',
    title: 'English Conversation Table & Tea',
    category: 'Conversation Partner',
    date: '2026-12-29',
    timeRange: '5:30 PM – 7:00 PM',
    location: 'Riverview Community Room A',
    leadName: 'Amina Hassan',
    spotsTotal: 10,
    rsvpVolunteerIds: ['vol-001', 'vol-014', 'vol-023'],
    description: 'Pair with adult learners for relaxed everyday English conversation and cultural exchange.',
  },
  {
    id: 'shift-03',
    title: 'Community Sewing & Craft Circle',
    category: 'Sewing Group',
    date: '2027-01-04',
    timeRange: '1:00 PM – 3:30 PM',
    location: 'Workshop Studio B',
    leadName: 'Sofia Morales',
    spotsTotal: 8,
    rsvpVolunteerIds: ['vol-003', 'vol-018', 'vol-029', 'vol-033'],
    description: 'Assist with sewing machine prep, fabric organization, and collaborative community crafts.',
  },
  {
    id: 'shift-04',
    title: 'Citizenship Interview Practice',
    category: 'Citizenship',
    date: '2027-01-06',
    timeRange: '6:00 PM – 7:45 PM',
    location: 'Study Room 2',
    leadName: 'Amina Hassan',
    spotsTotal: 6,
    rsvpVolunteerIds: ['vol-001', 'vol-012'],
    description: 'Guide applicants through civics questions and mock naturalization interviews one-on-one.',
  },
  {
    id: 'shift-05',
    title: 'Youth Homework & Reading Hour',
    category: 'Homework Help',
    date: '2027-01-08',
    timeRange: '4:00 PM – 5:30 PM',
    location: 'Learning Commons',
    leadName: 'Priya Patel',
    spotsTotal: 10,
    rsvpVolunteerIds: ['vol-004', 'vol-019', 'vol-026'],
    description: 'Support elementary and middle school students with math, reading fluency, and study habits.',
  },
  {
    id: 'shift-06',
    title: 'Workforce Readiness & Resume Clinic',
    category: 'WFD',
    date: '2027-01-12',
    timeRange: '10:00 AM – 12:30 PM',
    location: 'Computer Lab',
    leadName: 'Samuel Okafor',
    spotsTotal: 8,
    rsvpVolunteerIds: ['vol-005', 'vol-030'],
    description: 'Help job seekers format resumes, complete online applications, and practice interview skills.',
  },
];

const INITIAL_SURVEYS: OutcomeSurveySummary[] = [
  {
    id: 'srv-2026',
    periodLabel: 'FY 2026 Annual Volunteer Survey',
    dateCollected: '2026-11-30',
    responsesCount: 68,
    belongingPct: 91,
    culturalAppreciationPct: 94,
    reducedIsolationPct: 84,
    leadershipSatisfactionPct: 88,
    qualitativeHighlight: '“Volunteering at Riverview gave me a real neighborhood community after retiring — practicing English with newcomers is the highlight of my week.”',
  },
  {
    id: 'srv-2025',
    periodLabel: 'FY 2025 Annual Volunteer Survey',
    dateCollected: '2025-11-28',
    responsesCount: 54,
    belongingPct: 87,
    culturalAppreciationPct: 90,
    reducedIsolationPct: 79,
    leadershipSatisfactionPct: 82,
    qualitativeHighlight: '“Leading the sewing group taught me as much from our refugee neighbors as I could ever teach them.”',
  },
];

const INITIAL_GRANTS: GrantRecord[] = [
  {
    id: 'gr-01',
    grantName: 'New Neighbor Integration & Belonging Grant',
    funder: 'The Columbus Foundation',
    reportingPeriod: 'Jan 2026 – Dec 2026',
    nextReportDue: '2027-01-31',
    awardAmount: 45000,
    requiredMetricType: 'uniqueVolunteers',
    targetValue: 150,
    status: 'Needs Attention',
    deliverableSummary: 'Engage 150 unique community volunteers in at least one direct cultural connection or neighbor-support activity.',
    ownerName: 'Rachel Kim',
  },
  {
    id: 'gr-02',
    grantName: 'Community Service Hours & Match Award',
    funder: 'Ohio Civic Engagement Initiative',
    reportingPeriod: 'Jan 2026 – Dec 2026',
    nextReportDue: '2027-01-15',
    awardAmount: 30000,
    requiredMetricType: 'totalHours',
    targetValue: 1000,
    status: 'On Track',
    deliverableSummary: 'Document 1,000 verified annual volunteer hours across core programs via the daily attendance log.',
    ownerName: 'Elena Vance',
  },
  {
    id: 'gr-03',
    grantName: 'Sustained Volunteer Retention Fellowship',
    funder: 'Franklin County Community Fund',
    reportingPeriod: 'Multi-Year (2024 – 2026)',
    nextReportDue: '2027-02-28',
    awardAmount: 25000,
    requiredMetricType: 'retainedTwoYears',
    targetValue: 75,
    status: 'Needs Attention',
    deliverableSummary: 'Retain 75 returning volunteers who serve at least once annually across 2 consecutive program years.',
    ownerName: 'Rachel Kim',
  },
  {
    id: 'gr-04',
    grantName: 'Three-Year Steward Cohort Grant',
    funder: 'Mid-Ohio Philanthropic Partners',
    reportingPeriod: 'Multi-Year (2024 – 2026)',
    nextReportDue: '2027-03-15',
    awardAmount: 18000,
    requiredMetricType: 'retainedThreeYears',
    targetValue: 30,
    status: 'Report Due Soon',
    deliverableSummary: 'Maintain 30 long-term volunteers serving at least once per year for 3 consecutive years.',
    ownerName: 'Elena Vance',
  },
  {
    id: 'gr-05',
    grantName: 'Neighborhood Leadership Capacity Award',
    funder: 'United Way of Central Ohio',
    reportingPeriod: 'Jan 2026 – Dec 2026',
    nextReportDue: '2027-01-20',
    awardAmount: 22000,
    requiredMetricType: 'programLeads',
    targetValue: 5,
    status: 'On Track',
    deliverableSummary: 'Empower 5 volunteer Program Leads coordinating ongoing services, alongside 7 scheduled weekly/monthly stewards.',
    ownerName: 'Elena Vance',
  },
  {
    id: 'gr-06',
    grantName: 'High-Commitment Impact Scholars Fund',
    funder: 'Central Ohio Immigrant Support Trust',
    reportingPeriod: 'Jan 2026 – Dec 2026',
    nextReportDue: '2027-02-10',
    awardAmount: 15000,
    requiredMetricType: 'highCommitment120Hrs',
    targetValue: 10,
    status: 'Needs Attention',
    deliverableSummary: 'Cultivate 10 dedicated individuals contributing 120+ volunteer hours annually toward mission-critical programs.',
    ownerName: 'Rachel Kim',
  },
];

const INITIAL_ACCOUNTS: StaffAccount[] = [
  {
    id: 'acc-admin',
    name: 'Elena Vance',
    email: 'elena.vance@riccolumbus.org',
    title: 'Executive Director',
    role: UserRole.ADMIN,
    managedCategories: [...VOLUNTEER_CATEGORIES],
  },
  {
    id: 'acc-coord',
    name: 'Rachel Kim',
    email: 'rachel.kim@riccolumbus.org',
    title: 'Volunteer Coordinator',
    role: UserRole.COORDINATOR,
    managedCategories: [...VOLUNTEER_CATEGORIES],
  },
  {
    id: 'acc-lead',
    name: 'Amina Hassan',
    email: 'amina.hassan@example.org',
    title: 'Program Lead — Conversation & Citizenship',
    role: UserRole.PROGRAM_LEAD,
    linkedVolunteerId: 'vol-001',
    managedCategories: ['Conversation Partner', 'Citizenship', 'Interpreter/Translator'],
  },
  {
    id: 'acc-vol',
    name: 'Hannah Chen',
    email: 'hannah.chen@example.org',
    title: 'Active Volunteer',
    role: UserRole.VOLUNTEER,
    linkedVolunteerId: 'vol-008',
    managedCategories: [],
  },
];

export function createInitialState(): AppState {
  const volunteers = buildVolunteers();
  const entries = buildEntries(volunteers);
  return {
    volunteers,
    entries,
    shifts: INITIAL_SHIFTS,
    surveys: INITIAL_SURVEYS,
    grants: INITIAL_GRANTS,
    targets: {
      uniqueVolunteers: 150,
      totalHours: 1000,
      retainedTwoYears: 75,
      retainedThreeYears: 30,
      scheduledRegulars: 7,
      programLeads: 5,
      highCommitment120Hrs: 10,
      reportingYear: 2026,
      volunteerHourValueRate: 33.49, // Independent Sector national benchmark value
    },
    accounts: INITIAL_ACCOUNTS,
    currentAccountId: 'acc-admin', // Default into internal Admin view so staff sees full KPI & grant dashboard immediately
  };
}
