import '../model/category.dart';

/// What to do with the transactions of a category being deleted.
enum DeleteChoice { move, delete }

String categoryTypeLabel(String type) => switch (type) {
      'INCOME' => 'Income',
      'SAVING' => 'Saving',
      _ => 'Expense',
    };

String transactionCountLabel(int count) =>
    '$count ${count == 1 ? 'transaction' : 'transactions'}';

/// `3 transactions`, `1 recurring item`, `3 transactions and 1 recurring item`.
String usageLabel(int transactions, int recurring) => [
      if (transactions > 0 || recurring == 0) transactionCountLabel(transactions),
      if (recurring > 0) '$recurring ${recurring == 1 ? 'recurring item' : 'recurring items'}',
    ].join(' and ');

/// A category with its display values ready to render.
class CategoryView {
  const CategoryView({
    required this.category,
    required this.subtitle,
    required this.canDelete,
  });

  final Category category;
  final String subtitle;
  final bool canDelete;
}

/// One section per type (Income, Expense, Saving), in categoryTypes order.
class CategorySection {
  const CategorySection({
    required this.kind,
    required this.label,
    required this.emptyLabel,
    required this.rows,
  });

  final CategoryKind kind;
  final String label;
  final String emptyLabel;
  final List<CategoryView> rows;
}

List<CategorySection> toCategorySections(List<Category> categories) => [
      for (final type in categoryTypes)
        CategorySection(
          kind: categoryKindOf(type),
          label: categoryTypeLabel(type),
          emptyLabel: 'No ${categoryTypeLabel(type).toLowerCase()} categories yet.',
          rows: [
            for (final c in categories)
              if (c.type == type)
                CategoryView(
                  category: c,
                  subtitle: usageLabel(c.transactionCount, c.recurringCount),
                  canDelete: !c.isDefault,
                ),
          ],
        ),
    ];

int _byName(Category a, Category b) => a.name.toLowerCase().compareTo(b.name.toLowerCase());

/// Inserts or replaces a saved category, keeping the list sorted by name like the backend.
List<Category> placeInList(List<Category> list, Category saved) =>
    [for (final c in list) if (c.id != saved.id) c, saved]..sort(_byName);

/// Removes the deleted category; moved transactions and recurring items now count for the target.
List<Category> applyDeletion(List<Category> list, CategoryDeletion deleted) => [
      for (final c in list)
        if (c.id != deleted.categoryId)
          c.id == deleted.reassignedTo
              ? Category(
                  id: c.id,
                  name: c.name,
                  type: c.type,
                  isDefault: c.isDefault,
                  transactionCount: c.transactionCount + deleted.movedTransactionIds.length,
                  recurringCount: c.recurringCount + deleted.movedRecurringIds.length,
                  key: c.key,
                )
              : c,
    ];

/// Dropdown entries grouped by type, for category pickers. An entry with a
/// null id is a group heading (Income / Expense / Saving), shown but not
/// selectable. Types without categories are left out.
List<({int? id, String label})> categoryOptionsFor(List<Category> categories) => [
      for (final type in categoryTypes)
        if (categories.any((c) => c.type == type)) ...[
          (id: null, label: categoryTypeLabel(type)),
          for (final c in categories)
            if (c.type == type) (id: c.id, label: c.name),
        ],
    ];
