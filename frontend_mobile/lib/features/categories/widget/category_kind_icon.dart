import 'package:flutter/material.dart';

import '../../../core/theme/app_theme.dart';
import '../model/category.dart';

/// Round icon in the colour of a category type (income / expense / saving).
class CategoryKindIcon extends StatelessWidget {
  const CategoryKindIcon({super.key, required this.kind, this.radius = 20});

  final CategoryKind kind;
  final double radius;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).extension<AppColors>()!;
    final (icon, color) = switch (kind) {
      CategoryKind.income => (Icons.arrow_downward, colors.income),
      CategoryKind.expense => (Icons.arrow_upward, colors.expense),
      CategoryKind.saving => (Icons.savings, colors.saving),
    };

    return CircleAvatar(
      radius: radius,
      backgroundColor: color.withValues(alpha: 0.12),
      child: Icon(icon, color: color, size: radius),
    );
  }
}
