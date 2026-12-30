import { Card } from '@/components/ui/card';

/** The card every signed-out page uses. It fills the screen's width on mobile. */
export function AuthCard({ children }: { children: React.ReactNode }) {
  return (
    <Card className="w-full max-w-md max-md:max-w-none max-md:rounded-none max-md:border-x-0 max-md:shadow-none">
      {children}
    </Card>
  );
}
