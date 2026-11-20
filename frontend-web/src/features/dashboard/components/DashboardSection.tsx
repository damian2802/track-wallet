import type { ReactNode } from "react";
import { Link } from "react-router-dom";

interface DashboardSectionProps {
  title: string;
  /** Small muted text next to the title, e.g. "All time". */
  note?: string;
  linkTo: string;
  linkLabel: string;
  children: ReactNode;
}

// A titled block on the dashboard with a link to its full page.
export default function DashboardSection({ title, note, linkTo, linkLabel, children }: DashboardSectionProps) {
  return (
    <section>
      <div className="d-flex align-items-baseline justify-content-between gap-2 mb-3">
        <h5 className="mb-0">
          {title}
          {note && <small className="text-muted fw-normal ms-2">{note}</small>}
        </h5>
        <Link to={linkTo} className="small text-nowrap">
          {linkLabel} →
        </Link>
      </div>
      {children}
    </section>
  );
}
