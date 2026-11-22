// frontend_mobile\lib\features\recurring\provider\recurring_form_provider.dart
import 'package:flutter/widgets.dart';

import '../../../core/network/api_error.dart';
import '../../categories/model/category.dart';
import '../../categories/utils/category_view.dart';
import '../../saving_accounts/model/saving_account.dart';
import '../api/recurring_api.dart';
import '../model/recurring_item.dart';
import '../utils/recurring_schedule.dart';
import '../utils/recurring_view.dart';

const _maxPayments = 600; // 50 years of monthly payments
const _yearsAhead = 50;

/// State for the add/edit recurring sheet. A monthly item picks a day and a
/// From / Until month; a yearly item a day + month and a From / Until year.
/// Saves go back to the list through [onSaved].
class RecurringFormProvider extends ChangeNotifier {
  RecurringFormProvider({this.existing, required this.onSaved, RecurringApi? api, String? today})
      : _api = api ?? RecurringApi(),
        _today = today ?? todayInMalaysia() {
    final t = _today.split('-').map(int.parse).toList();
    final e = existing;
    descriptionController.text = e?.description ?? '';
    amountController.text = e == null ? '' : e.amount.toStringAsFixed(2);
    _categoryId = e?.categoryId;
    _accountId = e?.savingAccountId;
    _frequency = e?.frequency ?? 'MONTHLY';
    _day = e?.dayOfMonth ?? t[2];
    _monthOfYear = e?.monthOfYear ?? t[1];
    final start = (e?.startMonth ?? '${t[0]}-${t[1]}').split('-').map(int.parse).toList();
    _startYear = start[0];
    _startMonth = start[1];
    if (e?.endMonth != null) {
      final end = e!.endMonth!.split('-').map(int.parse).toList();
      _ends = RecurringEnds.on;
      _endYear = end[0];
      _endMonth = end[1];
    }
    // The summary follows the payments count as it's typed.
    paymentsController.addListener(notifyListeners);
  }

  final RecurringItem? existing;
  final void Function(RecurringItem) onSaved;
  final RecurringApi _api;
  final String _today;

  final formKey = GlobalKey<FormState>();
  final descriptionController = TextEditingController();
  final amountController = TextEditingController();
  final paymentsController = TextEditingController();

  List<Category> _categories = [];
  List<SavingAccount> _accounts = [];
  bool _isLoadingOptions = false;
  bool _isSubmitting = false;
  String? _errorMessage;

  int? _categoryId;
  int? _accountId;
  late String _frequency;
  late int _day;
  late int _monthOfYear;
  late int _startMonth;
  late int _startYear;
  RecurringEnds _ends = RecurringEnds.never;
  int? _endMonth;
  int? _endYear;

  bool get isLoadingOptions => _isLoadingOptions;
  bool get isSubmitting => _isSubmitting;
  String? get errorMessage => _errorMessage;
  int? get categoryId => _categoryId;
  int? get accountId => _accountId;
  String get frequency => _frequency;
  int get day => _day;
  int get monthOfYear => _monthOfYear;
  int get startMonth => _startMonth;
  int get startYear => _startYear;
  RecurringEnds get ends => _ends;
  int? get endMonth => _endMonth;
  int? get endYear => _endYear;

  bool get isEditing => existing != null;
  bool get isYearly => _frequency == 'YEARLY';
  String get title => isEditing ? 'Edit recurring item' : 'Add recurring item';
  String get submitLabel => isEditing ? 'Save changes' : 'Add recurring';
  String get dayLabel => isYearly ? 'On' : 'On day';
  String get changesHint =>
      isEditing ? 'Changes apply to the next transactions; ones already added stay as they are.' : '';
  String get paymentsHint => isEditing ? 'Counted from the next one' : 'Counted from the first one';

  // ---- options ----

  /// Fuel can't repeat (a fill needs liters and km), so it isn't offered.
  List<({int? id, String label})> get categoryOptions =>
      categoryOptionsFor([for (final c in _categories) if (!c.isFuel) c]);

  List<({String value, String label})> get frequencyOptions => const [
        (value: 'MONTHLY', label: 'Monthly'),
        (value: 'YEARLY', label: 'Yearly'),
      ];

  List<({int value, String label})> get dayOptions => [for (var d = 1; d <= 31; d++) (value: d, label: '$d')];

  List<({int value, String label})> get monthOptions =>
      [for (var m = 1; m <= 12; m++) (value: m, label: monthNames[m - 1])];

  /// This year to 50 years ahead, plus an older year an item being edited already uses.
  List<({int value, String label})> get yearOptions {
    final thisYear = int.parse(_today.substring(0, 4));
    final first = [thisYear, _startYear, ?_endYear].reduce((a, b) => a < b ? a : b);
    return [for (var y = first; y <= thisYear + _yearsAhead; y++) (value: y, label: '$y')];
  }

  List<({RecurringEnds value, String label})> get endsOptions => [
        (value: RecurringEnds.never, label: 'Never'),
        (value: RecurringEnds.on, label: isYearly ? 'In a year' : 'In a month'),
        (value: RecurringEnds.after, label: 'After a number of payments'),
      ];

  bool get showAccount => _categories.any((c) => c.id == _categoryId && c.isSaving);

  // Active accounts, plus the edited item's own account even when it's archived.
  List<SavingAccount> get _pickableAccounts =>
      [for (final a in _accounts) if (!a.archived || a.id == existing?.savingAccountId) a];

  List<({int? id, String label})> get accountOptions => [
        (id: null, label: 'None'),
        for (final a in _pickableAccounts) (id: a.id, label: a.archived ? '${a.name} (archived)' : a.name),
      ];

  bool get noAccounts => _pickableAccounts.isEmpty;

  String get dayHint {
    if (!isYearly) return _day > 28 ? 'Months without this day use their last day (e.g. 28 Feb).' : '';
    return _day == 29 && _monthOfYear == 2 ? "In years without 29 February, it's added on 28 February." : '';
  }

  // ---- schedule ----

  String _ym(int year, int month) => '$year-${month.toString().padLeft(2, '0')}';

  /// Problem with the picked schedule, shown live under the dates. Null when fine.
  String? get scheduleProblem {
    if (isYearly && _day > maxDaysInMonth(_monthOfYear)) {
      return '${monthNames[_monthOfYear - 1]} has only ${maxDaysInMonth(_monthOfYear)} days';
    }
    if (_ends == RecurringEnds.on) {
      if (isYearly) {
        if (_endYear == null) return 'Pick the year it ends';
        if (_endYear! < _startYear) return "The end year can't be before the start year";
      } else {
        if (_endYear == null || _endMonth == null) return 'Pick the month it ends';
        if (_ym(_endYear!, _endMonth!).compareTo(_ym(_startYear, _startMonth)) < 0) {
          return "The end month can't be before the start month";
        }
      }
    }
    if (_ends == RecurringEnds.after) {
      final n = int.tryParse(paymentsController.text.trim());
      if (n == null || n < 1 || n > _maxPayments) return 'Number of payments must be 1 to $_maxPayments';
    }
    return null;
  }

  /// The date the next one is worked out from, like the backend: today for a
  /// new item; for an edit, today but never a date that was already added.
  String get _from {
    final last = existing?.lastRunDate;
    if (last == null) return _today;
    final afterLast = addDays(last, 1);
    return afterLast.compareTo(_today) > 0 ? afterLast : _today;
  }

  String get _startMonthValue => isYearly ? '$_startYear-01' : _ym(_startYear, _startMonth);

  /// The end month to send. "After N payments" becomes the month of the Nth
  /// date from now on.
  String? get _endMonthValue {
    switch (_ends) {
      case RecurringEnds.never:
        return null;
      case RecurringEnds.on:
        return isYearly ? '$_endYear-12' : _ym(_endYear!, _endMonth!);
      case RecurringEnds.after:
        final dates = listDueDates(_rule(null), _from, int.parse(paymentsController.text.trim()));
        return dates.isEmpty ? null : dates.last.substring(0, 7);
    }
  }

  ScheduleRule _rule(String? endMonth) => toScheduleRule(
        frequency: _frequency,
        dayOfMonth: _day,
        monthOfYear: isYearly ? _monthOfYear : null,
        startMonth: _startMonthValue,
        endMonth: endMonth,
      );

  /// `3 transactions: 12 Dec 2026, 12 Jan 2027 and 12 Feb 2027, then it ends.`
  /// Empty while the schedule has a problem.
  String get summary {
    if (scheduleProblem != null) return '';
    final endMonth = _endMonthValue;
    return scheduleSummary(_rule(endMonth), _from, isEdit: isEditing, endless: _ends == RecurringEnds.never);
  }

  // ---- setters ----

  void setCategoryId(int? id) {
    _categoryId = id;
    notifyListeners();
  }

  void setAccountId(int? id) {
    _accountId = id;
    notifyListeners();
  }

  void setFrequency(String? value) {
    _frequency = value ?? 'MONTHLY';
    notifyListeners();
  }

  void setDay(int? value) {
    _day = value ?? 1;
    notifyListeners();
  }

  void setMonthOfYear(int? value) {
    _monthOfYear = value ?? 1;
    notifyListeners();
  }

  void setStartMonth(int? value) {
    _startMonth = value ?? 1;
    notifyListeners();
  }

  void setStartYear(int? value) {
    _startYear = value ?? _startYear;
    notifyListeners();
  }

  void setEnds(RecurringEnds? value) {
    _ends = value ?? RecurringEnds.never;
    notifyListeners();
  }

  void setEndMonth(int? value) {
    _endMonth = value;
    notifyListeners();
  }

  void setEndYear(int? value) {
    _endYear = value;
    notifyListeners();
  }

  // ---- validators ----

  String? validateCategory(int? id) => id == null ? 'Choose a category' : null;

  String? validateDescription(String? value) {
    final text = value?.trim() ?? '';
    if (text.isEmpty) return 'Enter a description';
    if (text.length > recurringDescriptionMaxLength) return 'At most $recurringDescriptionMaxLength characters';
    return null;
  }

  String? validateAmount(String? value) {
    final amount = double.tryParse(value?.trim() ?? '');
    if (amount == null || amount <= 0) return 'Enter an amount above 0';
    if ((amount * 100 - (amount * 100).round()).abs() > 1e-6) return 'At most 2 decimals';
    return null;
  }

  String? validatePayments(String? value) {
    if (_ends != RecurringEnds.after) return null;
    final n = int.tryParse(value?.trim() ?? '');
    return n == null || n < 1 || n > _maxPayments ? '1 to $_maxPayments' : null;
  }

  // ---- load / save ----

  Future<void> loadOptions() async {
    _isLoadingOptions = true;
    _errorMessage = null;
    notifyListeners();
    try {
      final results = await Future.wait([_api.getCategories(), _api.getSavingAccounts()]);
      _categories = results[0] as List<Category>;
      _accounts = results[1] as List<SavingAccount>;
    } catch (error) {
      _errorMessage = messageFromError(error, fallback: 'Unable to load categories.');
    } finally {
      _isLoadingOptions = false;
      notifyListeners();
    }
  }

  /// Returns true when saved; on failure the message is in [errorMessage].
  Future<bool> handleSubmit() async {
    final fieldsOk = formKey.currentState!.validate();
    final problem = scheduleProblem;
    if (!fieldsOk || problem != null) {
      _errorMessage = problem;
      notifyListeners();
      return false;
    }

    _isSubmitting = true;
    _errorMessage = null;
    notifyListeners();
    try {
      final payload = RecurringPayload(
        categoryId: _categoryId!,
        description: descriptionController.text.trim(),
        amount: double.parse(amountController.text.trim()),
        frequency: _frequency,
        dayOfMonth: _day,
        monthOfYear: isYearly ? _monthOfYear : null,
        startMonth: _startMonthValue,
        endMonth: _endMonthValue,
        savingAccountId: showAccount ? _accountId : null,
      );
      onSaved(isEditing
          ? await _api.updateRecurring(existing!.id, payload.toJson())
          : await _api.addRecurring(payload));
      return true;
    } catch (error) {
      _errorMessage = messageFromError(error, fallback: 'Unable to save the recurring item.');
      return false;
    } finally {
      _isSubmitting = false;
      notifyListeners();
    }
  }

  bool _disposed = false;

  @override
  void dispose() {
    paymentsController.removeListener(notifyListeners);
    descriptionController.dispose();
    amountController.dispose();
    paymentsController.dispose();
    _disposed = true;
    super.dispose();
  }

  @override
  void notifyListeners() {
    if (!_disposed) super.notifyListeners();
  }
}
