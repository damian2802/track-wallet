// frontend_mobile\lib\features\transactions\provider\transaction_filter_form_provider.dart
import 'package:flutter/widgets.dart';

import '../../../shared/utils/format.dart';
import '../../categories/model/category.dart';
import '../../categories/utils/category_view.dart';
import '../../saving_accounts/model/saving_account.dart';
import '../../vehicles/model/vehicle.dart';
import '../model/transaction_filters.dart';
import '../utils/transaction_filter_view.dart';

/// State for the filter sheet: a draft of the filters that's only applied
/// (through [onApply]) when the user taps Apply. The search text stays as it is.
class TransactionFilterFormProvider extends ChangeNotifier {
  TransactionFilterFormProvider({
    required TransactionFilters current,
    required this.categories,
    required this.accounts,
    required this.vehicles,
    required this.onApply,
  })  : _draft = current,
        _query = current.query {
    minController.text = current.minAmount == null ? '' : formatNumber(current.minAmount!);
    maxController.text = current.maxAmount == null ? '' : formatNumber(current.maxAmount!);
  }

  final List<Category> categories;
  final List<SavingAccount> accounts;
  final List<Vehicle> vehicles;
  final Future<void> Function(TransactionFilters) onApply;
  final String _query;

  final formKey = GlobalKey<FormState>();
  final minController = TextEditingController();
  final maxController = TextEditingController();

  TransactionFilters _draft;
  String? _errorMessage;

  TransactionFilters get draft => _draft;
  String? get errorMessage => _errorMessage;
  bool get showCustomDates => _draft.period == FilterPeriod.custom;
  String get fromLabel => _draft.from == null ? 'Pick a date' : formatDate(_draft.from!);
  String get toLabel => _draft.to == null ? 'Pick a date' : formatDate(_draft.to!);

  List<({String? value, String label})> get typeOptions => [
        (value: null, label: 'All types'),
        for (final t in categoryTypes) (value: t, label: categoryTypeLabel(t)),
      ];

  /// Grouped by type, each with whether it's ticked.
  List<({String label, List<({int id, String name, bool isChecked})> categories})> get categoryGroups => [
        for (final type in categoryTypes)
          if (categories.any((c) => c.type == type))
            (
              label: categoryTypeLabel(type),
              categories: [
                for (final c in categories)
                  if (c.type == type) (id: c.id, name: c.name, isChecked: _draft.categoryIds.contains(c.id)),
              ],
            ),
      ];

  List<({FilterPeriod value, String label})> get periodOptions =>
      [for (final p in FilterPeriod.values) (value: p, label: periodLabels[p]!)];
  List<({FilterSource value, String label})> get sourceOptions =>
      [for (final s in FilterSource.values) (value: s, label: sourceLabels[s]!)];
  List<({int? id, String label})> get accountOptions => [
        (id: null, label: 'Any'),
        for (final a in accounts) (id: a.id, label: a.archived ? '${a.name} (archived)' : a.name),
      ];
  List<({int? id, String label})> get carOptions => [
        (id: null, label: 'Any'),
        for (final v in vehicles) (id: v.id, label: v.archived ? '${v.name} (archived)' : v.name),
      ];

  void setType(String? type) {
    _draft = _draft.copyWith(type: () => type);
    notifyListeners();
  }

  void handleToggleCategory(int id) {
    final ids = _draft.categoryIds.contains(id)
        ? [for (final c in _draft.categoryIds) if (c != id) c]
        : [..._draft.categoryIds, id];
    _draft = _draft.copyWith(categoryIds: ids);
    notifyListeners();
  }

  void setPeriod(FilterPeriod? period) {
    _draft = _draft.copyWith(period: period ?? FilterPeriod.all);
    notifyListeners();
  }

  void setFrom(DateTime date) {
    _draft = _draft.copyWith(from: () => date);
    notifyListeners();
  }

  void setTo(DateTime date) {
    _draft = _draft.copyWith(to: () => date);
    notifyListeners();
  }

  void setSource(FilterSource? source) {
    _draft = _draft.copyWith(source: source ?? FilterSource.any);
    notifyListeners();
  }

  void setSavingAccountId(int? id) {
    _draft = _draft.copyWith(savingAccountId: () => id);
    notifyListeners();
  }

  void setVehicleId(int? id) {
    _draft = _draft.copyWith(vehicleId: () => id);
    notifyListeners();
  }

  String? validateAmount(String? value) {
    final text = value?.trim() ?? '';
    if (text.isEmpty) return null;
    final n = double.tryParse(text);
    return n == null || n < 0 ? 'Enter 0 or more' : null;
  }

  /// Everything except the search back to "all".
  void handleReset() {
    _draft = TransactionFilters(query: _query);
    minController.clear();
    maxController.clear();
    _errorMessage = null;
    notifyListeners();
  }

  /// Returns true when applied; on a problem the message is in [errorMessage].
  Future<bool> handleApply() async {
    if (!formKey.currentState!.validate()) return false;
    final min = double.tryParse(minController.text.trim());
    final max = double.tryParse(maxController.text.trim());
    final range = _draft.range(DateTime.now());

    String? problem;
    if (min != null && max != null && max < min) problem = 'Max amount is below min amount.';
    if (range.from != null && range.to != null && range.to!.isBefore(range.from!)) problem = 'The To date is before the From date.';
    if (problem != null) {
      _errorMessage = problem;
      notifyListeners();
      return false;
    }

    await onApply(_draft.copyWith(
      query: _query,
      minAmount: () => min,
      maxAmount: () => max,
      // Custom dates only count while "Custom dates" is picked.
      from: () => showCustomDates ? _draft.from : null,
      to: () => showCustomDates ? _draft.to : null,
    ));
    return true;
  }

  bool _disposed = false;

  @override
  void dispose() {
    minController.dispose();
    maxController.dispose();
    _disposed = true;
    super.dispose();
  }

  @override
  void notifyListeners() {
    if (!_disposed) super.notifyListeners();
  }
}
