
'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

const breadcrumbNameMap: { [key: string]: string } = {
  '/dashboard': 'ראשי',
  '/menus': 'תפריטים',
  '/patients': 'מטופלים',
  '/reports': 'דוחות',
  '/settings': 'הגדרות',
};

// A simple utility to get a generic name for a dynamic segment
const getDynamicSegmentName = (segment: string) => {
    if (segment === 'menus') return 'עריכת תבנית';
    if (segment === 'patients') return 'תפריט מטופל';
    return 'פרטים';
}


const Breadcrumbs = () => {
  const pathname = usePathname();
  const [breadcrumbs, setBreadcrumbs] = useState<{ label: string; href: string }[]>([]);

  useEffect(() => {
    const pathSegments = pathname.split('/').filter(Boolean);
    const breadcrumbList: { label: string; href: string }[] = [{ label: 'ראשי', href: '/dashboard' }];

    let currentPath = '';
    pathSegments.forEach((segment, index) => {
        currentPath += `/${segment}`;
        const isDynamic = pathSegments[index-1] && (pathSegments[index-1] === 'menus' || pathSegments[index-1] === 'patients');

        if (breadcrumbNameMap[currentPath]) {
            if (currentPath !== '/dashboard') {
                breadcrumbList.push({ label: breadcrumbNameMap[currentPath], href: currentPath });
            }
        } else if (isDynamic) {
             breadcrumbList.push({ label: getDynamicSegmentName(pathSegments[index-1]), href: currentPath });
        }
    });

    setBreadcrumbs(breadcrumbList);
  }, [pathname]);

  if (breadcrumbs.length <= 1) {
    return <h1 className="text-lg font-semibold md:text-xl font-headline">{breadcrumbs[0]?.label || ''}</h1>
  }

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-2">
      {breadcrumbs.map((crumb, index) => (
        <React.Fragment key={crumb.href}>
          {index > 0 && <ChevronRight className="h-4 w-4 text-muted-foreground rotate-180" />}
          <Link
            href={crumb.href}
            className={`text-sm font-medium ${
              index === breadcrumbs.length - 1
                ? 'text-foreground pointer-events-none'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {crumb.label}
          </Link>
        </React.Fragment>
      ))}
    </nav>
  );
};

export default Breadcrumbs;
