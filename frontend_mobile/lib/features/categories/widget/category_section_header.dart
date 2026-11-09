import 'package:flutter/material.dart';

import '../model/category.dart';
import 'category_kind_icon.dart';

/// Heading above the categories of one type.
class CategorySectionHeader extends StatelessWidget {
  const CategorySectionHeader({super.key, required this.kind, required this.label});

  final CategoryKind kind;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        CategoryKindIcon(kind: kind, radius: 14),
        const SizedBox(width: 12),
        Text(label, style: Theme.of(context).textTheme.titleMedium),
      ],
    );
  }
}
