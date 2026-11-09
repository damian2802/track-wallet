import 'package:dio/dio.dart';

/// Turns any error from an api call into a message for the user.
/// Prefers the backend's `{ message }`, then a network message, then [fallback].
String messageFromError(
  Object error, {
  String fallback = 'Something went wrong, please try again',
}) {
  if (error is DioException) {
    final data = error.response?.data;
    if (data is Map<String, dynamic> && data['message'] is String) {
      return data['message'] as String;
    }
    if (error.response == null) return 'Unable to reach the server.';
  }
  return fallback;
}
