import 'package:flutter/material.dart';

/// Semantic app colours that Material's ColorScheme doesn't have.
/// Read in a widget with `Theme.of(context).extension<AppColors>()!`.
class AppColors extends ThemeExtension<AppColors> {
  const AppColors({
    required this.income,
    required this.expense,
    required this.saving,
    required this.chart,
    required this.chartOther,
  });

  final Color income;
  final Color expense;
  final Color saving;

  /// Category chart colours by slot (slot 1 = index 0). The same 8 colours as
  /// the web donut, checked with the dataviz palette validator on white:
  /// colour-blind separation passes; slots 3-5 are under 3:1 contrast, so
  /// every slice is also named in the list next to the chart.
  final List<Color> chart;

  /// "Other" in a category chart (categories past the 8th colour).
  final Color chartOther;

  /// The colour of a chart slot (1-8), grey for null.
  Color chartColor(int? slot) => slot == null || slot < 1 || slot > chart.length ? chartOther : chart[slot - 1];

  @override
  AppColors copyWith({Color? income, Color? expense, Color? saving, List<Color>? chart, Color? chartOther}) =>
      AppColors(
        income: income ?? this.income,
        expense: expense ?? this.expense,
        saving: saving ?? this.saving,
        chart: chart ?? this.chart,
        chartOther: chartOther ?? this.chartOther,
      );

  @override
  AppColors lerp(AppColors? other, double t) {
    if (other == null) return this;
    return AppColors(
      income: Color.lerp(income, other.income, t)!,
      expense: Color.lerp(expense, other.expense, t)!,
      saving: Color.lerp(saving, other.saving, t)!,
      chart: [for (var i = 0; i < chart.length; i++) Color.lerp(chart[i], other.chart[i], t)!],
      chartOther: Color.lerp(chartOther, other.chartOther, t)!,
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
      AppColors(
        income: Colors.green,
        expense: Colors.red,
        saving: Colors.blue,
        chart: [
          Color(0xFF2A78D6), // blue
          Color(0xFFEB6834), // orange
          Color(0xFF1BAF7A), // aqua
          Color(0xFFEDA100), // yellow
          Color(0xFFE87BA4), // magenta
          Color(0xFF008300), // green
          Color(0xFF6250D6), // violet
          Color(0xFFE34948), // red
        ],
        chartOther: Color(0xFFA3A29C),
      ),
    ],
  );
}
