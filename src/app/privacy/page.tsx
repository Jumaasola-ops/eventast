'use client';

import { useState } from 'react';
import { ExpandMore, ExpandLess, Shield, Lock, VisibilityRounded, PeopleRounded, Scale, Mail } from '@mui/icons-material';

interface Section {
  id: string;
  title: string;
  icon: React.ReactNode;
  content: string[];
  subsections?: { title: string; content: string[] }[];
}

const privacySections: Section[] = [
  {
    id: 'what-collect',
    title: 'What EventAST Collects About You',
    icon: <VisibilityRounded className="text-blue-500" />,
    content: [
      'At EventAST, we only collect data that helps us deliver exceptional event experiences and secure transactions.',
      'When you discover events, book tickets, or organize them on our platform, you share data with us.'
    ],
    subsections: [
      {
        title: 'Event & Booking Data',
        content: ['Ticket purchase history & preferences', 'Events you follow or attended', 'Seating & accessibility preferences', 'QR codes for event check-ins', 'Booking confirmations & receipts']
      },
      {
        title: 'Payment & Identity Data',
        content: ['Name & contact information', 'Payment method (M-Pesa, cards)', 'Transaction records & invoices', 'Billing address for tax compliance', 'User tier classification (GENERAL → VVIP)']
      },
      {
        title: 'Usage & Device Data',
        content: ['How you interact with EventAST', 'Device type, OS & browser info', 'Location data (when you allow it)', 'Search & browsing behavior', 'Support conversations & feedback']
      }
    ]
  },
  {
    id: 'why-retain',
    title: 'How Long We Keep Your Data',
    icon: <Lock className="text-emerald-500" />,
    content: [
      'We keep your data only as long as needed to serve you and comply with law.',
      'Your ticket history stays with you for lifetime access and refund eligibility.',
      'Payment records are kept per tax regulations (typically 7 years in Kenya).',
      'If you delete your account, we anonymize personal data within 30 days (unless legally required to retain).'
    ]
  },
  {
    id: 'how-process',
    title: 'How EventAST Uses Your Data',
    icon: <Shield className="text-purple-500" />,
    content: [],
    subsections: [
      {
        title: 'Making EventAST Work',
        content: ['Process your ticket purchases & refunds', 'Send event reminders 24hrs before', 'Generate your digital tickets with QR codes', 'Handle M-Pesa & payment provider integration', 'Provide customer support & resolve disputes']
      },
      {
        title: 'Your User Tier Benefits',
        content: ['Track bookings for tier upgrades (GENERAL → VIP → VVIP)', 'Apply tier-based discounts (5%, 15%, 20%)', 'Give priority booking on sold-out events', 'Offer early-bird access to new events', 'Send exclusive VIP event recommendations']
      },
      {
        title: 'Making EventAST Better',
        content: ['Analyze which events are trending', 'See what events Kenyans want most', 'Improve search & recommendation engine', 'Test new features with select users', 'Understand user experience bottlenecks']
      },
      {
        title: 'Fraud & Safety (QR Scanning)',
        content: ['Detect fake tickets before check-in', 'Prevent double check-ins at events', 'Track attendance with QR scans', 'Identify stolen ticket patterns', 'Protect event organizers from fraud']
      },
      {
        title: 'Marketing (Only If You Opt-In)',
        content: ['Send event recommendations based on past attendance', 'Notify about sales & limited-time offers', 'Share organizer updates for events you follow', 'Never sell your email to 3rd parties']
      },
      {
        title: 'Location Services',
        content: ['Show events near you', 'Recommend venues close to your area', 'Provide venue directions & parking info', 'Alert you if event location changes']
      }
    ]
  },
  {
    id: 'cookies',
    title: 'Cookies, Pixels & Tracking',
    icon: <PeopleRounded className="text-orange-500" />,
    content: [
      'EventAST uses tracking technology to understand how you use our platform.',
      'We use: Google Analytics (understand traffic), Mixpanel (feature usage), Facebook Pixel (if you come from ads)',
      'Cookies help us: Remember you&rsquo;re logged in, Show you relevant events, Measure if ads work',
      'You can disable cookies in your browser settings without breaking EventAST (except login may require re-entry)',
      'We NEVER use cookies for selling data to advertisers'
    ]
  },
  {
    id: 'disclose',
    title: 'Who Can Access Your Data',
    icon: <Scale className="text-pink-500" />,
    content: ['EventAST never sells your data. We only share with trusted partners who help deliver the service.'],
    subsections: [
      {
        title: 'Payment Partners',
        content: ['M-Pesa (Safaricom) — processes payments', 'Stripe/PayPal — payment processing', 'They only see: Amount, Email, Phone', 'They CANNOT see: Event history, tier status, contact details']
      },
      {
        title: 'Event Organizers',
        content: ['Get your name, email & ticket type', 'See that you checked in via QR', 'Cannot access: Payment info, other bookings, account password']
      },
      {
        title: 'Analytics Partners',
        content: ['Google Analytics — anonymized usage data', 'Mixpanel — feature usage patterns', 'No personally identifiable info shared']
      },
      {
        title: 'Legal Requirements',
        content: ['Kenya Revenue Authority (tax compliance)', 'Law enforcement (with valid warrant)', 'Court orders & legal processes']
      }
    ]
  },
  {
    id: 'access-control',
    title: 'Your Privacy Rights (Kenya Data Protection Act)',
    icon: <PeopleRounded className="text-indigo-500" />,
    content: [
      'You have the right to:',
      'See all data EventAST has about you',
      'Download your data (tickets, bookings, payments)',
      'Fix incorrect information',
      'Delete your account & data (except legal records)',
      'Stop marketing emails anytime',
      'Complain to the Data Protection Commissioner',
      '',
      'To exercise these rights, email privacy@eventast.com with your request & proof of identity.'
    ]
  },
  {
    id: 'protect',
    title: 'How We Protect Your Data',
    icon: <Shield className="text-green-500" />,
    content: [
      'EventAST takes security seriously. We use industry-standard protection:',
      'SSL/TLS encryption for all data in transit',
      'Secure servers hosted on Supabase (ISO 27001 certified)',
      'Passwords hashed with bcrypt (never stored in plain text)',
      'Real-time fraud detection on payments',
      'Rate limiting to prevent automated attacks',
      'Regular security audits & penetration testing',
      '',
      'Still, no system is 100% safe. Report security issues to: security@eventast.com'
    ]
  }
];

function ExpandableSection({ section, index }: { section: Section; index: number }) {
  const [isOpen, setIsOpen] = useState(index === 0);

  return (
    <div className="mb-4">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full group"
      >
        <div className={`p-6 rounded-xl transition-all duration-300 ${
          isOpen
            ? 'bg-emerald-50 border-2 border-emerald-300 shadow-md'
            : 'bg-white border-2 border-gray-200 hover:border-emerald-300 hover:shadow-md'
        }`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4 flex-1 text-left">
              <div className="p-3 rounded-lg bg-gray-100 group-hover:bg-gray-200 transition-colors">
                {section.icon}
              </div>
              <h3 className="text-lg font-bold text-gray-900 group-hover:text-emerald-700 transition-colors">
                {section.title}
              </h3>
            </div>
            {isOpen ? (
              <ExpandLess className="text-emerald-600 transition-colors" />
            ) : (
              <ExpandMore className="text-gray-400 group-hover:text-emerald-600 transition-colors" />
            )}
          </div>
        </div>
      </button>

      {isOpen && (
        <div className="mt-2 p-6 rounded-xl bg-gray-50 border-2 border-emerald-200 animate-in fade-in slide-in-from-top-2 shadow-sm">
          <div className="space-y-4">
            {section.content.map((text, idx) => (
              <p key={idx} className="text-gray-700 leading-relaxed flex items-start gap-3">
                <span className="text-emerald-600 font-bold mt-1 flex-shrink-0">•</span>
                <span>{text}</span>
              </p>
            ))}

            {section.subsections && section.subsections.length > 0 && (
              <div className="space-y-4 mt-6">
                {section.subsections.map((subsection, idx) => (
                  <div key={idx} className="pl-4 border-l-2 border-emerald-300">
                    <h4 className="font-semibold text-emerald-700 mb-3">{subsection.title}</h4>
                    <ul className="space-y-2">
                      {subsection.content.map((item, itemIdx) => (
                        <li key={itemIdx} className="text-gray-700 flex items-start gap-3 text-sm">
                          <span className="text-emerald-600 font-bold">→</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-white">
      {/* Content */}
      <div className="relative z-10">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
          <div className="max-w-6xl mx-auto px-4 py-8">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 rounded-lg bg-gradient-to-br from-emerald-500 to-green-500 shadow-lg shadow-emerald-500/50">
                <Shield className="text-white text-2xl" />
              </div>
              <h1 className="text-4xl font-black bg-gradient-to-r from-emerald-600 via-green-600 to-teal-600 bg-clip-text text-transparent">
                Privacy Policy
              </h1>
            </div>
            <p className="text-gray-600 text-lg">
              EventAST Privacy Policy — Owned & Operated by <span className="text-emerald-600 font-semibold">AST</span>
            </p>
          </div>
        </header>

        {/* Introduction */}
        <section className="max-w-6xl mx-auto px-4 py-12">
          <div className="bg-emerald-50 border-2 border-emerald-200 rounded-2xl p-8 shadow-sm">
            <p className="text-gray-800 leading-relaxed text-lg mb-4">
              <strong className="text-emerald-700">EventAST exists to connect people with events they love.</strong> We believe in transparency about how we handle your data.
            </p>
            <p className="text-gray-700 leading-relaxed mb-4">
              This policy explains what data EventAST collects, why we need it, who can see it, and what rights you have under Kenya&rsquo;s Data Protection Act.
            </p>
            <p className="text-emerald-900 italic">
              <strong>Summary:</strong> We collect only what&rsquo;s needed to deliver great events. We encrypt everything. We never sell your data. You can download or delete your data anytime.
            </p>
          </div>
        </section>

        {/* Main Sections */}
        <section className="max-w-6xl mx-auto px-4 py-8">
          <div className="space-y-4">
            {privacySections.map((section, index) => (
              <ExpandableSection key={section.id} section={section} index={index} />
            ))}
          </div>
        </section>

        {/* Additional Sections */}
        <section className="max-w-6xl mx-auto px-4 py-8">
          <div className="grid md:grid-cols-2 gap-4">
            {/* QR Scanning */}
            <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-6 shadow-sm">
              <h3 className="text-xl font-bold text-blue-700 mb-3">QR Scanning & Check-In</h3>
              <p className="text-gray-700 text-sm">
                Your QR code is unique to your ticket. When scanned at events, we record: Time checked in, Organizer name, Event ID. We use this to prevent fake tickets & duplicate check-ins.
              </p>
            </div>

            {/* Children's Data */}
            <div className="bg-indigo-50 border-2 border-indigo-200 rounded-xl p-6 shadow-sm">
              <h3 className="text-xl font-bold text-indigo-700 mb-3">Children&rsquo;s Safety</h3>
              <p className="text-gray-700 text-sm">
                EventAST is for 18+. We don&rsquo;t knowingly collect data from anyone under 18. If you&rsquo;re a parent concerned about a child&rsquo;s account, contact privacy@eventast.com.
              </p>
            </div>

            {/* Organizer Data */}
            <div className="bg-purple-50 border-2 border-purple-200 rounded-xl p-6 shadow-sm">
              <h3 className="text-xl font-bold text-purple-700 mb-3">Event Organizers</h3>
              <p className="text-gray-700 text-sm">
                If you create events on EventAST, we collect: Event details, Banking info for payouts, ID for verification. We share only attendee names & emails with you (per booking).
              </p>
            </div>

            {/* International Transfers */}
            <div className="bg-orange-50 border-2 border-orange-200 rounded-xl p-6 shadow-sm">
              <h3 className="text-xl font-bold text-orange-700 mb-3">Data Location</h3>
              <p className="text-gray-700 text-sm">
                EventAST uses Supabase (servers in multiple regions). Your data may be processed outside Kenya but is protected under Kenya&rsquo;s Data Protection Act.
              </p>
            </div>

            {/* User Tiers */}
            <div className="bg-amber-50 border-2 border-amber-200 rounded-xl p-6 shadow-sm">
              <h3 className="text-xl font-bold text-amber-700 mb-3">User Tiers (GENERAL → VVIP)</h3>
              <p className="text-gray-700 text-sm">
                Your tier is auto-calculated based on bookings. We use this for: Discounts, Early access, Priority support. Tier data is never shared with 3rd parties.
              </p>
            </div>

            {/* Contact */}
            <div className="bg-emerald-50 border-2 border-emerald-200 rounded-xl p-6 shadow-sm">
              <h3 className="text-xl font-bold text-emerald-700 mb-3 flex items-center gap-2">
                <Mail className="text-emerald-600" />
                Questions?
              </h3>
              <div className="text-gray-700 text-sm space-y-2">
                <p className="font-semibold text-emerald-700">Contact Our Privacy Team</p>
                <p className="text-emerald-600 font-mono">privacy@eventast.com</p>
                <p className="text-gray-600 text-xs">Response within 48 hours</p>
              </div>
            </div>
          </div>
        </section>

        {/* Definitions */}
        <section className="max-w-6xl mx-auto px-4 py-12">
          <div className="bg-gray-50 border-2 border-gray-200 rounded-2xl p-8 shadow-sm">
            <h2 className="text-3xl font-bold text-gray-900 mb-8">
              Glossary
            </h2>
            <div className="grid md:grid-cols-2 gap-6">
              {[
                { title: 'Booking', desc: 'When you purchase tickets for an event on EventAST' },
                { title: 'Payment Data', desc: 'M-Pesa details, card info, transaction records' },
                { title: 'User Tier', desc: 'Your status (GENERAL, REGULAR, VIP, VVIP) based on bookings' },
                { title: 'Event', desc: 'Concerts, conferences, festivals, meetups listed on EventAST' },
                { title: 'Device', desc: 'Your phone, laptop, tablet, OS & browser info' },
                { title: 'QR Code', desc: 'Unique ticket identifier scanned at event check-in' },
                { title: 'Cookie', desc: 'Small file stored in your browser to remember login & preferences' },
                { title: 'Data Protection Act', desc: 'Global & Kenya data protection laws we follow' }
              ].map((item, idx) => (
                <div key={idx} className="border-l-2 border-emerald-400 pl-4">
                  <h4 className="font-bold text-emerald-700 mb-1">{item.title}</h4>
                  <p className="text-gray-700 text-sm">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Footer CTA */}
        <section className="max-w-6xl mx-auto px-4 py-12">
          <div className="bg-gradient-to-r from-emerald-50 via-green-50 to-teal-50 border-2 border-emerald-200 rounded-2xl p-8 text-center shadow-sm">
            <h3 className="text-2xl font-bold text-emerald-700 mb-3">Your Privacy Matters to Us</h3>
            <p className="text-gray-800 mb-4">
              Don&rsquo;t see your question answered? Our privacy team is here to help.
            </p>
            <p className="text-gray-700 text-sm mb-6">
              We respond to all data requests within 48 hours. For urgent security concerns, email security@eventast.com
            </p>
            <a href="mailto:privacy@eventast.com" className="inline-block px-8 py-3 bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-600 hover:to-green-600 text-white font-bold rounded-lg transition-all transform hover:scale-105 shadow-lg shadow-emerald-500/50">
              Email Privacy Team
            </a>
          </div>
        </section>

        {/* Spacing */}
        <div className="h-12"></div>
      </div>

      <style jsx>{`
        @keyframes slide-in-from-top-2 {
          from {
            opacity: 0;
            transform: translateY(-8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .animate-in {
          animation: slide-in-from-top-2 0.3s ease-out;
        }

        .animation-delay-2000 {
          animation-delay: 2s;
        }

        .animation-delay-4000 {
          animation-delay: 4s;
        }
      `}</style>
    </div>
  );
}
