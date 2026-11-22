// frontend_mobile\lib\features\categories\model\category.dart

/// Allowed `category_type` values, mirroring CATEGORY_TYPES in shared-types.
const categoryTypes = ['INCOME', 'EXPENSE', 'SAVING'];

/// Max length of a category name, mirroring CATEGORY_NAME_MAX_LENGTH in shared-types.
const categoryNameMaxLength = 50;

enum CategoryKind { income, expense, saving }

CategoryKind categoryKindOf(String? type) => switch (type) {
      'INCOME' => CategoryKind.income,
      'SAVING' => CategoryKind.saving,
      _ => CategoryKind.expense,
    };

/// A row from GET /api/categories (Category in shared-types).
class Category {
  const Category({
    required this.id,
    required this.name,
    required this.type,
    required this.isDefault,
    required this.transactionCount,
    this.recurringCount = 0,
    this.key,
  });

  final int id;
  final String name;
  final String type;
  final bool isDefault;
  final int transactionCount;

  /// How many recurring items use the category.
  final int recurringCount;

  /// Marks special default categories (CATEGORY_KEYS in shared-types): only 'FUEL' for now.
  final String? key;

  CategoryKind get kind => categoryKindOf(type);
  bool get isFuel => key == 'FUEL';
  bool get isMaintenance => key == 'MAINTENANCE';
  bool get isSaving => type == 'SAVING';

  factory Category.fromJson(Map<String, dynamic> json) {
    return Category(
      id: int.parse(json['id'].toString()),
      name: json['category_name'] as String,
      type: json['category_type'] as String,
      isDefault: json['default_value'] as bool? ?? false,
      transactionCount: (json['transaction_count'] as num?)?.toInt() ?? 0,
      recurringCount: (json['recurring_count'] as num?)?.toInt() ?? 0,
      key: json['category_key'] as String?,
    );
  }
}

/// Response of DELETE /api/categories/:id (DeleteCategoryResponse in shared-types).
class CategoryDeletion {
  const CategoryDeletion({
    required this.categoryId,
    required this.reassignedTo,
    required this.movedTransactionIds,
    required this.deletedTransactionIds,
    this.movedRecurringIds = const [],
    this.deletedRecurringIds = const [],
  });

  final int categoryId;
  final int? reassignedTo;
  final List<int> movedTransactionIds;
  final List<int> deletedTransactionIds;
  final List<int> movedRecurringIds;
  final List<int> deletedRecurringIds;

  static List<int> _ids(Object? value) =>
      [for (final id in (value as List<dynamic>? ?? [])) int.parse(id.toString())];

  factory CategoryDeletion.fromJson(Map<String, dynamic> json) {
    final reassignedTo = json['reassigned_to'];
    return CategoryDeletion(
      categoryId: int.parse(json['category_id'].toString()),
      reassignedTo: reassignedTo == null ? null : int.parse(reassignedTo.toString()),
      movedTransactionIds: _ids(json['moved_transaction_ids']),
      deletedTransactionIds: _ids(json['deleted_transaction_ids']),
      movedRecurringIds: _ids(json['moved_recurring_ids']),
      deletedRecurringIds: _ids(json['deleted_recurring_ids']),
    );
  }
}
