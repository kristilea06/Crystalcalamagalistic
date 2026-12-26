/// A single dated journal ("jrnl") entry for a household member.
class JournalEntry {
  final DateTime at;
  final String text;

  JournalEntry({required this.at, required this.text});

  Map<String, dynamic> toJson() => {
        'at': at.toIso8601String(),
        'text': text,
      };

  factory JournalEntry.fromJson(Map<String, dynamic> json) => JournalEntry(
        at: DateTime.tryParse(json['at'] as String? ?? '') ?? DateTime.now(),
        text: json['text'] as String? ?? '',
      );
}

/// Holds every household member's journal entries.
class JournalBook {
  final Map<String, List<JournalEntry>> _entries = {};

  List<JournalEntry> entriesOf(String member) =>
      List.unmodifiable(_entries[member] ?? const <JournalEntry>[]);

  int countOf(String member) => _entries[member]?.length ?? 0;

  int get totalEntries =>
      _entries.values.fold(0, (sum, list) => sum + list.length);

  Iterable<String> get members => _entries.keys;

  void add(String member, String text) {
    final trimmed = text.trim();
    if (trimmed.isEmpty) return;
    _entries
        .putIfAbsent(member, () => [])
        .add(JournalEntry(at: DateTime.now(), text: trimmed));
  }

  Map<String, dynamic> toJson() => {
        for (final entry in _entries.entries)
          entry.key: entry.value.map((e) => e.toJson()).toList(),
      };

  void loadJson(Map<String, dynamic> json) {
    _entries.clear();
    json.forEach((member, value) {
      if (value is List) {
        _entries[member] = value
            .whereType<Map>()
            .map((e) => JournalEntry.fromJson(Map<String, dynamic>.from(e)))
            .toList();
      }
    });
  }
}
