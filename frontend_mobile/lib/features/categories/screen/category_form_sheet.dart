import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../model/category.dart';
import '../provider/category_form_provider.dart';
import '../widget/category_form.dart';

/// Bottom-sheet content for adding/editing a category. Reads its own scoped
/// CategoryFormProvider (created by CategoryScreen) and owns closing the sheet
/// and showing errors.
class CategoryFormSheet extends StatelessWidget {
  const CategoryFormSheet({super.key});

  @override
  Widget build(BuildContext context) {
    final form = context.watch<CategoryFormProvider>();

    return Padding(
      padding: EdgeInsets.fromLTRB(24, 24, 24, 24 + MediaQuery.viewInsetsOf(context).bottom),
      child: CategoryForm(
        formKey: form.formKey,
        title: form.title,
        nameController: form.nameController,
        nameMaxLength: categoryNameMaxLength,
        nameValidator: form.validateName,
        typeOptions: form.typeOptions,
        type: form.type,
        onTypeChanged: form.isTypeLocked ? null : form.setType,
        typeValidator: form.validateType,
        typeHint: form.typeHint,
        typeWarning: form.typeWarning,
        isSubmitting: form.isSubmitting,
        submitLabel: form.submitLabel,
        onSubmit: () => _submit(context, form),
      ),
    );
  }

  Future<void> _submit(BuildContext context, CategoryFormProvider form) async {
    final saved = await form.handleSubmit();
    if (!context.mounted) return;
    if (saved) {
      Navigator.pop(context);
    } else if (form.errorMessage != null) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(form.errorMessage!)));
    }
  }
}
