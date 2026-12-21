import Link from "next/link";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { IS_PREVIEW } from "@/lib/paths";

// Вътрешна връзка: Next <Link> с клиентска навигация в нормален режим,
// обикновен <a> в статичния преглед (самостоятелни HTML файлове).
export function AppLink({ href, children, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; children: ReactNode }) {
  if (IS_PREVIEW) {
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} {...rest}>
      {children}
    </Link>
  );
}
