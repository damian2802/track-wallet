import type { CategoryGroupView, CategoryView } from "../utils/categoryView";

interface CategoryGroupCardProps {
  group: CategoryGroupView;
  onEdit: (category: CategoryView) => void;
  onDelete: (category: CategoryView) => void;
}

// One card per category type, listing its categories with Edit/Delete.
export default function CategoryGroupCard({ group, onEdit, onDelete }: CategoryGroupCardProps) {
  return (
    <div className="card h-100">
      <div className="card-header bg-white">
        <h6 className={`mb-0 ${group.headingClass}`}>{group.label}</h6>
      </div>

      {group.categories.length === 0 ? (
        <p className="card-body text-muted small mb-0">{group.emptyLabel}</p>
      ) : (
        <ul className="list-group list-group-flush">
          {group.categories.map((c) => (
            <li key={c.id} className="list-group-item d-flex align-items-center gap-2">
              <div className="flex-grow-1 text-truncate">
                <div className="text-truncate">
                  {c.category_name}
                  {c.default_value && <span className="badge text-bg-light border ms-2">Default</span>}
                </div>
                <div className="text-muted small">{c.countLabel}</div>
              </div>
              <button className="btn btn-sm btn-outline-secondary" onClick={() => onEdit(c)}>
                Edit
              </button>
              {c.canDelete && (
                <button className="btn btn-sm btn-outline-danger" onClick={() => onDelete(c)}>
                  Delete
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
