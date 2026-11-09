import 'package:flutter/material.dart';

/// A centred spinner. The caller places it (e.g. wraps it in Padding).
class LoadingIndicator extends StatelessWidget {
  const LoadingIndicator({super.key});

  @override
  Widget build(BuildContext context) {
    return const Center(child: CircularProgressIndicator());
  }
}
