'use client';

import { useState } from 'react';
import {
  Settings,
  Users,
  Calendar,
  Ticket,
  CreditCard,
  Bell,
  Palette,
  Lock,
  Code,
  Store,
  TrendingUp,
  Zap,
  FileText,
  ChevronRight,
} from 'lucide-react';
import GeneralSettings from '@/components/admin/settings/GeneralSettings';
import UserRoleSettings from '@/components/admin/settings/UserRoleSettings';
import EventSystemSettings from '@/components/admin/settings/EventSystemSettings';
import TicketingSettings from '@/components/admin/settings/TicketingSettings';
import PaymentsSettings from '@/components/admin/settings/PaymentsSettings';
import CommunicationsSettings from '@/components/admin/settings/CommunicationsSettings';
import BrandingSettings from '@/components/admin/settings/BrandingSettings';
import SecuritySettings from '@/components/admin/settings/SecuritySettings';
import IntegrationsSettings from '@/components/admin/settings/IntegrationsSettings';

type SettingSection =
  | 'general'
  | 'users'
  | 'events'
  | 'ticketing'
  | 'payments'
  | 'communications'
  | 'branding'
  | 'security'
  | 'integrations'
  | 'organizers'
  | 'marketing'
  | 'analytics'
  | 'automation'
  | 'logs';

interface SettingSectionConfig {
  id: SettingSection;
  label: string;
  icon: React.ReactNode;
  description: string;
}

const SETTINGS_SECTIONS: SettingSectionConfig[] = [
  {
    id: 'general',
    label: 'General',
    icon: <Settings size={20} />,
    description: 'Platform identity & core settings',
  },
  {
    id: 'users',
    label: 'Users & Roles',
    icon: <Users size={20} />,
    description: 'Access control & permissions',
  },
  {
    id: 'events',
    label: 'Events',
    icon: <Calendar size={20} />,
    description: 'Event system rules & policies',
  },
  {
    id: 'ticketing',
    label: 'Ticketing & Pricing',
    icon: <Ticket size={20} />,
    description: 'Ticket & pricing configuration',
  },
  {
    id: 'payments',
    label: 'Payments',
    icon: <CreditCard size={20} />,
    description: 'Payment gateways & finance',
  },
  {
    id: 'communications',
    label: 'Communications',
    icon: <Bell size={20} />,
    description: 'Email, SMS & notifications',
  },
  {
    id: 'branding',
    label: 'Branding',
    icon: <Palette size={20} />,
    description: 'Theme & white-label settings',
  },
  {
    id: 'security',
    label: 'Security',
    icon: <Lock size={20} />,
    description: 'Security & compliance rules',
  },
  {
    id: 'integrations',
    label: 'Integrations',
    icon: <Code size={20} />,
    description: 'API keys & external tools',
  },
  {
    id: 'organizers',
    label: 'Organizers',
    icon: <Store size={20} />,
    description: 'Vendor & organizer controls',
  },
  {
    id: 'marketing',
    label: 'Marketing',
    icon: <TrendingUp size={20} />,
    description: 'Growth & referral programs',
  },
  {
    id: 'automation',
    label: 'Automation',
    icon: <Zap size={20} />,
    description: 'System workflows & triggers',
  },
  {
    id: 'analytics',
    label: 'Analytics',
    icon: <FileText size={20} />,
    description: 'Reporting & data insights',
  },
  {
    id: 'logs',
    label: 'Logs & Monitoring',
    icon: <FileText size={20} />,
    description: 'Audit trails & system health',
  },
];

export default function AdminSettingsPage() {
  const [activeSection, setActiveSection] = useState<SettingSection>('general');
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const renderContent = () => {
    switch (activeSection) {
      case 'general':
        return <GeneralSettings />;
      case 'users':
        return <UserRoleSettings />;
      case 'events':
        return <EventSystemSettings />;
      case 'ticketing':
        return <TicketingSettings />;
      case 'payments':
        return <PaymentsSettings />;
      case 'communications':
        return <CommunicationsSettings />;
      case 'branding':
        return <BrandingSettings />;
      case 'security':
        return <SecuritySettings />;
      case 'integrations':
        return <IntegrationsSettings />;
      default:
        return <div className="p-6">Coming soon...</div>;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="flex">
        {/* Sidebar */}
        <div
          className={`${
            sidebarOpen ? 'w-64' : 'w-20'
          } bg-white border-r border-gray-200 transition-all duration-300 sticky top-0 h-screen overflow-y-auto`}
        >
          <div className="p-6 border-b border-gray-200">
            <h1 className={`font-bold text-emerald-600 ${sidebarOpen ? 'text-xl' : 'text-center'}`}>
              {sidebarOpen ? 'Settings' : 'S'}
            </h1>
          </div>

          <nav className="p-3 space-y-2">
            {SETTINGS_SECTIONS.map((section) => (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${
                  activeSection === section.id
                    ? 'bg-emerald-50 text-emerald-600'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
                title={sidebarOpen ? undefined : section.label}
              >
                <div className="flex-shrink-0">{section.icon}</div>
                {sidebarOpen && (
                  <>
                    <div className="flex-1 text-left">
                      <div className="text-sm font-medium">{section.label}</div>
                      <div className="text-xs text-gray-500 line-clamp-1">{section.description}</div>
                    </div>
                    {activeSection === section.id && (
                      <ChevronRight size={16} className="flex-shrink-0" />
                    )}
                  </>
                )}
              </button>
            ))}
          </nav>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-auto">
          <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">
                {SETTINGS_SECTIONS.find((s) => s.id === activeSection)?.label}
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                {SETTINGS_SECTIONS.find((s) => s.id === activeSection)?.description}
              </p>
            </div>
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ChevronRight
                size={20}
                className={`transition-transform ${sidebarOpen ? 'rotate-180' : ''}`}
              />
            </button>
          </div>

          <div className="p-6">{renderContent()}</div>
        </div>
      </div>
    </div>
  );
}
