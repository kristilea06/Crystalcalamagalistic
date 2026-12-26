import 'dart:convert';
import 'dart:html' as html;

/// Persists app state to the browser's local storage so it survives reloads.
class AppStore {
  static const String _key = 'being_suit_state_v1';

  static Map<String, dynamic>? load() {
    try {
      final raw = html.window.localStorage[_key];
      if (raw == null || raw.isEmpty) return null;
      final decoded = jsonDecode(raw);
      return decoded is Map<String, dynamic> ? decoded : null;
    } catch (_) {
      return null;
    }
  }

  static void save(Map<String, dynamic> data) {
    try {
      html.window.localStorage[_key] = jsonEncode(data);
    } catch (_) {
      // Storage unavailable — keep running in memory.
    }
  }
}
