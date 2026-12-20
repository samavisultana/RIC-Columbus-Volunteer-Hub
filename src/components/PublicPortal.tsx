import { useState } from 'react';
import { Check, ArrowRight, Calendar, MapPin, Clock, Users } from 'lucide-react';
import {
  ScheduleCommitment,
  UpcomingShift,
  VOLUNTEER_CATEGORIES,
  VolunteerCategory,
  VolunteerRecord,
  getCategoryGroup,
} from '../types/ric';

const HERO_IMG = '/src/assets/images/ric_hero_community_1797780803647.jpg';
const PANTRY_IMG = '/src/assets/images/ric_food_distribution_1797780802734.jpg';
const SEWING_IMG = '/src/assets/images/ric_sewing_circle_1797780802464.jpg';

interface PublicPortalProps {
  shifts: UpcomingShift[];
  currentVolunteerId?: string;
  onEnterWorkspace: () => void;
  onSubmitSignUp: (payload: Omit<VolunteerRecord, 'id' | 'status' | 'joinDate' | 'activeYears' | 'isProgramLead' | 'ledCategories'>) => void;
  onToggleRsvp: (shiftId: string) => void;
}

const PROGRAM_GROUPS = [
  'All',
  'Education & Empowerment',
  'Neighbor Support & Access',
  'Culture & Connection',
  'Operations & Internships',
] as const;

export function PublicPortal({
  shifts,
  currentVolunteerId,
  onEnterWorkspace,
  onSubmitSignUp,
  onToggleRsvp,
}: PublicPortalProps) {
  const [groupFilter, setGroupFilter] = useState<(typeof PROGRAM_GROUPS)[number]>('All');

  // Sign-up form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [languages, setLanguages] = useState('');
  const [scheduleCommitment, setScheduleCommitment] = useState<ScheduleCommitment>('Drop-in / Flexible');
  const [selectedCategories, setSelectedCategories] = useState<VolunteerCategory[]>(['Conversation Partner']);
  const [availabilityNotes, setAvailabilityNotes] = useState('');
  const [leadershipInterest, setLeadershipInterest] = useState(false);
  const [motivation, setMotivation] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [submittedName, setSubmittedName] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});

  const visibleCategories = VOLUNTEER_CATEGORIES.filter(
    (cat) => groupFilter === 'All' || getCategoryGroup(cat) === groupFilter
  );

  function toggleCategory(cat: VolunteerCategory) {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!fullName.trim() || !email.trim()) {
      setFormError('Please provide your full name and email address.');
      return;
    }
    if (selectedCategories.length === 0) {
      setFormError('Please select at least one volunteer category.');
      return;
    }

    onSubmitSignUp({
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim() || 'Not provided',
      languages: languages.trim() || 'English',
      scheduleCommitment,
      preferredCategories: selectedCategories,
      availabilityNotes: availabilityNotes.trim() || 'Flexible',
      leadershipInterest,
      motivation: motivation.trim(),
      emergencyContact: emergencyContact.trim() || undefined,
    });

    setSubmittedName(fullName.trim());
    setFullName('');
    setEmail('');
    setPhone('');
    setLanguages('');
    setAvailabilityNotes('');
    setMotivation('');
    setEmergencyContact('');
    setLeadershipInterest(false);
    setSelectedCategories(['Conversation Partner']);
  }

  return (
    <div className="min-h-screen bg-[#F7F9FB] text-[#152536]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#F7F9FB]/95 backdrop-blur-sm border-b border-[#DCE3E8]">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a href="#top" className="font-serif text-lg font-semibold tracking-tight text-[#152536] whitespace-nowrap shrink-0">
            Riverview International Center
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4E6070]">
            <a href="#mission" className="hover:text-[#152536] transition-colors whitespace-nowrap shrink-0">Mission</a>
            <a href="#programs" className="hover:text-[#152536] transition-colors whitespace-nowrap shrink-0">Programs</a>
            <a href="#shifts" className="hover:text-[#152536] transition-colors whitespace-nowrap shrink-0">Upcoming Shifts</a>
            <a href="#signup" className="hover:text-[#152536] transition-colors whitespace-nowrap shrink-0">Volunteer Sign Up</a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onEnterWorkspace}
              className="px-4 py-2 text-sm font-medium text-white bg-[#1B3B5A] hover:bg-[#132B42] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Staff &amp; Member Portal
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Split */}
        <section className="max-w-7xl mx-auto px-6 pt-12 pb-16 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium tracking-wide text-[#4E6070] mb-4">
                Columbus, Ohio · West Side Community Center
              </p>
              <h1 className="font-serif text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.1] font-medium text-[#152536] tracking-tight mb-6">
                Build real belonging with immigrant and refugee neighbors.
              </h1>
              <p className="text-base lg:text-lg leading-relaxed text-[#4E6070] max-w-xl mb-8">
                Riverview International Center connects neighbors across cultures through English conversation, food access, youth tutoring, citizenship prep, sewing circles, and leadership opportunities. Give an hour a week or join a monthly project.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <a
                  href="#signup"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#B84D0D] hover:bg-[#9A3F0A] rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  Apply to Volunteer
                  <ArrowRight className="w-4 h-4" />
                </a>
                <a
                  href="#shifts"
                  className="inline-flex items-center px-5 py-2.5 text-sm font-medium text-[#152536] border border-[#DCE3E8] bg-white hover:bg-[#EFF3F6] rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  Browse Open Shifts
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-72 sm:h-96 lg:h-full min-h-[340px] w-full rounded-lg overflow-hidden border border-[#DCE3E8] bg-[#EDF2F7]">
                {!imgFailed.hero ? (
                  <img
                    src={HERO_IMG}
                    alt="Volunteers and neighbors laughing around a bright table during English conversation practice"
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed((p) => ({ ...p, hero: true }))}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center p-8 text-center text-[#1B3B5A]">
                    <div>
                      <Users className="w-10 h-10 mx-auto mb-3 opacity-70" />
                      <p className="font-serif text-xl">English Conversation &amp; Cultural Exchange</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Full-width Operational & Annual Mission Strip */}
          <div className="mt-12 pt-8 border-t border-[#DCE3E8] grid grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <p className="font-mono text-2xl lg:text-3xl font-medium text-[#152536] tabular-nums">150</p>
              <p className="text-sm text-[#4E6070] mt-1">Annual unique volunteer goal</p>
            </div>
            <div>
              <p className="font-mono text-2xl lg:text-3xl font-medium text-[#152536] tabular-nums">1,000 hrs</p>
              <p className="text-sm text-[#4E6070] mt-1">Shared annual service target</p>
            </div>
            <div>
              <p className="font-mono text-2xl lg:text-3xl font-medium text-[#152536] tabular-nums">22</p>
              <p className="text-sm text-[#4E6070] mt-1">Ways to serve and lead</p>
            </div>
            <div>
              <p className="font-mono text-2xl lg:text-3xl font-medium text-[#152536] tabular-nums">3 yrs</p>
              <p className="text-sm text-[#4E6070] mt-1">Long-term retention pathway</p>
            </div>
          </div>
        </section>

        {/* Mission & Stories */}
        <section id="mission" className="border-t border-[#DCE3E8] bg-white py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-medium text-[#4E6070] mb-3">Why Volunteer at Riverview</p>
              <h2 className="font-serif text-3xl lg:text-4xl font-medium text-[#152536] leading-tight">
                Meaningful service that counters isolation and builds lasting community.
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-stretch">
              <article className="flex flex-col border border-[#DCE3E8] rounded-lg overflow-hidden bg-[#F7F9FB]">
                <div className="aspect-[4/3] w-full bg-[#EFF3F6] overflow-hidden">
                  {!imgFailed.pantry ? (
                    <img
                      src={PANTRY_IMG}
                      alt="Volunteers sorting fresh produce boxes for neighborhood food distribution"
                      referrerPolicy="no-referrer"
                      onError={() => setImgFailed((p) => ({ ...p, pantry: true }))}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#4E6070] font-serif text-lg">
                      Food Distribution &amp; Neighbor Support
                    </div>
                  )}
                </div>
                <div className="p-6 lg:p-8 flex-1 flex flex-col">
                  <p className="text-xs text-[#4E6070] mb-2">Neighbor Support · Weekly Operations</p>
                  <h3 className="font-serif text-xl font-medium text-[#152536] mb-2">
                    Practical Welcome &amp; Family Stability
                  </h3>
                  <p className="text-sm leading-relaxed text-[#4E6070]">
                    From Saturday food pantry boxes and furniture deliveries to driving practice and career coaching, volunteers turn everyday reliability into dignity and connection.
                  </p>
                </div>
              </article>

              <article className="flex flex-col border border-[#DCE3E8] rounded-lg overflow-hidden bg-[#F7F9FB]">
                <div className="aspect-[4/3] w-full bg-[#EFF3F6] overflow-hidden">
                  {!imgFailed.sewing ? (
                    <img
                      src={SEWING_IMG}
                      alt="Diverse women collaborating around sewing machines with colorful folded fabrics"
                      referrerPolicy="no-referrer"
                      onError={() => setImgFailed((p) => ({ ...p, sewing: true }))}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#4E6070] font-serif text-lg">
                      Sewing Group &amp; Cultural Crafts
                    </div>
                  )}
                </div>
                <div className="p-6 lg:p-8 flex-1 flex flex-col">
                  <p className="text-xs text-[#4E6070] mb-2">Culture &amp; Connection · Shared Leadership</p>
                  <h3 className="font-serif text-xl font-medium text-[#152536] mb-2">
                    Mutual Learning &amp; Leadership Growth
                  </h3>
                  <p className="text-sm leading-relaxed text-[#4E6070]">
                    Volunteers discover deep cultural appreciation through the Sewing Group, Community Craft Preparation, and Conversation Tables — and grow into scheduled Program Leads.
                  </p>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* All 22 Volunteer Categories */}
        <section id="programs" className="max-w-7xl mx-auto px-6 py-16 lg:py-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-xs font-medium text-[#4E6070] mb-2">Service Directory</p>
              <h2 className="font-serif text-3xl font-medium text-[#152536]">
                All 22 Volunteer Categories
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFF3F6] rounded-md border border-[#DCE3E8]">
              {PROGRAM_GROUPS.map((grp) => (
                <button
                  key={grp}
                  type="button"
                  onClick={() => setGroupFilter(grp)}
                  className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    groupFilter === grp
                      ? 'bg-white text-[#152536] shadow-xs'
                      : 'text-[#4E6070] hover:text-[#152536]'
                  }`}
                >
                  {grp === 'All' ? 'All Categories (22)' : grp}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-0 border-t border-[#DCE3E8]">
            {visibleCategories.map((cat) => {
              const isSelected = selectedCategories.includes(cat);
              return (
                <div
                  key={cat}
                  className="py-4 border-b border-[#DCE3E8] flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#152536] truncate">{cat}</p>
                    <p className="text-xs text-[#667887]">{getCategoryGroup(cat)}</p>
                  </div>
                  <a
                    href="#signup"
                    onClick={() => {
                      if (!isSelected) toggleCategory(cat);
                    }}
                    className="text-xs font-medium text-[#1B3B5A] hover:underline whitespace-nowrap shrink-0"
                  >
                    {isSelected ? 'Selected' : 'Select'}
                  </a>
                </div>
              );
            })}
          </div>
        </section>

        {/* Upcoming Shifts */}
        <section id="shifts" className="border-t border-[#DCE3E8] bg-white py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl mb-10">
              <p className="text-xs font-medium text-[#4E6070] mb-2">Open Opportunities</p>
              <h2 className="font-serif text-3xl font-medium text-[#152536]">
                Upcoming Volunteer Shifts
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {shifts.map((shift) => {
                const isRsvped = currentVolunteerId ? shift.rsvpVolunteerIds.includes(currentVolunteerId) : false;
                const spotsLeft = Math.max(0, shift.spotsTotal - shift.rsvpVolunteerIds.length);
                return (
                  <article
                    key={shift.id}
                    className="p-6 bg-[#F7F9FB] border border-[#DCE3E8] rounded-lg flex flex-col justify-between"
                  >
                    <div>
                      <p className="text-xs text-[#4E6070] mb-2">
                        {shift.category} · Lead: {shift.leadName}
                      </p>
                      <h3 className="font-serif text-lg font-medium text-[#152536] mb-2">
                        {shift.title}
                      </h3>
                      <p className="text-sm text-[#4E6070] leading-relaxed mb-4">
                        {shift.description}
                      </p>
                      <div className="space-y-1.5 text-xs text-[#4E6070] mb-5">
                        <p className="flex items-center gap-2">
                          <Calendar className="w-3.5 h-3.5 text-[#667887] shrink-0" />
                          <span className="font-mono tabular-nums">{shift.date}</span>
                        </p>
                        <p className="flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-[#667887] shrink-0" />
                          <span>{shift.timeRange}</span>
                        </p>
                        <p className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-[#667887] shrink-0" />
                          <span>{shift.location}</span>
                        </p>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-[#DCE3E8] flex items-center justify-between gap-3">
                      <span className="text-xs text-[#4E6070] font-mono tabular-nums">
                        {spotsLeft} of {shift.spotsTotal} open
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleRsvp(shift.id)}
                        disabled={!isRsvped && spotsLeft === 0}
                        className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                          isRsvped
                            ? 'bg-[#EDF2F7] text-[#1B3B5A] border border-[#1B3B5A]/30 hover:bg-[#DEE7F0]'
                            : 'bg-[#1B3B5A] text-white hover:bg-[#132B42]'
                        }`}
                      >
                        {isRsvped ? 'Confirmed · Cancel' : spotsLeft === 0 ? 'Waitlist Full' : 'RSVP for Shift'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Sign-Up Form */}
        <section id="signup" className="max-w-7xl mx-auto px-6 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-4">
              <p className="text-xs font-medium text-[#4E6070] mb-2">Join Our Community</p>
              <h2 className="font-serif text-3xl font-medium text-[#152536] mb-4">
                Volunteer Sign-Up Form
              </h2>
              <p className="text-sm leading-relaxed text-[#4E6070] mb-6">
                New applications appear directly in the RIC Coordinator review queue. Tell us how you would like to contribute, whether you are seeking a flexible drop-in visit, a recurring monthly/weekly schedule, or a future Program Lead role.
              </p>
              <div className="pt-6 border-t border-[#DCE3E8] space-y-3 text-sm text-[#4E6070]">
                <p><strong className="font-medium text-[#152536]">1. Submit Interest:</strong> Select one or more of our 22 service categories.</p>
                <p><strong className="font-medium text-[#152536]">2. Brief Welcome Call:</strong> A Coordinator reviews your availability and skills.</p>
                <p><strong className="font-medium text-[#152536]">3. Start Serving:</strong> Attendance and hours are tracked toward annual impact goals.</p>
              </div>
            </div>

            <div className="lg:col-span-8">
              <div className="bg-white border border-[#DCE3E8] rounded-lg p-6 lg:p-8">
                {submittedName ? (
                  <div className="py-10 text-center max-w-md mx-auto">
                    <div className="w-11 h-11 rounded-full bg-[#EDF2F7] text-[#1B3B5A] flex items-center justify-center mx-auto mb-4">
                      <Check className="w-5 h-5" />
                    </div>
                    <h3 className="font-serif text-2xl font-medium text-[#152536] mb-2">
                      Thank you, {submittedName}.
                    </h3>
                    <p className="text-sm text-[#4E6070] mb-6 leading-relaxed">
                      Your volunteer sign-up has been recorded and queued for review in the internal Coordinator workspace. You can open the portal now to inspect it in the Sign-Up Queue.
                    </p>
                    <div className="flex items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => setSubmittedName(null)}
                        className="px-4 py-2 text-sm font-medium border border-[#DCE3E8] rounded-md hover:bg-[#EFF3F6] transition-colors cursor-pointer"
                      >
                        Submit Another
                      </button>
                      <button
                        type="button"
                        onClick={onEnterWorkspace}
                        className="px-4 py-2 text-sm font-medium text-white bg-[#1B3B5A] hover:bg-[#132B42] rounded-md transition-colors cursor-pointer"
                      >
                        Open Staff Portal
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div>
                        <label htmlFor="su-name" className="block text-xs font-medium text-[#152536] mb-1.5">
                          Full Name *
                        </label>
                        <input
                          id="su-name"
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="e.g., Jordan Alvarez"
                          className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1B3B5A]/30 focus:border-[#1B3B5A]"
                        />
                      </div>
                      <div>
                        <label htmlFor="su-email" className="block text-xs font-medium text-[#152536] mb-1.5">
                          Email Address *
                        </label>
                        <input
                          id="su-email"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="name@example.org"
                          className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1B3B5A]/30 focus:border-[#1B3B5A]"
                        />
                      </div>
                      <div>
                        <label htmlFor="su-phone" className="block text-xs font-medium text-[#152536] mb-1.5">
                          Phone Number
                        </label>
                        <input
                          id="su-phone"
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="(614) 555-0100"
                          className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1B3B5A]/30 focus:border-[#1B3B5A]"
                        />
                      </div>
                      <div>
                        <label htmlFor="su-languages" className="block text-xs font-medium text-[#152536] mb-1.5">
                          Languages Spoken
                        </label>
                        <input
                          id="su-languages"
                          type="text"
                          value={languages}
                          onChange={(e) => setLanguages(e.target.value)}
                          placeholder="English, Spanish, Arabic, Somali..."
                          className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1B3B5A]/30 focus:border-[#1B3B5A]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#152536] mb-2">
                        Preferred Volunteer Categories * ({selectedCategories.length} selected)
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                        {VOLUNTEER_CATEGORIES.map((cat) => {
                          const active = selectedCategories.includes(cat);
                          return (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => toggleCategory(cat)}
                              className={`px-3 py-2 text-left text-xs rounded-md border transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                                active
                                  ? 'bg-[#EDF2F7] border-[#1B3B5A] text-[#1B3B5A] font-medium'
                                  : 'bg-[#F7F9FB] border-[#DCE3E8] text-[#4E6070] hover:text-[#152536]'
                              }`}
                            >
                              <span className="truncate">{cat}</span>
                              {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div>
                        <label htmlFor="su-schedule" className="block text-xs font-medium text-[#152536] mb-1.5">
                          Schedule Preference
                        </label>
                        <select
                          id="su-schedule"
                          value={scheduleCommitment}
                          onChange={(e) => setScheduleCommitment(e.target.value as ScheduleCommitment)}
                          className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1B3B5A]/30 focus:border-[#1B3B5A]"
                        >
                          <option value="Drop-in / Flexible">Drop-in / Flexible</option>
                          <option value="Monthly Scheduled">Monthly Scheduled</option>
                          <option value="Weekly Scheduled">Weekly Scheduled</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor="su-avail" className="block text-xs font-medium text-[#152536] mb-1.5">
                          Availability Notes
                        </label>
                        <input
                          id="su-avail"
                          type="text"
                          value={availabilityNotes}
                          onChange={(e) => setAvailabilityNotes(e.target.value)}
                          placeholder="e.g., Saturday mornings, Wed evenings"
                          className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1B3B5A]/30 focus:border-[#1B3B5A]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div>
                        <label htmlFor="su-em" className="block text-xs font-medium text-[#152536] mb-1.5">
                          Emergency Contact (optional)
                        </label>
                        <input
                          id="su-em"
                          type="text"
                          value={emergencyContact}
                          onChange={(e) => setEmergencyContact(e.target.value)}
                          placeholder="Name & phone number"
                          className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1B3B5A]/30 focus:border-[#1B3B5A]"
                        />
                      </div>
                      <div className="flex items-end pb-1.5">
                        <label className="flex items-start gap-2.5 text-sm text-[#152536] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={leadershipInterest}
                            onChange={(e) => setLeadershipInterest(e.target.checked)}
                            className="mt-0.5 rounded border-[#DCE3E8] text-[#1B3B5A] focus:ring-[#1B3B5A]"
                          />
                          <span>
                            Interested in future <strong className="font-medium">Program Lead</strong> or project coordination opportunities
                          </span>
                        </label>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="su-motivation" className="block text-xs font-medium text-[#152536] mb-1.5">
                        What draws you to Riverview International Center?
                      </label>
                      <textarea
                        id="su-motivation"
                        rows={3}
                        value={motivation}
                        onChange={(e) => setMotivation(e.target.value)}
                        placeholder="Share skills, interests, or what you hope to learn and contribute."
                        className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1B3B5A]/30 focus:border-[#1B3B5A]"
                      />
                    </div>

                    {formError && (
                      <p className="text-sm text-[#A62626] bg-[#FCEAEA] px-3 py-2 rounded-md border border-[#A62626]/20">
                        {formError}
                      </p>
                    )}

                    <div className="flex items-center justify-between gap-4 pt-2">
                      <p className="text-xs text-[#667887]">
                        Contact details are protected by role-based access controls.
                      </p>
                      <button
                        type="submit"
                        className="px-6 py-2.5 text-sm font-medium text-white bg-[#B84D0D] hover:bg-[#9A3F0A] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Submit Volunteer Sign-Up
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#DCE3E8] bg-white">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#4E6070]">
          <p className="font-serif text-sm text-[#152536]">Riverview International Center Columbus</p>
          <p>Community Volunteer Sign-Up &amp; Outcome Tracking · Data stored locally in this browser</p>
        </div>
      </footer>
    </div>
  );
}
