// frontend_mobile\lib\features\saving_accounts\provider\account_form_provider.dart
import 'package:flutter/widgets.dart';

import '../../../core/network/api_error.dart';
import '../api/saving_account_api.dart';
import '../model/saving_account.dart';
import '../utils/account_view.dart';

/// State for the add/edit account sheet, with archive and delete for an
/// existing account. Saves go back to the list through [onSaved] / [onDeleted].
class AccountFormProvider extends ChangeNotifier {
  AccountFormProvider({
    this.existing,
    required this.onSaved,
    required this.onDeleted,
    SavingAccountApi? api,
  }) : _api = api ?? SavingAccountApi() {
    nameController.text = existing?.name ?? '';
    _accountType = existing?.accountType ?? 'INVESTMENT';
  }

  final SavingAccount? existing;
  final void Function(SavingAccount) onSaved;
  final void Function(int) onDeleted;
  final SavingAccountApi _api;

  final formKey = GlobalKey<FormState>();
  final nameController = TextEditingController();

  late String _accountType;
  bool _isSubmitting = false;
  String? _errorMessage;

  String get accountType => _accountType;
  bool get isSubmitting => _isSubmitting;
  String? get errorMessage => _errorMessage;

  bool get isEditing => existing != null;
  String get title => isEditing ? 'Edit account' : 'Add account';
  String get submitLabel => isEditing ? 'Save changes' : 'Add account';
  List<({String value, String label})> get accountTypeOptions =>
      [for (final type in savingAccountTypes) (value: type, label: accountTypeLabel(type))];

  String get archiveLabel => existing?.archived == true ? 'Unarchive' : 'Archive';
  String get archiveHint => existing?.archived == true
      ? 'Archived accounts are hidden from the transaction form and left out of net worth.'
      : 'Archive an account you closed: it is hidden from the transaction form, its history stays.';
  bool get canDelete => isEditing && existing!.transactionCount == 0;
  String get deleteHint {
    final count = existing?.transactionCount ?? 0;
    return count == 0 ? '' : 'This account has $count transaction${count == 1 ? '' : 's'}, so it can only be archived.';
  }

  void setAccountType(String? value) {
    _accountType = value ?? 'INVESTMENT';
    notifyListeners();
  }

  String? validateName(String? value) {
    final name = value?.trim() ?? '';
    if (name.isEmpty) return 'Enter a name';
    if (name.length > savingAccountNameMaxLength) return 'At most $savingAccountNameMaxLength characters';
    return null;
  }

  /// Returns true when saved; on failure the message is in [errorMessage].
  Future<bool> handleSubmit() async {
    if (!formKey.currentState!.validate()) return false;

    _isSubmitting = true;
    _errorMessage = null;
    notifyListeners();
    try {
      final payload = SavingAccountPayload(name: nameController.text.trim(), accountType: _accountType);
      onSaved(isEditing
          ? await _api.updateAccount(existing!.id, payload.toJson())
          : await _api.addAccount(payload));
      return true;
    } catch (error) {
      _errorMessage = messageFromError(error, fallback: 'Unable to save the account.');
      return false;
    } finally {
      _isSubmitting = false;
      notifyListeners();
    }
  }

  Future<bool> handleToggleArchive() async {
    if (!isEditing) return false;

    _isSubmitting = true;
    _errorMessage = null;
    notifyListeners();
    try {
      onSaved(await _api.updateAccount(existing!.id, {'archived': !existing!.archived}));
      return true;
    } catch (error) {
      _errorMessage = messageFromError(error, fallback: 'Unable to update the account.');
      return false;
    } finally {
      _isSubmitting = false;
      notifyListeners();
    }
  }

  Future<bool> handleDelete() async {
    if (!isEditing) return false;

    _isSubmitting = true;
    _errorMessage = null;
    notifyListeners();
    try {
      onDeleted(await _api.deleteAccount(existing!.id));
      return true;
    } catch (error) {
      _errorMessage = messageFromError(error, fallback: 'Unable to delete the account.');
      return false;
    } finally {
      _isSubmitting = false;
      notifyListeners();
    }
  }

  bool _disposed = false;

  @override
  void dispose() {
    nameController.dispose();
    _disposed = true;
    super.dispose();
  }

  @override
  void notifyListeners() {
    if (!_disposed) super.notifyListeners();
  }
}
