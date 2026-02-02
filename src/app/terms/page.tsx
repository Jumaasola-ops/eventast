'use client';

import { useState } from 'react';
import { ExpandMore, ExpandLess, Gavel, DoneAll, CancelOutlined, AccessibleForward, AssignmentInd, ErrorOutline, VolumeUp, LockPerson, DomainRounded, Gavel as GavelIcon, Scale, Mail } from '@mui/icons-material';

interface Section {
  id: string;
  title: string;
  icon: React.ReactNode;
  content: string[];
  subsections?: { title: string; content: string[] }[];
}

const termsSections: Section[] = [
  {
    id: 'terms-definition',
    title: 'The Terms and Conditions',
    icon: <Gavel className="text-blue-600" />,
    content: [
      'These Terms and Conditions govern your access to and use of EventAST, a ticketing platform owned and operated by AST, for event discovery, ticket purchases, and event entry.',
      'These Terms are binding on you, your legal representatives, and assigns.',
      'These Terms come into effect once you purchase an event ticket on EventAST and remain valid until the event is completed or ticket obligations are fulfilled.',
      'By purchasing tickets through EventAST, you agree to be bound by these Terms and Conditions and acknowledge AST as the operator of the platform and payment processing partner.'
    ]
  },
  {
    id: 'definitions',
    title: 'Definitions and Interpretation',
    icon: <DomainRounded className="text-emerald-600" />,
    content: [],
    subsections: [
      {
        title: 'Key Definitions',
        content: [
          'EventAST: The event ticketing platform owned and operated by AST',
          'AST: The company that owns and manages EventAST',
          'Customer or Attendee: Any person who purchases or uses an event ticket',
          'Event Partner: The organizer, promoter, venue owner, or artist responsible for hosting an event',
          'Event: Any live or virtual entertainment, conference, concert, or gathering listed on EventAST',
          'Ticket: A valid event entry pass purchased through EventAST',
          'Booking: A confirmed event ticket transaction',
          'Service: Event ticketing and related services provided by EventAST'
        ]
      }
    ]
  },
  {
    id: 'acceptance',
    title: 'Acceptance of Terms',
    icon: <DoneAll className="text-green-600" />,
    content: [
      'Before purchasing tickets, you are encouraged to carefully review these Terms.',
      'By clicking "I have read and accepted the Terms and Conditions" or completing a ticket purchase, you confirm acceptance of these Terms.'
    ]
  },
  {
    id: 'booking-payment',
    title: 'Event Booking and Payment Terms',
    icon: <GavelIcon className="text-purple-600" />,
    content: [],
    subsections: [
      {
        title: 'Booking Process',
        content: [
          'Tickets purchased through EventAST are valid only upon confirmed payment and official EventAST ticket issuance',
          'Ticket availability and pricing are determined by Event Partners and may change at any time',
          'EventAST processes payments securely through authorized payment providers (M-Pesa, cards)'
        ]
      },
      {
        title: 'Ticket Confirmation',
        content: [
          'A valid ticket confirmation consists of: EventAST email/digital ticket, Payment confirmation message, Scannable QR code or ticket reference',
          'Customers must report missing confirmations within 24 hours'
        ]
      },
      {
        title: 'Ticket Holding',
        content: [
          'EventAST does not guarantee ticket reservations unless full payment is completed'
        ]
      }
    ]
  },
  {
    id: 'cancellation-refunds',
    title: 'Event Cancellation, Refunds & Rescheduling',
    icon: <CancelOutlined className="text-red-600" />,
    content: [],
    subsections: [
      {
        title: 'Event Partner Policies',
        content: [
          'Refunds and cancellations are governed by the Event Partner\'s policy',
          'Some tickets may be non-refundable'
        ]
      },
      {
        title: 'Refund Processing',
        content: [
          'Approved refunds will be returned to the original payment method',
          'Refund timelines depend on Event Partner approval and payment provider processing',
          'Service fees may be non-refundable'
        ]
      },
      {
        title: 'Event Changes',
        content: [
          'Event dates, venues, artists, or schedules may change without notice',
          'If an event is postponed or canceled, options may include refunds, rescheduled tickets, or credits (subject to Event Partner rules)'
        ]
      }
    ]
  },
  {
    id: 'event-access',
    title: 'Event Entry & Access',
    icon: <AccessibleForward className="text-orange-600" />,
    content: [
      'Tickets grant entry only and do not guarantee seating unless specified.',
      'Attendees must present valid tickets at event entry (digital or printed).',
      'EventAST is not responsible for denial of entry due to: Late arrival, Security restrictions, Policy violations, Fraudulent or duplicated tickets, Venue capacity issues'
    ]
  },
  {
    id: 'customer-responsibilities',
    title: 'Customer Responsibilities',
    icon: <AssignmentInd className="text-indigo-600" />,
    content: [],
    subsections: [
      {
        title: 'Information Accuracy',
        content: [
          'Customers must ensure correct personal and ticket details at purchase'
        ]
      },
      {
        title: 'Event Conduct',
        content: [
          'Attendees must follow venue rules, safety policies, and Event Partner instructions'
        ]
      },
      {
        title: 'Ticket Security',
        content: [
          'Tickets must not be resold, duplicated, or transferred unless permitted by Event Partner',
          'Sharing QR codes may result in ticket cancellation'
        ]
      },
      {
        title: 'Arrival & Timing',
        content: [
          'Late arrivals may result in denied entry without refund'
        ]
      }
    ]
  },
  {
    id: 'organizer-responsibilities',
    title: 'Event Partner Responsibilities',
    icon: <DomainRounded className="text-teal-600" />,
    content: [
      'Event Partners are responsible for: Event execution, Venue operations, Performer scheduling, Security and crowd management',
      'EventAST does not control event content, quality, or performance outcomes.',
      'Event Partners maintain full liability for event delivery and attendee safety.'
    ]
  },
  {
    id: 'liability',
    title: 'Liability & Limitations',
    icon: <Scale className="text-slate-600" />,
    content: [],
    subsections: [
      {
        title: 'Event Partner Liability',
        content: [
          'Event Partners bear full responsibility for event delivery'
        ]
      },
      {
        title: 'EventAST Liability',
        content: [
          'EventAST\'s responsibility is limited to ticket processing and payment handling',
          'EventAST is NOT liable for: Event cancellations or postponements, Artist no-shows, Venue conditions, Event quality or crowd management, Personal injury or property loss at events, Medical emergencies'
        ]
      },
      {
        title: 'Maximum Liability Cap',
        content: [
          'EventAST\'s maximum liability is limited to the ticket amount paid'
        ]
      }
    ]
  },
  {
    id: 'force-majeure',
    title: 'Force Majeure',
    icon: <ErrorOutline className="text-amber-600" />,
    content: [
      'EventAST is not liable for failure to perform obligations due to: Natural disasters, Pandemics, Government restrictions, Security threats, Strikes, Acts of terrorism, Infrastructure failures',
      'In such cases, EventAST will work with Event Partners to offer rescheduling or refunds where possible.'
    ]
  },
  {
    id: 'notifications',
    title: 'Notifications & Communications',
    icon: <VolumeUp className="text-cyan-600" />,
    content: [
      'By purchasing tickets, customers consent to receiving: Ticket confirmations, Event reminders (24 hours before event), Service updates, Payment receipts',
      'Marketing messages may be opted out of via email preferences.',
      'EventAST will use registered email and phone number for all critical notifications.'
    ]
  },
  {
    id: 'privacy-data',
    title: 'Privacy & Data Protection',
    icon: <LockPerson className="text-green-600" />,
    content: [
      'Customer data is processed in accordance with EventAST\'s Privacy Policy and applicable Kenyan Data Protection laws.',
      'Personal data may be shared with Event Partners (name, email, ticket type) or authorities where legally required.',
      'Payment information is encrypted and never stored by EventAST in plain text.',
      'Ticket QR codes are tied to your account and cannot be used by others.'
    ]
  },
  {
    id: 'confidentiality',
    title: 'Confidentiality',
    icon: <LockPerson className="text-pink-600" />,
    content: [
      'Customer information will be used strictly for: Ticket validation, Event access, Payment processing, Legal compliance, Platform security',
      'Ticket QR codes and references must be kept confidential.',
      'Sharing or publishing QR codes publicly may result in ticket cancellation without refund.'
    ]
  },
  {
    id: 'governing-law',
    title: 'Governing Law',
    icon: <GavelIcon className="text-red-700" />,
    content: [
      'These Terms are governed by the Laws of Kenya.',
      'Any disputes arising from ticket purchases on EventAST shall be subject to Kenyan jurisdiction.',
      'EventAST and customers agree to comply with all applicable Kenyan laws and regulations.'
    ]
  },
  {
    id: 'dispute-resolution',
    title: 'Dispute Resolution',
    icon: <Scale className="text-purple-700" />,
    content: [],
    subsections: [
      {
        title: 'Resolution Process',
        content: [
          'EventAST will assist in resolving disputes regarding ticket purchases within 48 hours',
          'Disputes shall first be resolved through good-faith negotiation within 7 days',
          'Unresolved disputes shall proceed to arbitration in Kenya under the Chartered Institute of Arbitrators (Kenyan Branch)'
        ]
      },
      {
        title: 'How to File a Dispute',
        content: [
          'Contact support@eventast.com with ticket reference and issue description',
          'Provide proof of payment and original booking confirmation',
          'Response guaranteed within 48 hours',
          'Escalation to arbitration if unresolved within 7 days'
        ]
      }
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
            ? 'bg-blue-50 border-2 border-blue-300 shadow-md'
            : 'bg-white border-2 border-gray-200 hover:border-blue-300 hover:shadow-md'
        }`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4 flex-1 text-left">
              <div className="p-3 rounded-lg bg-gray-100 group-hover:bg-gray-200 transition-colors">
                {section.icon}
              </div>
              <h3 className="text-lg font-bold text-gray-900 group-hover:text-blue-700 transition-colors">
                {section.title}
              </h3>
            </div>
            {isOpen ? (
              <ExpandLess className="text-blue-600 transition-colors" />
            ) : (
              <ExpandMore className="text-gray-400 group-hover:text-blue-600 transition-colors" />
            )}
          </div>
        </div>
      </button>

      {isOpen && (
        <div className="mt-2 p-6 rounded-xl bg-gray-50 border-2 border-blue-200 animate-in fade-in slide-in-from-top-2 shadow-sm">
          <div className="space-y-4">
            {section.content.map((text, idx) => (
              <p key={idx} className="text-gray-700 leading-relaxed flex items-start gap-3">
                <span className="text-blue-600 font-bold mt-1 flex-shrink-0">•</span>
                <span>{text}</span>
              </p>
            ))}

            {section.subsections && section.subsections.length > 0 && (
              <div className="space-y-4 mt-6">
                {section.subsections.map((subsection, idx) => (
                  <div key={idx} className="pl-4 border-l-2 border-blue-300">
                    <h4 className="font-semibold text-blue-700 mb-3">{subsection.title}</h4>
                    <ul className="space-y-2">
                      {subsection.content.map((item, itemIdx) => (
                        <li key={itemIdx} className="text-gray-700 flex items-start gap-3 text-sm">
                          <span className="text-blue-600 font-bold">→</span>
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

export default function TermsConditions() {
  return (
    <div className="min-h-screen bg-white">
      {/* Content */}
      <div className="relative z-10">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
          <div className="max-w-6xl mx-auto px-4 py-8">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-500 shadow-lg shadow-blue-500/50">
                <GavelIcon className="text-white text-2xl" />
              </div>
              <h1 className="text-4xl font-black bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent">
                Terms & Conditions
              </h1>
            </div>
            <p className="text-gray-600 text-lg">
              EventAST Terms and Conditions — Owned & Operated by <span className="text-blue-600 font-semibold">AST</span>
            </p>
          </div>
        </header>

        {/* Introduction */}
        <section className="max-w-6xl mx-auto px-4 py-12">
          <div className="bg-blue-50 border-2 border-blue-200 rounded-2xl p-8 shadow-sm">
            <p className="text-gray-800 leading-relaxed text-lg mb-4">
              <strong className="text-blue-700">Welcome to EventAST.</strong> These Terms and Conditions establish the legal agreement between you and EventAST (owned by AST) regarding your use of our ticketing platform.
            </p>
            <p className="text-gray-700 leading-relaxed mb-4">
              This agreement covers event discovery, ticket purchases, ticket validation, refunds, and your rights and responsibilities as an attendee.
            </p>
            <p className="text-blue-900 italic">
              <strong>Key Points:</strong> Tickets are governed by Event Partner policies. Refunds depend on the organizer. EventAST processes payments securely. You must keep your ticket QR code confidential. Disputes are resolved through negotiation or arbitration in Kenya.
            </p>
          </div>
        </section>

        {/* Main Sections */}
        <section className="max-w-6xl mx-auto px-4 py-8">
          <div className="space-y-4">
            {termsSections.map((section, index) => (
              <ExpandableSection key={section.id} section={section} index={index} />
            ))}
          </div>
        </section>

        {/* Key Information Cards */}
        <section className="max-w-6xl mx-auto px-4 py-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-6">Quick Reference</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {/* Ticket Rights */}
            <div className="bg-emerald-50 border-2 border-emerald-200 rounded-xl p-6 shadow-sm">
              <h3 className="text-xl font-bold text-emerald-700 mb-3">Your Ticket Rights</h3>
              <ul className="text-gray-700 text-sm space-y-2">
                <li>• Valid entry pass to the event</li>
                <li>• Digital ticket with QR code</li>
                <li>• 24-hour support for issues</li>
                <li>• Refunds per Event Partner policy</li>
              </ul>
            </div>

            {/* Cancellation Policy */}
            <div className="bg-orange-50 border-2 border-orange-200 rounded-xl p-6 shadow-sm">
              <h3 className="text-xl font-bold text-orange-700 mb-3">Cancellation & Refunds</h3>
              <ul className="text-gray-700 text-sm space-y-2">
                <li>• Governed by Event Partner</li>
                <li>• Some tickets non-refundable</li>
                <li>• Service fees may not be refunded</li>
                <li>• Refunds to original payment method</li>
              </ul>
            </div>

            {/* What You Must Do */}
            <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-6 shadow-sm">
              <h3 className="text-xl font-bold text-blue-700 mb-3">Your Responsibilities</h3>
              <ul className="text-gray-700 text-sm space-y-2">
                <li>• Keep QR code confidential</li>
                <li>• Arrive on time for events</li>
                <li>• Follow venue rules</li>
                <li>• Don&rsquo;t resell or duplicate tickets</li>
              </ul>
            </div>

            {/* Contact Support */}
            <div className="bg-purple-50 border-2 border-purple-200 rounded-xl p-6 shadow-sm">
              <h3 className="text-xl font-bold text-purple-700 mb-3 flex items-center gap-2">
                <Mail className="text-purple-600" />
                Support & Disputes
              </h3>
              <div className="text-gray-700 text-sm space-y-2">
                <p className="font-semibold text-purple-700">Need Help?</p>
                <p className="text-purple-600 font-mono text-xs">support@eventast.com</p>
                <p className="text-gray-600 text-xs">48-hour response guarantee</p>
              </div>
            </div>
          </div>
        </section>

        {/* Important Disclaimers */}
        <section className="max-w-6xl mx-auto px-4 py-12">
          <div className="bg-gray-50 border-2 border-gray-200 rounded-2xl p-8 shadow-sm">
            <h2 className="text-3xl font-bold text-gray-900 mb-6">Important Disclaimers</h2>
            <div className="space-y-4">
              <div className="border-l-4 border-red-500 pl-4">
                <h3 className="font-bold text-gray-900 mb-2">EventAST is Not Responsible For:</h3>
                <ul className="text-gray-700 text-sm space-y-1">
                  <li>• Event cancellations or postponements</li>
                  <li>• Artist no-shows or performance quality</li>
                  <li>• Venue conditions or security</li>
                  <li>• Personal injury or property loss</li>
                  <li>• Crowd management or overcrowding</li>
                  <li>• Medical emergencies at events</li>
                </ul>
              </div>
              
              <div className="border-l-4 border-blue-500 pl-4">
                <h3 className="font-bold text-gray-900 mb-2">Event Partners Are Responsible For:</h3>
                <ul className="text-gray-700 text-sm space-y-1">
                  <li>• Event execution and delivery</li>
                  <li>• Venue safety and operations</li>
                  <li>• Performer scheduling and quality</li>
                  <li>• Security and crowd management</li>
                  <li>• Compliance with local regulations</li>
                </ul>
              </div>

              <div className="border-l-4 border-amber-500 pl-4">
                <h3 className="font-bold text-gray-900 mb-2">Force Majeure Protection:</h3>
                <p className="text-gray-700 text-sm">
                  EventAST is not liable for natural disasters, pandemics, government restrictions, security threats, strikes, terrorism, or infrastructure failures. In such cases, we&rsquo;ll work with Event Partners to offer rescheduling or refunds.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Footer CTA */}
        <section className="max-w-6xl mx-auto px-4 py-12">
          <div className="bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50 border-2 border-blue-200 rounded-2xl p-8 text-center shadow-sm">
            <h3 className="text-2xl font-bold text-blue-700 mb-3">Questions About Our Terms?</h3>
            <p className="text-gray-800 mb-4">
              We&rsquo;re here to clarify any part of these Terms and Conditions.
            </p>
            <p className="text-gray-700 text-sm mb-6">
              For disputes, contact support@eventast.com. We respond to all inquiries within 48 hours. For urgent legal matters, send to legal@eventast.com
            </p>
            <a href="mailto:support@eventast.com" className="inline-block px-8 py-3 bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 text-white font-bold rounded-lg transition-all transform hover:scale-105 shadow-lg shadow-blue-500/50">
              Contact Support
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
      `}</style>
    </div>
  );
}
