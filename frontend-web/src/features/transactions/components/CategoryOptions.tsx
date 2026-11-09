import type { Category } from "@project/shared-types";
import type { CategoryGroup } from "../../../shared/utils/categoryTypes";

interface CategoryOptionsProps {
  groups: CategoryGroup<Category>[];
}

// <option>s for a category <select>, one <optgroup> per type.
export default function CategoryOptions({ groups }: CategoryOptionsProps) {
  return (
    <>
      {groups.map((group) =>
        group.categories.length === 0 ? null : (
          <optgroup key={group.type} label={group.label}>
            {group.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.category_name}
              </option>
            ))}
          </optgroup>
        )
      )}
    </>
  );
}
