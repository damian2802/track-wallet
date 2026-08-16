// frontend_mobile\lib\features\transactions\model\category.dart
class Category {
  const Category({
    required this.id,
    required this.name,
    required this.type,
  });

  final int id;
  final String name;
  final String type;

  bool get isIncome => type == 'INCOME';

  factory Category.fromJson(Map<String, dynamic> json) {
    return Category(
      id: int.parse(json['id'].toString()),
      name: json['category_name'] as String,
      type: json['category_type'] as String,
    );
  }
}
