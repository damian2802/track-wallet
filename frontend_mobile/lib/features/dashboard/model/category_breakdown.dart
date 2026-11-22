// frontend_mobile\lib\features\dashboard\model\category_breakdown.dart

/// Allowed `type` values, mirroring CATEGORY_BREAKDOWN_TYPES in shared-types.
const categoryBreakdownTypes = ['EXPENSE', 'INCOME'];

/// One category of GET /api/dashboard/categories (CategoryBreakdownItem).
class CategoryBreakdownItem {
  const CategoryBreakdownItem({
    required this.categoryId,
    required this.categoryName,
    required this.total,
    required this.transactionCount,
    required this.share,
    required this.colorSlot,
  });

  final int categoryId;
  final String categoryName;
  final double total;
  final int transactionCount;

  /// % of the period's total, 1 decimal.
  final double share;

  /// 1-8, stable per category; null past the 8th (shown in "Other").
  final int? colorSlot;

  factory CategoryBreakdownItem.fromJson(Map<String, dynamic> json) => CategoryBreakdownItem(
        categoryId: int.parse(json['category_id'].toString()),
        categoryName: json['category_name'] as String? ?? '',
        total: (json['total'] as num? ?? 0).toDouble(),
        transactionCount: (json['transaction_count'] as num? ?? 0).toInt(),
        share: (json['share'] as num? ?? 0).toDouble(),
        colorSlot: (json['color_slot'] as num?)?.toInt(),
      );
}

/// GET /api/dashboard/categories (GetCategoryBreakdownResponse), largest first.
class CategoryBreakdown {
  const CategoryBreakdown({required this.type, required this.total, required this.categories});

  final String type;
  final double total;
  final List<CategoryBreakdownItem> categories;

  factory CategoryBreakdown.fromJson(Map<String, dynamic> json) => CategoryBreakdown(
        type: json['type'] as String? ?? 'EXPENSE',
        total: (json['total'] as num? ?? 0).toDouble(),
        categories: [
          for (final row in (json['categories'] as List<dynamic>? ?? []))
            CategoryBreakdownItem.fromJson(row as Map<String, dynamic>),
        ],
      );
}
