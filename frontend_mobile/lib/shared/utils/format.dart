const _monthNames = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

String _twoDigits(int value) => value.toString().padLeft(2, '0');

/// `RM 12.50`
String formatCurrency(double amount) => 'RM ${amount.toStringAsFixed(2)}';

/// `25.501`, `330`: a number without trailing zeros (up to 3 decimals).
String formatNumber(double value) {
  final fixed = value.toStringAsFixed(3);
  return fixed.replaceFirst(RegExp(r'\.?0+$'), '');
}

/// `08/11/2026`
String formatDate(DateTime date) =>
    '${_twoDigits(date.day)}/${_twoDigits(date.month)}/${date.year}';

/// `November 2026`
String formatMonth(DateTime date) => '${_monthNames[date.month - 1]} ${date.year}';

/// `2026-11-08`, the date format the backend expects.
String toApiDate(DateTime date) =>
    '${date.year}-${_twoDigits(date.month)}-${_twoDigits(date.day)}';

/// `2026-11`, the month format the fuel stats expect.
String toApiMonth(DateTime month) => '${month.year}-${_twoDigits(month.month)}';
