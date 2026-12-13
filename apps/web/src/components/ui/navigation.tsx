import React from 'react';
import clsx from 'clsx';
import { Link } from './link';
import { NavigationLinks } from './navigation-links';
import { SocialIcon } from './social-icon';

export interface NavigationItem {
  href: string;
  label: string;
}

interface SocialLink {
  key: 'xing' | 'linkedin' | 'github';
  href: string;
  label: string;
  ariaLabel: string;
}

interface AppNavigationProps {
  brand: React.ReactNode;
  items: NavigationItem[];
  socialItems?: SocialLink[];
  rightSlot?: React.ReactNode;
  className?: string;
}

export const AppNavigation: React.FC<AppNavigationProps> = ({
  brand,
  items,
  socialItems,
  rightSlot,
  className,
}) => {
  return (
    <header className={clsx('masthead print:hidden', className)}>
      <div>
        {brand}
        <NavigationLinks items={items} />
        {socialItems && socialItems.length > 0 && (
          <ul className="hidden items-center gap-3 lg:flex" aria-label="Social links">
            {socialItems.map((item) => (
              <li key={item.href}>
                <Link href={item.href} ariaLabel={item.ariaLabel} external variant="unstyled">
                  <SocialIcon profile={item.key} />
                </Link>
              </li>
            ))}
          </ul>
        )}
        {rightSlot}
      </div>
    </header>
  );
};
