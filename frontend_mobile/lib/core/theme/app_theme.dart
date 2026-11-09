import 'package:flutter/material.dart';

/// Semantic app colours that Material's ColorScheme doesn't have.
/// Read in a widget with `Theme.of(context).extension<AppColors>()!`.
class AppColors extends ThemeExtension<AppColors> {
  const AppColors({required this.income, required this.expense, required this.saving});

  final Color income;
  final Color expense;
  final Color saving;

  @override
  AppColors copyWith({Color? income, Color? expense, Color? saving}) => AppColors(
        income: income ?? this.income,
        expense: expense ?? this.expense,
        saving: saving ?? this.saving,
      );

  @override
  AppColors lerp(AppColors? other, double t) {
    if (other == null) return this;
    return AppColors(
      income: Color.lerp(income, other.income, t)!,
      expense: Color.lerp(expense, other.expense, t)!,
      saving: Color.lerp(saving, other.saving, t)!,
    );
  }
}

class AppTheme {
  AppTheme._();

  static final ThemeData light = ThemeData(
    colorScheme: ColorScheme.fromSeed(seedColor: Colors.indigo),
    useMaterial3: true,
    inputDecorationTheme: const InputDecorationTheme(
      filled: true,
      border: OutlineInputBorder(),
    ),
    extensions: const [
      AppColors(income: Colors.green, expense: Colors.red, saving: Colors.blue),
    ],
  );
}
