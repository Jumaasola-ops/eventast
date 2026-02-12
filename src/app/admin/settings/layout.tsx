import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Admin Settings | EventAST',
  description: 'EventAST platform administration and settings',
};

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
