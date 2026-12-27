import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import Logo from '../components/Logo';
import { useToast } from '../context/ToastContext';
import NavBar from '../layouts/NavBar';
import { contactService } from '../services/dashboardService';
import { extractErrorMessage } from '../utils/format';

const FEATURES = [
  {
    icon: 'groups',
    title: 'Employee Management',
    description:
      'Maintain complete employee records with automated IDs, status tracking, bulk CSV exports, and structured CRUD workflows.',
  },
  {
    icon: 'apartment',
    title: 'Department Management',
    description:
      'Organize teams with clear codes, locations, employee counts, reassignment workflows, and safe deletion safeguards.',
  },
  {
    icon: 'badge',
    title: 'Employee Profiles',
    description:
      'Rich individual profiles uniting personal contact details, role history, compensation, and profile photography in one place.',
  },
  {
    icon: 'insights',
    title: 'Workforce Analytics',
    description:
      'Interactive dashboards visualize department headcount, employment status distribution, and monthly hiring momentum.',
  },
  {
    icon: 'verified_user',
    title: 'Secure Authentication',
    description:
      'JWT authentication, bcrypt password hashing, password recovery tokens, and backend-enforced role-based access control.',
  },
  {
    icon: 'manage_search',
    title: 'Employee Search & Filtering',
    description:
      'Locate any team member instantly with live search by name, email, or ID alongside department, status, and sorting filters.',
  },
];

const BENEFITS = [
  {
    icon: 'layers_clear',
    title: 'Eliminate Spreadsheet Drift',
    text: 'Replace scattered CSV files and version conflicts with a single relational SQLite-backed source of truth.',
  },
  {
    icon: 'admin_panel_settings',
    title: 'Built-In Access Governance',
    text: 'Separate permissions for Administrators, HR Managers, and Employees enforced directly at the FastAPI layer.',
  },
  {
    icon: 'schedule',
    title: 'Faster HR Operations',
    text: 'Onboard new hires, update records, reassign departments, and export reports in seconds instead of hours.',
  },
  {
    icon: 'query_stats',
    title: 'Executive-Ready Clarity',
    text: 'Real-time dashboards surface active headcount, recent joins, and department statistics at a glance.',
  },
];

function DashboardPreview() {
  const bars = [
    { label: 'ENG', h: '88%', color: 'bg-plum' },
    { label: 'PRD', h: '58%', color: 'bg-champagne' },
    { label: 'HR', h: '42%', color: 'bg-plum-muted' },
    { label: 'FIN', h: '46%', color: 'bg-champagne-dark' },
    { label: 'OPS', h: '44%', color: 'bg-plum-soft' },
    { label: 'MKT', h: '52%', color: 'bg-champagne' },
  ];

  const miniEmployees = [
    { initials: 'AM', name: 'Aarav Mehta', role: 'Principal Architect', status: 'Active' },
    { initials: 'CL', name: 'Camille Laurent', role: 'VP of Product Design', status: 'Active' },
    { initials: 'LL', name: 'Lucas Lindqvist', role: 'DevOps Engineer', status: 'On Leave' },
  ];

  return (
    <div className="relative">
      <div className="absolute -inset-4 bg-gradient-to-br from-champagne/20 via-transparent to-plum-muted/15 rounded-[24px] blur-2xl pointer-events-none" />
      <div className="relative bg-white rounded-panel border border-line shadow-elevated overflow-hidden">
        {/* Mock Browser Top Bar */}
        <div className="bg-plum px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-champagne/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-white/30" />
            <span className="w-2.5 h-2.5 rounded-full bg-white/20" />
          </div>
          <span className="text-[11px] font-medium text-ivory/70 tracking-wide">
            peopleflow · executive overview
          </span>
          <span className="w-10" />
        </div>

        <div className="p-4 sm:p-5 bg-ivory-soft space-y-4">
          {/* KPI strip */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-white border border-line rounded-[10px] p-3.5">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-ink-secondary">Workforce</div>
              <div className="font-heading text-xl font-bold text-plum mt-1">36</div>
              <div className="text-[10px] text-champagne-deep font-medium mt-0.5">+5 this month</div>
            </div>
            <div className="bg-white border border-line rounded-[10px] p-3.5">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-ink-secondary">Active</div>
              <div className="font-heading text-xl font-bold text-plum mt-1">30</div>
              <div className="text-[10px] text-ink-secondary font-medium mt-0.5">83% rate</div>
            </div>
            <div className="bg-plum border border-plum rounded-[10px] p-3.5 text-white">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-ivory/70">Depts</div>
              <div className="font-heading text-xl font-bold text-champagne-light mt-1">8</div>
              <div className="text-[10px] text-ivory/70 mt-0.5">Structured</div>
            </div>
          </div>

          {/* Chart preview */}
          <div className="bg-white border border-line rounded-[10px] p-4">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-semibold text-plum font-heading">Department Headcount</span>
              <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-champagne-tint text-champagne-deep font-semibold">
                Live Sync
              </span>
            </div>
            <div className="flex items-end justify-between gap-2.5 h-28 px-1">
              {bars.map((b) => (
                <div key={b.label} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                  <div className={`w-full max-w-[34px] rounded-t-[6px] ${b.color}`} style={{ height: b.h }} />
                  <span className="text-[10px] font-medium text-ink-secondary">{b.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Mini Directory */}
          <div className="bg-white border border-line rounded-[10px] divide-y divide-line overflow-hidden">
            {miniEmployees.map((emp) => (
              <div key={emp.name} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-full bg-plum-tint text-plum-muted text-[11px] font-heading font-bold flex items-center justify-center shrink-0">
                    {emp.initials}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-plum truncate">{emp.name}</div>
                    <div className="text-[10px] text-ink-secondary truncate">{emp.role}</div>
                  </div>
                </div>
                <span
                  className={`text-[10px] font-medium px-2 py-0.5 rounded-full border shrink-0 ${
                    emp.status === 'Active'
                      ? 'bg-champagne-tint text-champagne-deep border-champagne-light'
                      : 'bg-plum-tint text-plum-muted border-plum-border'
                  }`}
                >
                  {emp.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  const { showToast } = useToast();
  const [contactSubmitted, setContactSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: { full_name: '', email: '', subject: '', message: '' },
  });

  const onContactSubmit = async (values) => {
    try {
      await contactService.submit(values);
      setContactSubmitted(true);
      reset();
      showToast('Thank you! Your message has been delivered to our team.');
    } catch (error) {
      showToast(extractErrorMessage(error, 'Failed to submit inquiry. Please check the form.'), 'error');
    }
  };

  return (
    <div className="min-h-screen bg-ivory text-ink flex flex-col">
      <NavBar />

      {/* HERO */}
      <section id="home" className="relative overflow-hidden border-b border-line bg-gradient-to-b from-white via-white to-ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 lg:py-14 grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-6 space-y-4">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-champagne-tint border border-champagne-light text-xs font-semibold text-champagne-deep tracking-wide">
              <span className="w-1.5 h-1.5 rounded-full bg-champagne" />
              Enterprise Employee Management Platform
            </span>

            <h1 className="font-heading text-3xl sm:text-5xl xl:text-[50px] font-extrabold text-plum leading-[1.1] tracking-tight">
              Smarter Employee Management.{' '}
              <span className="text-champagne">Better Workplaces.</span>
            </h1>

            <p className="text-sm sm:text-base text-ink-secondary leading-relaxed max-w-xl">
              Manage your workforce effortlessly with a centralized employee management platform designed for modern organizations.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to="/register" className="pf-btn-primary px-6 py-2.5 text-sm">
                Get Started
                <span className="material-icons text-[18px]">arrow_forward</span>
              </Link>
              <a
                href="#features"
                className="pf-btn-secondary px-6 py-2.5 text-sm"
              >
                <span className="material-icons-outlined text-[18px]">explore</span>
                Explore Features
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-2 text-xs font-medium text-ink-secondary">
              <span className="inline-flex items-center gap-1.5">
                <span className="material-icons text-[16px] text-champagne">check_circle</span>
                Role-Based Access Control
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="material-icons text-[16px] text-champagne">check_circle</span>
                Real-Time Analytics
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="material-icons text-[16px] text-champagne">check_circle</span>
                FastAPI & SQLite Persistence
              </span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <DashboardPreview />
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="py-12 sm:py-14 bg-ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-8">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-champagne">Core Capabilities</p>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-plum mt-1.5">
              Everything required to orchestrate your workforce
            </h2>
            <p className="text-sm text-ink-secondary mt-2 leading-relaxed">
              Designed with disciplined architecture and an editorial interface so HR managers, executives, and employees can work without friction.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="pf-card p-5 transition-all duration-200 hover:shadow-elevated hover:-translate-y-0.5 hover:border-champagne-light group"
              >
                <div className="w-10 h-10 rounded-[10px] bg-champagne-tint border border-champagne-light/70 flex items-center justify-center text-champagne mb-3.5 group-hover:bg-champagne group-hover:text-white transition-colors duration-200">
                  <span className="material-icons-outlined text-[21px]">{feature.icon}</span>
                </div>
                <h3 className="font-heading text-base font-bold text-plum">{feature.title}</h3>
                <p className="text-sm text-ink-secondary leading-relaxed mt-1.5">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ABOUT US */}
      <section id="about" className="py-12 sm:py-14 bg-white border-y border-line">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-3.5">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-champagne">About PeopleFlow</p>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-plum leading-tight">
              Built to bring calm precision to people operations.
            </h2>
            <p className="text-sm text-ink-secondary leading-relaxed">
              Growing organizations quickly outgrow manual spreadsheets and disconnected folders. Vital records get duplicated, department headcounts drift out of sync, and sensitive employee data lacks reliable access control.
            </p>
            <p className="text-sm text-ink-secondary leading-relaxed">
              <strong className="text-plum">Our vision</strong> is a refined, dependable HR workspace where every administrator, manager, and employee interacts with accurate, role-appropriate data — backed by clean RESTful APIs and relational integrity.
            </p>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="p-3.5 rounded-card bg-ivory-soft border border-line">
                <div className="font-heading text-xl font-bold text-plum">100%</div>
                <div className="text-xs text-ink-secondary mt-0.5">Database-backed live APIs</div>
              </div>
              <div className="p-3.5 rounded-card bg-ivory-soft border border-line">
                <div className="font-heading text-xl font-bold text-plum">3 Roles</div>
                <div className="text-xs text-ink-secondary mt-0.5">Admin, HR Manager, Employee</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
            {BENEFITS.map((b) => (
              <div key={b.title} className="p-5 rounded-card bg-ivory-soft border border-line space-y-2 hover:border-champagne-light transition-colors">
                <span className="w-9 h-9 rounded-[9px] bg-champagne-tint border border-champagne-light text-champagne inline-flex items-center justify-center">
                  <span className="material-icons-outlined text-[19px]">{b.icon}</span>
                </span>
                <h3 className="font-heading text-sm font-bold text-plum">{b.title}</h3>
                <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">{b.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CONTACT US */}
      <section id="contact" className="py-12 sm:py-14 bg-ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-champagne">Contact Us</p>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-plum">
              Let’s talk about your organization
            </h2>
            <p className="text-sm text-ink-secondary leading-relaxed">
              Have questions about deploying PeopleFlow, configuring roles, or migrating from spreadsheets? Send us a message and it will be logged directly in the PeopleFlow inquiry inbox.
            </p>

            <div className="space-y-3 pt-1">
              <div className="flex items-start gap-3.5">
                <span className="w-10 h-10 rounded-[10px] bg-white border border-line flex items-center justify-center text-champagne-dark shrink-0">
                  <span className="material-icons-outlined text-[20px]">email</span>
                </span>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">Email</div>
                  <div className="text-sm font-medium text-plum">hello@peopleflow.io</div>
                </div>
              </div>
              <div className="flex items-start gap-3.5">
                <span className="w-10 h-10 rounded-[10px] bg-white border border-line flex items-center justify-center text-champagne-dark shrink-0">
                  <span className="material-icons-outlined text-[20px]">location_on</span>
                </span>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">Headquarters</div>
                  <div className="text-sm font-medium text-plum">1 Market Street, Suite 400, San Francisco, CA</div>
                </div>
              </div>
              <div className="flex items-start gap-3.5">
                <span className="w-10 h-10 rounded-[10px] bg-white border border-line flex items-center justify-center text-champagne-dark shrink-0">
                  <span className="material-icons-outlined text-[20px]">schedule</span>
                </span>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">Support Hours</div>
                  <div className="text-sm font-medium text-plum">Mon – Fri, 9:00 AM – 6:00 PM PST</div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="pf-card p-6 sm:p-8">
              {contactSubmitted ? (
                <div className="text-center py-8 space-y-4">
                  <span className="w-14 h-14 rounded-full bg-champagne-tint border border-champagne-light text-champagne-deep inline-flex items-center justify-center">
                    <span className="material-icons text-[28px]">mark_email_read</span>
                  </span>
                  <h3 className="font-heading text-xl font-bold text-plum">Inquiry received</h3>
                  <p className="text-sm text-ink-secondary max-w-md mx-auto">
                    Your message has been saved securely in the PeopleFlow database. An administrator or HR manager can review it from the Inquiries panel.
                  </p>
                  <button
                    type="button"
                    onClick={() => setContactSubmitted(false)}
                    className="pf-btn-secondary"
                  >
                    Send another message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit(onContactSubmit)} className="space-y-4" noValidate>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="contact_name" className="pf-label">Full Name</label>
                      <input
                        id="contact_name"
                        type="text"
                        className="pf-input"
                        placeholder="Jane Doe"
                        {...register('full_name', {
                          required: 'Full name is required',
                          minLength: { value: 2, message: 'At least 2 characters required' },
                        })}
                      />
                      {errors.full_name && <p className="text-xs text-burgundy mt-1">{errors.full_name.message}</p>}
                    </div>
                    <div>
                      <label htmlFor="contact_email" className="pf-label">Email Address</label>
                      <input
                        id="contact_email"
                        type="email"
                        className="pf-input"
                        placeholder="jane@company.com"
                        {...register('email', {
                          required: 'Email address is required',
                          pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email address' },
                        })}
                      />
                      {errors.email && <p className="text-xs text-burgundy mt-1">{errors.email.message}</p>}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="contact_subject" className="pf-label">Subject</label>
                    <input
                      id="contact_subject"
                      type="text"
                      className="pf-input"
                      placeholder="Enterprise onboarding inquiry"
                      {...register('subject', {
                        required: 'Subject is required',
                        minLength: { value: 3, message: 'Subject must be at least 3 characters' },
                      })}
                    />
                    {errors.subject && <p className="text-xs text-burgundy mt-1">{errors.subject.message}</p>}
                  </div>

                  <div>
                    <label htmlFor="contact_message" className="pf-label">Message</label>
                    <textarea
                      id="contact_message"
                      rows={4}
                      className="pf-input resize-none"
                      placeholder="Tell us about your team size and how we can help..."
                      {...register('message', {
                        required: 'Message is required',
                        minLength: { value: 10, message: 'Please write at least 10 characters' },
                      })}
                    />
                    {errors.message && <p className="text-xs text-burgundy mt-1">{errors.message.message}</p>}
                  </div>

                  <button type="submit" disabled={isSubmitting} className="pf-btn-primary w-full sm:w-auto px-6">
                    <span className="material-icons-outlined text-[18px]">send</span>
                    {isSubmitting ? 'Sending...' : 'Send Message'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-plum text-ivory mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9 grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-4">
            <Logo light size="md" showTagline />
            <p className="text-sm text-ivory/70 leading-relaxed">
              A centralized, modern classic Employee Management System built for clarity, governance, and effortless workforce operations.
            </p>
          </div>

          <div>
            <h4 className="font-heading text-xs font-bold uppercase tracking-[0.14em] text-champagne-light mb-4">Navigation</h4>
            <ul className="space-y-2.5 text-sm text-ivory/75">
              <li><a href="#home" className="hover:text-champagne-light transition-colors">Home</a></li>
              <li><a href="#features" className="hover:text-champagne-light transition-colors">Features</a></li>
              <li><a href="#about" className="hover:text-champagne-light transition-colors">About Us</a></li>
              <li><a href="#contact" className="hover:text-champagne-light transition-colors">Contact Us</a></li>
              <li><Link to="/login" className="hover:text-champagne-light transition-colors">Login</Link></li>
              <li><Link to="/register" className="hover:text-champagne-light transition-colors">Sign Up</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-heading text-xs font-bold uppercase tracking-[0.14em] text-champagne-light mb-4">Features</h4>
            <ul className="space-y-2.5 text-sm text-ivory/75">
              <li>Employee Records & CRUD</li>
              <li>Department Management</li>
              <li>Workforce Analytics</li>
              <li>Role-Based Permissions</li>
              <li>CSV Export & Search</li>
            </ul>
          </div>

          <div>
            <h4 className="font-heading text-xs font-bold uppercase tracking-[0.14em] text-champagne-light mb-4">Contact</h4>
            <ul className="space-y-2.5 text-sm text-ivory/75">
              <li>hello@peopleflow.io</li>
              <li>+1 (415) 555-0100</li>
              <li>1 Market Street, San Francisco, CA</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-ivory/55">
            <span>© {new Date().getFullYear()} PeopleFlow Employee Management System. All rights reserved.</span>
            <span>Built with React, Tailwind CSS, FastAPI & SQLite</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
