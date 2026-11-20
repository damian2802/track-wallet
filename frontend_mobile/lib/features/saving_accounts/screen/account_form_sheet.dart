import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../model/saving_account.dart';
import '../provider/account_form_provider.dart';
import '../widget/account_form.dart';

/// Bottom-sheet content for adding/editing an account. Reads its own scoped
/// AccountFormProvider (created by AccountScreen) and owns closing the sheet
/// and showing errors.
class AccountFormSheet extends StatelessWidget {
  const AccountFormSheet({super.key});

  @override
  Widget build(BuildContext context) {
    final form = context.watch<AccountFormProvider>();

    return Padding(
      padding: EdgeInsets.fromLTRB(24, 24, 24, 24 + MediaQuery.viewInsetsOf(context).bottom),
      child: AccountForm(
        formKey: form.formKey,
        title: form.title,
        nameController: form.nameController,
        nameMaxLength: savingAccountNameMaxLength,
        nameValidator: form.validateName,
        accountTypeOptions: form.accountTypeOptions,
        accountType: form.accountType,
        onAccountTypeChanged: form.setAccountType,
        isEditing: form.isEditing,
        archiveLabel: form.archiveLabel,
        archiveHint: form.archiveHint,
        canDelete: form.canDelete,
        deleteHint: form.deleteHint,
        onToggleArchive: () => _close(context, form, form.handleToggleArchive()),
        onDelete: () => _close(context, form, form.handleDelete()),
        isSubmitting: form.isSubmitting,
        submitLabel: form.submitLabel,
        onSubmit: () => _close(context, form, form.handleSubmit()),
      ),
    );
  }

  // Closes the sheet when the action worked, otherwise shows the error.
  Future<void> _close(BuildContext context, AccountFormProvider form, Future<bool> action) async {
    final done = await action;
    if (!context.mounted) return;
    if (done) {
      Navigator.pop(context);
    } else if (form.errorMessage != null) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(form.errorMessage!)));
    }
  }
}
