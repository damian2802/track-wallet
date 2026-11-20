// frontend_mobile\lib\features\saving_accounts\provider\valuation_form_provider.dart
import 'package:flutter/widgets.dart';

import '../../../core/network/api_error.dart';
import '../../../shared/utils/format.dart';
import '../api/saving_account_api.dart';
import '../model/saving_account.dart';

/// State for the "Update value" sheet: what the account is worth on a day.
/// The saved value goes back to the detail screen through [onSaved].
class ValuationFormProvider extends ChangeNotifier {
  ValuationFormProvider({
    required this.account,
    required this.onSaved,
    SavingAccountApi? api,
  }) : _api = api ?? SavingAccountApi();

  final SavingAccount account;
  final void Function(ValuationChange) onSaved;
  final SavingAccountApi _api;

  final formKey = GlobalKey<FormState>();
  final valueController = TextEditingController();

  DateTime _date = DateTime.now();
  bool _isSubmitting = false;
  String? _errorMessage;

  DateTime get date => _date;
  String get dateLabel => formatDate(_date);
  String get title => 'Update ${account.name} value';
  bool get isSubmitting => _isSubmitting;
  String? get errorMessage => _errorMessage;

  void setDate(DateTime date) {
    _date = date;
    notifyListeners();
  }

  String? validateValue(String? value) {
    final amount = double.tryParse(value?.trim() ?? '');
    return amount == null || amount < 0 ? 'Enter what the account is worth' : null;
  }

  /// Returns true when saved; on failure the message is in [errorMessage].
  Future<bool> handleSubmit() async {
    if (!formKey.currentState!.validate()) return false;

    _isSubmitting = true;
    _errorMessage = null;
    notifyListeners();
    try {
      onSaved(await _api.addValuation(account.id, _date, double.parse(valueController.text.trim())));
      return true;
    } catch (error) {
      _errorMessage = messageFromError(error, fallback: 'Unable to save the value.');
      return false;
    } finally {
      _isSubmitting = false;
      notifyListeners();
    }
  }

  bool _disposed = false;

  @override
  void dispose() {
    valueController.dispose();
    _disposed = true;
    super.dispose();
  }

  @override
  void notifyListeners() {
    if (!_disposed) super.notifyListeners();
  }
}
