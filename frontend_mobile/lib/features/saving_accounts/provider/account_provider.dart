// frontend_mobile\lib\features\saving_accounts\provider\account_provider.dart
import 'package:flutter/widgets.dart';

import '../../../core/network/api_error.dart';
import '../../../shared/widget/stat_grid.dart';
import '../api/saving_account_api.dart';
import '../model/saving_account.dart';
import '../utils/account_view.dart';

/// The user's saving accounts for the Accounts screen. Small by nature, so not paginated.
class AccountProvider extends ChangeNotifier {
  AccountProvider({SavingAccountApi? api}) : _api = api ?? SavingAccountApi();

  final SavingAccountApi _api;

  bool _isLoading = false;
  String? _errorMessage;
  List<SavingAccount> _accounts = [];

  bool get isLoading => _isLoading;
  String? get errorMessage => _errorMessage;
  List<SavingAccount> get accounts => List.unmodifiable(_accounts);
  List<AccountRow> get rows => [for (final a in _accounts) toAccountRow(a)];
  List<StatItem> get totalItems => totalStatItems(_accounts);

  Future<void> load() async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();
    try {
      _accounts = await _api.getAccounts();
    } catch (error) {
      _errorMessage = messageFromError(error, fallback: 'Unable to load your accounts.');
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  /// An account was added or changed (edit, new value): put it at its sorted position.
  void placeAccount(SavingAccount saved) {
    _accounts = sortAccounts([..._accounts.where((a) => a.id != saved.id), saved]);
    notifyListeners();
  }

  void removeAccount(int id) {
    _accounts = _accounts.where((a) => a.id != id).toList();
    notifyListeners();
  }

  // Scoped per screen: a request can still finish after the screen pops.
  bool _disposed = false;

  @override
  void dispose() {
    _disposed = true;
    super.dispose();
  }

  @override
  void notifyListeners() {
    if (!_disposed) super.notifyListeners();
  }
}
